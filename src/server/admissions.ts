import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Prisma, type Opportunity } from '@prisma/client';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { taskDate, taskDay } from '@/lib/task-dates';
import { emailPublicOrigin } from '@/lib/base-url';
import { postingContent } from '@/lib/public-careers';
import { sendEmail } from './email';
import { mailReady } from './stage-automation';
import { actorOf, emitEvent } from './events';
import { invalidateListMeta } from './lists/cache';
import { lockIdentifiableContact } from './contact-lock';
import { discardUnlinkedFile, storeFile, validateBucketResume } from './storage';
import { reserveRequest } from './request-limit';

const day = 86400000;
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const admissionScope = (orgId: string) => ({
  orgId,
  cancelledAt: null,
  opportunity: {
    orgId,
    status: 'HIRED' as const,
    confidential: false,
    contact: { orgId, isAnonymized: false, retentionHold: false },
  },
});

export async function recordAdmission(tx: Prisma.TransactionClient, row: Opportunity) {
  const { orgId, postingId, hiredAt } = row;
  if (!hiredAt) throw new Error('Data de admissão obrigatória.');
  const posting = postingId ? await tx.posting.findFirst({ where: { id: postingId, orgId } }) : null;
  const client = posting?.clientCompanyId
    ? await tx.clientCompany.findFirst({ where: { id: posting.clientCompanyId, orgId } })
    : null;
  const offer = await tx.offer.findFirst({
    where: { orgId, opportunityId: row.id, status: 'ACCEPTED', salaryAmount: { not: null } },
    orderBy: { respondedAt: 'desc' },
  });
  const exact =
    posting?.salaryMin != null && posting.salaryMin === posting.salaryMax && posting.salaryCurrency === 'BRL'
      ? posting.salaryMin * 100
      : null;
  const amount = offer
    ? offer.salaryCurrency === 'BRL'
      ? offer.salaryAmount! * 100
      : null
    : (posting?.fixedSalaryCents ?? exact);
  const salaryCents = amount != null && amount > 0 && amount <= 2147483647 ? amount : null;
  const feeBasisPoints = client?.feeBasisPoints;
  const fee =
    client?.flatFeeCents ??
    (feeBasisPoints != null && salaryCents != null ? Math.round((salaryCents * feeBasisPoints) / 10000) : null);
  const exempt = posting?.feeExempt;
  return tx.admission.create({
    data: {
      orgId,
      opportunityId: row.id,
      postingId,
      clientId: client?.id,
      admittedAt: hiredAt,
      salaryCents,
      feeBasisPoints,
      flatFeeCents: client?.flatFeeCents,
      receivableCents: exempt ? 0 : fee != null && fee <= 2147483647 ? fee : null,
      receivableStatus: exempt ? 'EXEMPT' : 'DRAFT',
      guaranteeUntil: client?.guaranteeDays ? new Date(+hiredAt + client.guaranteeDays * day) : null,
    },
    select: { id: true },
  });
}

export async function sendAdmission(ctx: SessionContext, id: string) {
  requireRecruitingAccess(ctx);
  const { orgId } = ctx;
  const origin = emailPublicOrigin();
  if (!origin || !mailReady()) return false;
  const where = { ...admissionScope(orgId), id };
  const row = await db.admission.findFirst({
    where,
    select: {
      tokenHash: true,
      expiresAt: true,
      sentAt: true,
      opportunityId: true,
      opportunity: {
        select: { contact: { select: { emails: true, emailOptOutAt: true, emailBouncedAt: true } } },
      },
    },
  });
  const contact = row?.opportunity.contact;
  const toEmail = contact?.emails[0];
  if (
    !row ||
    !contact ||
    contact.emailOptOutAt ||
    contact.emailBouncedAt ||
    !toEmail ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) ||
    /\.invalid$/i.test(toEmail)
  )
    return false;
  if (!(await reserveRequest('admission-mail', [orgId, id], 3, 3600000))) return false;
  const token = Buffer.from(orgId).toString('base64url') + '.' + id + '.' + randomBytes(32).toString('base64url');
  const tokenHash = hash(token);
  const claimed = await db.admission.updateMany({
    where: { ...where, tokenHash: row.tokenHash },
    data: { tokenHash, expiresAt: new Date(Date.now() + 7 * day), sentAt: null },
  });
  if (!claimed.count) return false;
  const subject = 'Documentos para admissão · RGA';
  const result = await sendEmail(
    {
      orgId,
      opportunityId: row.opportunityId,
      actorId: ctx.userId ?? undefined,
      toEmail,
      subject,
      body: 'Link privado de admissão.',
    },
    'Envie seus documentos pelo link individual válido por sete dias.\n' + origin + '/portal/admissao#' + token,
  ).catch(() => null);
  const sent = result?.status === 'SENT';
  await db.admission.updateMany({
    where: { orgId, id, tokenHash },
    data: sent
      ? { sentAt: new Date() }
      : { tokenHash: row.tokenHash, expiresAt: row.expiresAt, sentAt: row.sentAt },
  });
  return sent;
}

function tokenScope(token: string) {
  if (typeof token !== 'string' || !/^[-\w]{1,256}\.[a-f0-9-]{36}\.[-\w]{43}$/.test(token))
    throw new Error('Link inválido.');
  const [tenant, id] = token.split('.');
  return {
    ...admissionScope(Buffer.from(tenant, 'base64url').toString()),
    id,
    tokenHash: hash(token),
    expiresAt: { gt: new Date() },
  };
}

export async function checklist(token: string) {
  const where = tokenScope(token);
  const row = await db.admission.findFirst({
    where,
    select: {
      documents: { where: { orgId: where.orgId, deletePendingAt: null }, select: { documentKind: true } },
    },
  });
  return row?.documents.map((file) => file.documentKind) ?? null;
}

export async function uploadAdmission(token: string, kind: string, file: File) {
  const where = tokenScope(token);
  const { orgId, id } = where;
  if (!['identity', 'address'].includes(kind) || file.type !== 'application/pdf' || file.size > 5242880)
    throw new Error('PDF inválido.');
  const row = await db.admission.findFirst({
    where: { ...where, documents: { none: { orgId, documentKind: kind } } },
    select: { opportunity: { select: { contactId: true } } },
  });
  if (!row || !(await reserveRequest('admission-file', [orgId, id], 12, 3600000)))
    throw new Error('Indisponível.');
  const data = Buffer.from(await file.arrayBuffer());
  validateBucketResume(data, file.type);
  const stored = await storeFile(
    { orgId, filename: kind === 'identity' ? 'Identidade.pdf' : 'Endereco.pdf', mime: file.type, data },
    { staged: true },
  );
  let linked = false;
  try {
    await db.$transaction(async (tx) => {
      const { contactId } = row.opportunity;
      if (
        !(await lockIdentifiableContact(tx, orgId, contactId)) ||
        !(await tx.admission.count({
          where: { ...tokenScope(token), opportunity: { ...where.opportunity, contactId } },
        }))
      )
        throw new Error('Link expirado.');
      await tx.storedFile.update({
        where: { orgId, id: stored.id, deletePendingAt: { gt: new Date() } },
        data: { contactId, admissionId: id, documentKind: kind, deletePendingAt: null },
      });
    });
    linked = true;
  } finally {
    if (!linked) await discardUnlinkedFile(orgId, stored.id);
  }
}

export async function replaceHire(ctx: SessionContext, id: string) {
  requireRecruitingAccess(ctx);
  const { orgId } = ctx;
  const today = taskDate(taskDay());
  const result = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Admission" WHERE id=${id} AND "orgId"=${orgId} FOR UPDATE`;
    const row = await tx.admission.findFirst({
      where: { ...admissionScope(orgId), id, admittedAt: { lte: today }, guaranteeUntil: { gte: today } },
      select: {
        postingId: true,
        clientId: true,
        opportunityId: true,
        opportunity: { select: { postingId: true } },
        replacement: { select: { id: true, orgId: true } },
      },
    });
    if (!row?.clientId || !row.postingId || row.opportunity.postingId !== row.postingId)
      throw new Error('Garantia indisponível.');
    if (row.replacement?.orgId === orgId) return row.replacement.id;
    const source = await tx.posting.findFirstOrThrow({
      where: {
        orgId,
        id: row.postingId,
        clientCompanyId: row.clientId,
        clientCompany: { orgId, active: true },
        AND: [
          { OR: [{ departmentId: null }, { department: { orgId } }] },
          { OR: [{ ownerId: null }, { owner: { orgId } }] },
          { OR: [{ logoFileId: null }, { logoFile: { orgId, documentKind: null, deletePendingAt: null } }] },
        ],
      },
      include: { planSteps: { where: { orgId } }, stageExclusions: { where: { stage: { orgId } } } },
    });
    const content = postingContent(source.content);
    const copy = await tx.posting.create({
      data: {
        orgId,
        slug: 'reposicao-' + randomUUID(),
        state: 'DRAFT',
        replacementForId: id,
        feeExempt: true,
        title: source.title,
        clientCompanyId: row.clientId,
        departmentId: source.departmentId,
        ownerId: source.ownerId,
        logoFileId: source.logoFileId,
        location: source.location,
        workplaceType: source.workplaceType,
        commitment: source.commitment,
        fixedSalaryCents: source.fixedSalaryCents,
        salaryMin: source.salaryMin,
        salaryMax: source.salaryMax,
        salaryCurrency: source.salaryCurrency,
        tags: source.tags,
        matchCriteria: source.matchCriteria ?? Prisma.DbNull,
        competencyPlan: source.competencyPlan ?? Prisma.DbNull,
        content: {
          ...content,
          advertisement: { ...postingContent(content.advertisement), openings: '1' },
        } as Prisma.InputJsonValue,
        planSteps: {
          create: source.planSteps.map(({ title, durationMins, focusAreas, order }) => ({
            orgId,
            title,
            durationMins,
            focusAreas,
            order,
          })),
        },
        stageExclusions: { create: source.stageExclusions.map(({ stageId }) => ({ stageId })) },
      },
    });
    await emitEvent(tx, {
      orgId,
      ...actorOf(ctx),
      verb: 'replacement.created',
      subjectType: 'opportunity',
      subjectId: row.opportunityId,
      payload: { postingId: copy.id },
    });
    return copy.id;
  });
  invalidateListMeta(orgId);
  return result;
}
