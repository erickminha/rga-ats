import type { Opportunity, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import type { SessionContext } from '@/lib/session';
import { taskDate, taskDay } from '@/lib/task-dates';
import { cancelDisc, createDiscInvite, emailDisc } from './native-disc';
import { emailPublicOrigin } from '@/lib/base-url';

export function mailReady() {
  return Boolean(
    process.env.SMTP_URL?.trim() || (process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim()),
  );
}

export const discStages = ['Avaliação DISC', 'DISC'];
export function followUpDate(now: Date) {
  const date = taskDate(taskDay(now));
  for (let days = 0; days < 3;) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (![0, 6].includes(date.getUTCDay())) days++;
  }
  return date;
}

export async function stageEntry(
  tx: Prisma.TransactionClient,
  ctx: SessionContext,
  row: Opportunity,
  name: string,
) {
  const { orgId, userId } = ctx;
  if (row.status !== 'ACTIVE' || row.confidential || !row.postingId) return false;
  if (discStages.some((label) => label.toLowerCase() === name.trim().toLowerCase())) return true;
  if (name.trim().toLowerCase() !== 'finalistas') return false;
  const posting = await tx.posting.findFirst({
    where: { orgId, id: row.postingId, state: 'PUBLISHED', clientCompany: { orgId, active: true } },
    select: { clientCompanyId: true },
  });
  if (posting?.clientCompanyId) {
    await tx.opportunity.updateMany({
      where: { orgId, id: row.id, contact: { orgId, isAnonymized: false, retentionHold: false } },
      data: { finalistClientId: posting.clientCompanyId },
    });
  }
  const task = { orgId, opportunityId: row.id, title: 'Acompanhar retorno do cliente' };
  if (!(await tx.task.count({ where: { ...task, completedAt: null } }))) {
    await tx.task.create({
      data: { ...task, dueAt: followUpDate(new Date()), creatorId: userId, assigneeId: userId },
    });
  }
  return false;
}

export async function inviteOnEntry(ctx: SessionContext, row: Opportunity) {
  const { orgId, userId } = ctx;
  const where = {
    orgId,
    id: row.id,
    stageId: row.stageId,
    status: 'ACTIVE' as const,
    confidential: false,
    contact: { orgId, retentionHold: false, isAnonymized: false },
    nativeDiscs: {
      none: { cancelledAt: null, OR: [{ submittedAt: { not: null } }, { expiresAt: { gt: new Date() } }] },
    },
    NOT: { recruitingAssessment: { disc: { path: ['complete'], equals: true } } },
  };
  if (!row.postingId || !(await db.opportunity.count({ where }))) return;
  const origin = emailPublicOrigin();
  let invite;
  try {
    if (!origin || !mailReady()) throw new Error('Envio indisponível');
    invite = await createDiscInvite(ctx, row.id, 7, false, false, {
      postingId: row.postingId,
      stageId: row.stageId,
    });
    await emailDisc(ctx, invite.token, origin, row.stageId);
  } catch {
    if (invite) await cancelDisc(ctx, invite.inviteId);
    if (await db.opportunity.count({ where })) {
      await db.task.create({
        data: {
          orgId,
          opportunityId: row.id,
          creatorId: userId,
          assigneeId: userId,
          title: 'Conferir envio do convite DISC',
          dueAt: taskDate(taskDay()),
        },
      });
    }
  }
}
