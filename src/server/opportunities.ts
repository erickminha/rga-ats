import { recordAdmission, sendAdmission } from './admissions';
import { stageEntry, inviteOnEntry } from './stage-automation';
import { knownContact } from '@/server/contact-identity';
import { maybeAutoSendSchedulingLink } from '@/server/scheduling';
import { emailPublicOrigin } from '@/lib/base-url';
import { dayBR, outcomeCategory } from '@/lib/i18n/pt-BR/recruiting';
import { lockIdentifiableContact } from '@/server/contact-lock';
import type { Origin } from '@prisma/client';
import { db } from '@/lib/db';
import { actorOf, emitEvent } from '@/server/events';
import { buildOpportunityVars, localizedEmailTemplate, sendEmail } from '@/server/email';
import { availableStageWhere } from '@/server/stages';
import { isAdmin, requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { storeExtractedResume, type ResumeUpload } from '@/server/resume-upload';
import { discardUnlinkedFile } from '@/server/storage';
import { MAX_RESUME_BYTES } from '@/server/resume';
import { textFields } from '@/server/text';
import { capName } from '@/lib/utils';
import { invalidateContactCounts, invalidatePipelineCounts } from '@/server/lists/cache';

export type CreateCandidateInput = {
  name: string;
  email?: string;
  headline?: string;
  location?: string;
  postingId?: string;
  stageId: string;
  origin: Origin;
  source?: string;
  resume?: ResumeUpload;
};

export class CandidateResumeError extends Error {}

/**
 * Add a candidate: reuses an existing contact when the email matches
 * (Lever model — one person, many opportunities), then opens a new
 * opportunity in the given stage.
 */
export async function createCandidate(ctx: SessionContext, input: CreateCandidateInput) {
  requireRecruitingAccess(ctx);
  const email = input.email?.toLowerCase().trim() || null;
  if (input.resume && input.resume.data.byteLength > MAX_RESUME_BYTES) {
    throw new CandidateResumeError('O currículo deve ter até 5 MB.');
  }
  if(input.resume && input.postingId && !await db.posting.count({where:{id:input.postingId,orgId:ctx.orgId,state:{not:'CLOSED'}}}))
    throw new CandidateResumeError('Vaga indisponível.');
  const resume = input.resume ? await storeExtractedResume(ctx.orgId, input.resume, !!input.postingId) : null;
  let linked = false;
  try {

    const created = await db.$transaction(async (tx) => {
      const stage = await tx.stage.findFirst({ where: { id: input.stageId, ...availableStageWhere(ctx.orgId, input.postingId) } });
      if (!stage || stage.type === 'HIRED') throw new CandidateResumeError('Escolha uma etapa inicial anterior à contratação.');
      if (input.postingId) {
        const posting = await tx.posting.findFirst({
          where: { id: input.postingId, orgId: ctx.orgId, ...(resume ? {state:{not:'CLOSED' as const}} : {}) },
        });
        if (!posting) throw new Error('Vaga não encontrada.');
      }

      let contact = email ? await knownContact(tx, ctx.orgId, [email]) : null;
      if (!contact) {
        contact = await tx.contact.create({
          data: {
            orgId: ctx.orgId,
            name: capName(input.name),
            headline: input.headline || null,
            location: input.location || null,
            emails: email ? [email] : [],
          },
        });
        await emitEvent(tx, {
          orgId: ctx.orgId,
          ...actorOf(ctx),
          verb: 'contact.created',
          subjectType: 'contact',
          subjectId: contact.id,
          payload: { name: contact.name },
        });
      }

      if (resume) {
        if (!await lockIdentifiableContact(tx, ctx.orgId, contact.id)) throw new CandidateResumeError('Cadastro indisponível para receber arquivos.');
        await tx.contact.updateMany({
          where: { id: contact.id, orgId: ctx.orgId, isAnonymized: false, resumeFileId: null },
          data: { resumeFileId: resume.file.id, resumeText: resume.extracted.text },
        });
        await tx.storedFile.update({
          where: { orgId:ctx.orgId, id: resume.file.id, deletePendingAt: { gt: new Date() } },
          data: { deletePendingAt: null, contactId: contact.id, resumeVersion: true, resumeContent: resume.extracted.text, uploadedById: ctx.userId, ...textFields(resume.extracted, new Date()), ...resume.structured },
        });
      }

      const opportunity = await tx.opportunity.create({
        data: {
          orgId: ctx.orgId,
          contactId: contact.id,
          applicationResumeId: resume?.file.id,
          postingId: input.postingId || null,
          stageId: stage.id,
          origin: input.origin,
          source: input.source || null,
          ownerId: ctx.userId,
        },
      });
      await tx.stageTransition.create({
        data: { opportunityId: opportunity.id, toStageId: stage.id, actorId: ctx.userId },
      });
      await emitEvent(tx, {
        orgId: ctx.orgId,
        ...actorOf(ctx),
        verb: 'opportunity.created',
        subjectType: 'opportunity',
        subjectId: opportunity.id,
        payload: { contactName: contact.name, stageName: stage.name },
      });
      return { opportunity, invite: await stageEntry(tx, ctx, opportunity, stage.name) };
    });
    linked = true;
    if (created.invite) await inviteOnEntry(ctx, created.opportunity);
    invalidatePipelineCounts(ctx.orgId);
    invalidateContactCounts(ctx.orgId);
    return created.opportunity;
  } finally {
    if (resume && !linked) await discardUnlinkedFile(ctx.orgId, resume.file.id).catch(() => undefined);
  }
}

/**
 * Options for the write paths below. Bulk actions pass invalidate: false for
 * each item and expire the list caches once for the whole chunk, since an
 * expired tag also makes a Server Action send back a re-rendered page.
 */
export type WriteOptions = { expected?: { postingId: string; stageId: string }; invalidate?: boolean; note?: string; hireDate?: string; requireHireDate?: boolean; correctHire?: boolean };

function effectiveHireDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > dayBR()) {
    throw new Error('Informe uma data de contratação válida até hoje.');
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error('Data de contratação inválida.');
  return date;
}

function movementNote(value: string | undefined) {
  if (value && value.length > 2000) throw new Error('A observação deve ter até 2.000 caracteres.');
  return value?.trim() || undefined;
}

export async function moveStage(
  ctx: SessionContext,
  opportunityId: string,
  toStageId: string,
  { expected, invalidate = true, hireDate, requireHireDate, note, correctHire }: WriteOptions = {},
) {
  requireRecruitingAccess(ctx);
  if (correctHire && (!isAdmin(ctx) || !movementNote(note))) throw new Error('A correção exige perfil de administração e justificativa.');
  const result = await db.$transaction(async (tx) => {
    const opportunity = await tx.opportunity.findFirst({
      where: { id: opportunityId, orgId: ctx.orgId, contact: { isAnonymized: false } },
      include: { stage: true, contact: true, posting: true },
    });
    if (!opportunity) throw new Error('Opportunity not found');
    const toStage = await tx.stage.findFirst({ where: { id: toStageId, ...availableStageWhere(ctx.orgId, opportunity.postingId) } });
    if (!toStage) throw new Error('Etapa não encontrada.');
    if (opportunity.stageId === toStage.id) return { updated: opportunity, destination: null };

    if (!await lockIdentifiableContact(tx, ctx.orgId, opportunity.contactId)) throw new Error('Cadastro anonimizado.');
    const current = await tx.opportunity.findUniqueOrThrow({ where: { orgId:ctx.orgId, id: opportunity.id }, include: { stage: true } });
    if (expected && (current.status !== 'ACTIVE' || current.confidential || current.stageId !== expected.stageId ||
      current.postingId !== expected.postingId || !await tx.posting.count({ where: { orgId: ctx.orgId, id: expected.postingId, state: { not: 'CLOSED' } } }))) {
      throw new Error('A participação mudou. Atualize a triagem.');
    }
    if (current.stageId === toStage.id) return { updated: current, destination: null };
    const hiring = toStage.type === 'HIRED';
    if (hiring && current.status !== 'ACTIVE') throw new Error('Reabra a participação antes de contratar.');
    if (hiring && requireHireDate && !hireDate) throw new Error('Confirme a data efetiva da contratação.');
    if (correctHire && (current.status !== 'HIRED' || hiring)) throw new Error('Selecione uma etapa anterior à contratação.');
    if (current.status === 'HIRED' && !correctHire) throw new Error('A contratação já foi registrada nesta participação.');
    if (correctHire && opportunity.posting?.requisitionId) {
      await tx.requisition.updateMany({
        where: { id: opportunity.posting.requisitionId, orgId: ctx.orgId, filled: { gt: 0 } },
        data: { filled: { decrement: 1 } },
      });
    }
    const hiredAt = hiring ? effectiveHireDate(hireDate ?? dayBR()) : null;
    if (hiring && opportunity.posting?.requisitionId) {
      await tx.requisition.update({
        where: { orgId:ctx.orgId,id: opportunity.posting.requisitionId },
        data: { filled: { increment: 1 } },
      });
    }
    const updated = await tx.opportunity.update({
      where: { orgId:ctx.orgId, id: opportunity.id },
      data: {
        stageId: toStage.id, finalistClientId: null,
        stageChangedAt: new Date(),
        status: correctHire ? 'ACTIVE' : hiring ? 'HIRED' : current.status,
        ...(hiredAt || correctHire ? { hiredAt } : {}),
      },
    });
    await tx.stageTransition.create({
      data: {
        opportunityId: opportunity.id,
        fromStageId: current.stageId,
        toStageId: toStage.id,
        actorId: ctx.userId,
      },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb: toStage.type === 'HIRED' ? 'opportunity.hired' : 'opportunity.stage_changed',
      subjectType: 'opportunity',
      subjectId: opportunity.id,
      payload: {
        contactName: opportunity.contact.name,
        from: current.stage.name,
        note: movementNote(note),
        ...(correctHire ? { correctedHire: true } : {}),
        ...(hiredAt ? { hiredAt: hiredAt.toISOString().slice(0, 10), postingId: current.postingId, clientCompanyId: opportunity.posting?.clientCompanyId } : {}),
        to: toStage.name,
      },
    });
    const invite = !correctHire && await stageEntry(tx, ctx, updated, toStage.name);
    if (correctHire) {
      const active = { orgId: ctx.orgId, opportunityId, cancelledAt: null };
      if (await tx.admission.count({ where: { ...active, receivableStatus: { in: ['INVOICED', 'PAID'] } } }))
        throw new Error('Há nota fiscal ou recebimento registrado. Resolva o faturamento antes de corrigir a contratação.');
      if (await tx.admission.count({ where: { ...active, replacement: { orgId: ctx.orgId } } }))
        throw new Error('Há uma reposição vinculada à contratação.');
      await tx.admission.updateMany({ where: active, data: { cancelledAt: new Date(), tokenHash: null, expiresAt: null, receivableStatus: 'CANCELLED' } });
    }
    const admission = hiring ? await recordAdmission(tx, updated) : null;
    return { updated, destination: toStage, invite, admission };
  });
  if (invalidate) invalidatePipelineCounts(ctx.orgId);

  const origin = emailPublicOrigin();
  if (result.admission) await sendAdmission(ctx, result.admission.id).catch(() => false);
  else if (result.invite) await inviteOnEntry(ctx, result.updated);
  else if (origin && result.destination && !correctHire) {
    await maybeAutoSendSchedulingLink(ctx, opportunityId, result.destination, origin);
  }
  return result.updated;
}

export async function archiveOpportunity(
  ctx: SessionContext,
  opportunityId: string,
  archiveReasonId: string,
  { expected, invalidate = true, note }: WriteOptions = {},
) {
  requireRecruitingAccess(ctx);
  const result = await db.$transaction(async (tx) => {
    const opportunity = await tx.opportunity.findFirst({
      where: { id: opportunityId, orgId: ctx.orgId },
      include: { contact: true, stage: true },
    });
    if (!opportunity || !await lockIdentifiableContact(tx, ctx.orgId, opportunity.contactId)) throw new Error('Participação indisponível.');
    const current = await tx.opportunity.findUniqueOrThrow({ where: { orgId:ctx.orgId, id: opportunity.id }, include: { stage: true } });
    if (expected && (current.status !== 'ACTIVE' || current.confidential || current.stageId !== expected.stageId ||
      current.postingId !== expected.postingId || !await tx.posting.count({ where: { orgId: ctx.orgId, id: expected.postingId, state: { not: 'CLOSED' } } }))) {
      throw new Error('A participação mudou. Atualize a triagem.');
    }
    if (current.status === 'ARCHIVED') return { updated: current, countsAsRejection: false };
    if (current.status === 'HIRED') throw new Error('A contratação já foi registrada nesta participação.');
    const reason = await tx.archiveReason.findFirst({
      where: { id: archiveReasonId, orgId: ctx.orgId },
    });
    if (!reason) throw new Error('Archive reason not found');

    const updated = await tx.opportunity.update({
      where: { orgId:ctx.orgId, id: opportunity.id },
      data: { status: 'ARCHIVED', archiveReasonId: reason.id, archivedAt: new Date() },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb: 'opportunity.archived',
      subjectType: 'opportunity',
      subjectId: opportunity.id,
      payload: {
        contactName: opportunity.contact.name, reason: reason.name, reasonId: reason.id,
        category: outcomeCategory(reason), postingId: current.postingId,
        stageId: current.stageId, stage: current.stage.name, note: movementNote(note),
      },
    });
    return { updated, countsAsRejection: outcomeCategory(reason) === 'REJECTION' };
  });
  if (invalidate) invalidatePipelineCounts(ctx.orgId);

  // Automated rejection email, delayed so a mistaken archive can be undone
  if (result.countsAsRejection) {
    const org = await db.organization.findUnique({ where: { id: ctx.orgId } });
    if (org?.autoRejectTemplateId) {
      const template = await db.emailTemplate.findFirst({
        where: { id: org.autoRejectTemplateId, orgId: ctx.orgId },
      });
      const { vars, toEmail, contactId } = await buildOpportunityVars(ctx.orgId,opportunityId);
      if (template && toEmail) {
        await sendEmail({
          orgId: ctx.orgId,
          actorId: ctx.userId ?? undefined,
          contactId,
          opportunityId,
          templateId: template.id,
          toEmail,
          subject: localizedEmailTemplate(template).subject,
          body: localizedEmailTemplate(template).body,
          vars,
          scheduledAt: new Date(Date.now() + org.autoRejectDelayHours * 3_600_000),
        });
      }
    }
  }

  return result.updated;
}

export async function unarchiveOpportunity(ctx: SessionContext, opportunityId: string, stageId?: string) {
  requireRecruitingAccess(ctx);
  const result = await db.$transaction(async (tx) => {
    const opportunity = await tx.opportunity.findFirst({
      where: { id: opportunityId, orgId: ctx.orgId },
      include: { contact: true },
    });
    if (!opportunity) throw new Error('Opportunity not found');

    if (!await lockIdentifiableContact(tx, ctx.orgId, opportunity.contactId)) throw new Error('Cadastro anonimizado.');
    const current = await tx.opportunity.findUniqueOrThrow({ where: { orgId:ctx.orgId, id: opportunity.id }, include: { stage: true } });
    if (current.status !== 'ARCHIVED') return { updated: current, invite: false };
    const stage = stageId || current.stage.type === 'HIRED' ? await tx.stage.findFirst({
      where: { ...availableStageWhere(ctx.orgId, current.postingId), type: { not: 'HIRED' }, ...(stageId ? { id: stageId } : {}) },
      orderBy: { order: 'asc' },
    }) : current.stage;
    if (!stage) throw new Error('Selecione uma etapa válida para reabrir.');
    const changedStage = stage.id !== current.stageId;
    const updated = await tx.opportunity.update({
      where: { orgId:ctx.orgId, id: opportunity.id },
      data: {
        status: 'ACTIVE', finalistClientId: null, archiveReasonId: null, archivedAt: null, hiredAt: null,
        ...(changedStage ? { stageId: stage.id, stageChangedAt: new Date() } : {}),
      },
    });
    if (changedStage) await tx.stageTransition.create({
      data: { opportunityId: current.id, fromStageId: current.stageId, toStageId: stage.id, actorId: ctx.userId },
    });
    const org = await tx.organization.findUnique({ where: { id: ctx.orgId }, select: { autoRejectTemplateId: true } });
    if (org?.autoRejectTemplateId) await tx.emailMessage.updateMany({
      where: { orgId: ctx.orgId, opportunityId, templateId: org.autoRejectTemplateId, status: 'SCHEDULED', deliveryClaimedAt: null },
      data: { status: 'CANCELED' },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb: 'opportunity.unarchived',
      subjectType: 'opportunity',
      subjectId: opportunity.id,
      payload: { contactName: opportunity.contact.name, from: current.stage.name, to: stage.name },
    });
    return { updated, invite: await stageEntry(tx, ctx, updated, stage.name) };
  });
  invalidatePipelineCounts(ctx.orgId);
  if (result.invite) await inviteOnEntry(ctx, result.updated);
  return result.updated;
}

export async function addNote(ctx: SessionContext, opportunityId: string, body: string) {
  requireRecruitingAccess(ctx);
  if (!ctx.userId) throw new Error('Notes require a user author');
  const authorId = ctx.userId;
  return db.$transaction(async (tx) => {
    const opportunity = await tx.opportunity.findFirst({
      where: { id: opportunityId, orgId: ctx.orgId },
      include: { contact: true },
    });
    if (!opportunity) throw new Error('Opportunity not found');
    if (!await lockIdentifiableContact(tx, ctx.orgId, opportunity.contactId)) throw new Error('Cadastro anonimizado.');

    const note = await tx.note.create({
      data: { orgId: ctx.orgId, opportunityId: opportunity.id, authorId, body },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb: 'note.added',
      subjectType: 'opportunity',
      subjectId: opportunity.id,
      payload: { contactName: opportunity.contact.name },
    });
    return note;
  });
}
