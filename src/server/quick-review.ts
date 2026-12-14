import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { outcomeCategory } from '@/lib/i18n/pt-BR/recruiting';
import { archiveOpportunity, moveStage } from './opportunities';
import { availableStageWhere } from './stages';
import { cancelDisc, createDiscInvite, DiscInviteError, emailDisc, realDiscAvailable } from './native-disc';
import { invalidateListMeta } from './lists/cache';

const file = { select: { id: true, orgId: true, contactId: true, deletePendingAt: true, mime: true, resumeContent: true } };
function scope(orgId: string, postingId: string): Prisma.OpportunityWhereInput {
  return { orgId, postingId, status: 'ACTIVE', confidential: false,
    posting: { orgId, state: { not: 'CLOSED' } },
    contact: { orgId, isAnonymized: false, retentionHold: false, OR: [
      { consents: { none: { orgId, purpose: 'PROFILE_STORAGE' } } },
      { consents: { some: { orgId, purpose: 'PROFILE_STORAGE', withdrawnAt: null } } },
    ] },
    stage: { orgId, disabled: false, type: { in: ['LEAD','APPLICANT','SCREEN'] } } };
}

export async function nextReview(ctx: SessionContext, postingId: string, skip: string[] = []) {
  requireRecruitingAccess(ctx);
  if (!postingId || !Array.isArray(skip) || skip.length > 500) throw new Error('Fila inválida.');
  const row = await db.opportunity.findFirst({
    where: { ...scope(ctx.orgId, postingId), id: { notIn: skip } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, stageId: true, applicationResume: file,
      contact: { select: { id: true, name: true, headline: true, resumeFile: file, resumeText: true } } },
  });
  if (!row) return null;
  const cv = row.applicationResume ?? row.contact.resumeFile;
  const valid = cv && cv.orgId === ctx.orgId && cv.contactId === row.contact.id && !cv.deletePendingAt;
  return { id: row.id, stageId: row.stageId, name: row.contact.name, headline: row.contact.headline,
    pdf: valid && cv.mime === 'application/pdf' ? cv.id : null,
    text: cv && !valid ? null : cv?.resumeContent || (!row.applicationResume || cv?.id === row.contact.resumeFile?.id ? row.contact.resumeText : null) };
}

export function mailReady() {
  return Boolean(process.env.SMTP_URL?.trim() || (process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim()));
}

async function bankReason(orgId: string) {
  const reason = await db.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'bank:' + orgId}))`;
    const data = { orgId, name: 'Banco de talentos', category: 'ADMINISTRATIVE' as const, countsAsRejection: false };
    return await tx.archiveReason.findFirst({ where: data }) ?? tx.archiveReason.create({ data });
  });
  invalidateListMeta(orgId);
  return reason.id;
}

export type ReviewChoice = 'approve' | 'bank' | 'reject';
export async function decideReview(ctx: SessionContext, postingId: string, id: string, stageId: string,
  choice: ReviewChoice, reasonId: string, origin: string | null) {
  requireRecruitingAccess(ctx);
  const { orgId } = ctx;
  const expected = { postingId, stageId };
  if (!id || !postingId || !stageId || !['approve','bank','reject'].includes(choice)) throw new Error('Dados inválidos.');
  const row = await db.opportunity.findFirst({ where: { ...scope(orgId, postingId), id, stageId },
    select: { contact: { select: { emails: true, emailOptOutAt: true } } } });
  if (!row) throw new DiscInviteError('Participação indisponível. Atualize a fila.');
  if (choice !== 'approve') {
    if (choice === 'bank') reasonId = await bankReason(orgId);
    else {
      const reason = reasonId && await db.archiveReason.findFirst({ where: { id: reasonId, orgId } });
      if (!reason || outcomeCategory(reason) !== 'REJECTION') throw new DiscInviteError('Selecione um motivo de reprovação.');
    }
    await archiveOpportunity(ctx, id, reasonId, { expected });
    return;
  }
  if (!origin || !realDiscAvailable(orgId) || !mailReady()) throw new DiscInviteError('Confira o DISC oficial, a origem pública e o serviço de e-mail antes de aprovar.');
  const email = row.contact.emails[0];
  if (row.contact.emailOptOutAt || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || /\.invalid$/i.test(email)) throw new DiscInviteError('Confira o e-mail do candidato.');
  const stage = await db.stage.findFirst({ where: { ...availableStageWhere(orgId, postingId), type: 'ONSITE',
    name: { in: ['Avaliação DISC', 'DISC'], mode: 'insensitive' } } });
  if (!stage) throw new DiscInviteError('Habilite a etapa Avaliação DISC nesta vaga.');
  const invite = await createDiscInvite(ctx, id, 7, false, false, expected);
  try {
    await emailDisc(ctx, invite.token, origin);
  } catch {
    await cancelDisc(ctx, invite.inviteId);
    throw new DiscInviteError('Envio não confirmado. Convite cancelado, tente novamente.');
  }
  try {
    await moveStage(ctx, id, stage.id, { expected });
  } catch {
    throw new DiscInviteError('Convite enviado. Confira a etapa no perfil antes de continuar.');
  }
}
