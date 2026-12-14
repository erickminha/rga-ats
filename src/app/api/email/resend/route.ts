import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { db } from '@/lib/db';

const accepted = new Set(['email.delivered', 'email.opened', 'email.bounced', 'email.complained']);
const empty = (status = 204) => new Response(null, { status });

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) return empty(503);
  const id = request.headers.get('svix-id');
  const time = request.headers.get('svix-timestamp');
  const signature = request.headers.get('svix-signature');
  if (!id || !time || !signature || !/^\d{10}$/.test(time) || Math.abs(Date.now() / 1000 - Number(time)) > 300)
    return empty(401);
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  if (!key.length || !request.body) return empty(400);
  const chunks: Buffer[] = [];
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.length;
    if (size > 262144) {
      await reader.cancel();
      return empty(413);
    }
    chunks.push(Buffer.from(chunk.value));
  }
  const raw = Buffer.concat(chunks);
  const expected = createHmac('sha256', key)
    .update(id + '.' + time + '.')
    .update(raw)
    .digest();
  if (
    !signature.split(/\s+/).some((item) => {
      if (!/^v1,[A-Za-z0-9+/]+=*$/.test(item)) return false;
      const bytes = Buffer.from(item.slice(3), 'base64');
      return bytes.length === expected.length && timingSafeEqual(expected, bytes);
    })
  )
    return empty(401);
  let event;
  try {
    event = JSON.parse(raw.toString('utf8'));
  } catch {
    return empty(400);
  }
  if (!accepted.has(event?.type)) return empty();
  const data = event.data;
  const tag = Array.isArray(data?.tags)
    ? data.tags.find((t: { name: string }) => t?.name === 'ats_org')?.value
    : data?.tags?.ats_org;
  const orgId = tag ?? process.env.RGA_WORKSPACE_ID;
  if (typeof data?.email_id !== 'string' || !data.email_id) return empty(400);
  if (typeof orgId !== 'string' || !orgId) return empty();
  const message = await db.emailMessage.findFirst({
    where: { orgId, resendId: data.email_id },
    select: { id: true, opportunityId: true, contactId: true, subject: true },
  });
  // A signed event can arrive while the sending request is still committing.
  if (!message) return empty(tag ? 503 : 204);
  if (!message.contactId) return empty();
  const contact = { id: message.contactId, orgId, isAnonymized: false, retentionHold: false };
  const present = message.opportunityId
    ? await db.opportunity.count({ where: { orgId, id: message.opportunityId, contact } })
    : await db.contact.count({ where: contact });
  if (!present) return empty();
  const failure = event.type === 'email.bounced' || event.type === 'email.complained';
  const eventId = createHash('sha256')
    .update(JSON.stringify([orgId, 'resend', id]))
    .digest('hex');
  const occurredAt = new Date(event.created_at);
  await db.$transaction(async (tx) => {
    const inserted = await tx.event.createMany({
      skipDuplicates: true,
      data: [
        {
          orgId,
          id: eventId,
          actorType: 'system',
          verb: event.type,
          subjectType: message.opportunityId ? 'opportunity' : 'contact',
          subjectId: message.opportunityId ?? message.contactId!,
          payload: { messageId: message.id, subject: message.subject },
          ...(Number.isFinite(+occurredAt) ? { occurredAt } : {}),
        },
      ],
    });
    if (inserted.count && failure)
      await tx.emailMessage.updateMany({
        where: { orgId, id: message.id, resendId: data.email_id },
        data: { status: 'FAILED', error: event.type === 'email.bounced' ? 'RESEND_BOUNCED' : 'RESEND_COMPLAINED' },
      });
  });
  return empty();
}
