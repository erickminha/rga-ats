import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, type SessionContext } from '@/lib/session';
import { taskDate, taskDay } from '@/lib/task-dates';
import type { CommercialSnapshot } from '@/lib/commercial';
import { lockIdentifiableContact } from './contact-lock';
import { actorOf, emitEvent } from './events';
import { MAX_RESUME_BYTES } from './resume';
import { sniffFormat } from './text';
import { discardUnlinkedFile, storeFile } from './storage';

export const admissionOpportunity = (orgId: string) => ({
  orgId, status: 'HIRED', confidential: false, posting: { orgId },
  contact: { orgId, isAnonymized: false, retentionHold: false },
} satisfies Prisma.OpportunityWhereInput);

export const admissionScope = (orgId: string) => ({ orgId, opportunity: admissionOpportunity(orgId) });

function requireAdmission(ctx: SessionContext) {
  if (!isAdmin(ctx) || !ctx.userId) throw new Error('Acesso restrito à administração.');
  return ctx.userId;
}

function text(form: FormData, name: string, max: number, required = true) {
  const value = form.get(name);
  if (value !== null && typeof value !== 'string') throw new Error('Campo inválido.');
  const result = (value ?? '').trim();
  if ((required && !result) || result.length > max) throw new Error('Confira os campos obrigatórios.');
  return result;
}

const iso = (date: Date) => date.toISOString().slice(0, 10);
const daysFrom = (date: Date, days: number) => new Date(+date + days * 86_400_000);

async function audit(tx: Prisma.TransactionClient, ctx: SessionContext, opportunityId: string, verb: string) {
  await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), subjectType: 'opportunity', subjectId: opportunityId, verb });
}

async function lockAdmission(tx: Prisma.TransactionClient, ctx: SessionContext, id: string) {
  const scope = { id, ...admissionScope(ctx.orgId) };
  const owner = await tx.admissionRecord.findFirst({ where: scope,
    select: { opportunity: { select: { contactId: true } } } });
  if (!owner || !await lockIdentifiableContact(tx, ctx.orgId, owner.opportunity.contactId)) throw new Error('Admissão indisponível.');
  const row = await tx.admissionRecord.findFirst({ where: scope, include: { opportunity: { include: { posting: true } } } });
  if (!row) throw new Error('Admissão indisponível.');
  return row;
}

export async function openAdmission(ctx: SessionContext, form: FormData) {
  requireAdmission(ctx);
  const opportunityId = text(form, 'opportunityId', 100);
  return db.$transaction(async tx => {
    const opportunity = await tx.opportunity.findFirst({ where: { id: opportunityId, ...admissionOpportunity(ctx.orgId) },
      select: { contactId: true } });
    if (!opportunity || !await lockIdentifiableContact(tx, ctx.orgId, opportunity.contactId) ||
      !await tx.opportunity.findFirst({ where: { id: opportunityId, ...admissionOpportunity(ctx.orgId) }, select: { id: true } })) {
      throw new Error('Seleção indisponível para admissão.');
    }
    const existing = await tx.admissionRecord.findUnique({ where: { opportunityId }, select: { id: true } });
    if (existing) return existing.id;
    const row = await tx.admissionRecord.create({ data: { orgId: ctx.orgId, opportunityId }, select: { id: true } });
    await audit(tx, ctx, opportunityId, 'admission.opened');
    return row.id;
  });
}

export async function confirmAdmission(ctx: SessionContext, id: string, form: FormData) {
  requireAdmission(ctx);
  const start = taskDate(text(form, 'startedOn', 10));
  if (iso(start) > taskDay()) throw new Error('Registre o início depois da admissão efetiva.');
  const contractId = text(form, 'contractId', 100, false);
  return db.$transaction(async tx => {
    const row = await lockAdmission(tx, ctx, id);
    if (row.startedOn) throw new Error('A admissão efetiva já foi registrada.');
    const posting = row.opportunity.posting;
    const contract = contractId && posting?.clientCompanyId ? await tx.commercialContract.findFirst({
      where: { id: contractId, orgId: ctx.orgId, clientId: posting.clientCompanyId, postingId: posting.id,
        client: { orgId: ctx.orgId } },
    }) : null;
    if (contractId && !contract) throw new Error('Contrato indisponível para esta vaga.');
    const terms = contract?.snapshot as unknown as CommercialSnapshot | undefined;
    const guaranteeUntil = terms && terms.guaranteeDays > 0 ? daysFrom(start, terms.guaranteeDays - 1) : null;
    await tx.admissionRecord.update({ where: { id }, data: { startedOn: start, contractId: contract?.id, guaranteeUntil } });
    await audit(tx, ctx, row.opportunityId, 'admission.confirmed');
  });
}

export async function registerAdmissionChecklist(ctx: SessionContext, id: string, form: FormData) {
  requireAdmission(ctx);
  const label = text(form, 'label', 180);
  return db.$transaction(async tx => {
    const row = await lockAdmission(tx, ctx, id);
    await tx.admissionDocument.create({ data: { admissionId: id, label } });
    await audit(tx, ctx, row.opportunityId, 'admission.document_requested');
  });
}

export async function receiveAdmissionDocument(ctx: SessionContext, id: string, form: FormData) {
  const uploadedById = requireAdmission(ctx);
  const docId = text(form, 'documentId', 100);
  const admission = await db.admissionRecord.findFirst({ where: { id, ...admissionScope(ctx.orgId),
    documents: { some: { id: docId, fileId: null } } }, select: { id: true } });
  if (!admission) throw new Error('Item indisponível.');
  const upload = form.get('file');
  if (!(upload instanceof File) || !upload.size || upload.size > MAX_RESUME_BYTES) throw new Error('Envie um PDF de até 5 MB.');
  const data = Buffer.from(await upload.arrayBuffer());
  if (sniffFormat(data).format !== 'pdf') throw new Error('Envie um arquivo PDF.');
  const staged = await storeFile({ orgId: ctx.orgId, filename: 'documento-admissional.pdf', mime: 'application/pdf', data }, { staged: true });
  try {
    await db.$transaction(async tx => {
      const row = await lockAdmission(tx, ctx, id);
      const result = await tx.admissionDocument.updateMany({ where: { id: docId, admissionId: id, fileId: null },
        data: { fileId: staged.id, receivedAt: new Date() } });
      if (!result.count) throw new Error('Item indisponível.');
      await tx.storedFile.update({ where: { id: staged.id, orgId: ctx.orgId, deletePendingAt: { gt: new Date() } }, data: { contactId: row.opportunity.contactId, uploadedById, deletePendingAt: null } });
      await audit(tx, ctx, row.opportunityId, 'admission.document_received');
    });
  } catch (error) {
    await discardUnlinkedFile(ctx.orgId, staged.id);
    throw error;
  }
}

export async function verifyAdmissionDocument(ctx: SessionContext, id: string, form: FormData) {
  requireAdmission(ctx);
  const docId = text(form, 'documentId', 100);
  return db.$transaction(async tx => {
    const row = await lockAdmission(tx, ctx, id);
    const result = await tx.admissionDocument.updateMany({ where: { id: docId, admissionId: id, fileId: { not: null }, verifiedAt: null },
      data: { verifiedAt: new Date() } });
    if (!result.count) throw new Error('O documento ainda está indisponível ou já foi conferido.');
    await audit(tx, ctx, row.opportunityId, 'admission.document_verified');
  });
}

export async function finishGuarantee(ctx: SessionContext, id: string, form: FormData, replacement: boolean) {
  requireAdmission(ctx);
  const note = text(form, 'note', 1200);
  return db.$transaction(async tx => {
    const row = await lockAdmission(tx, ctx, id);
    if (!row.guaranteeUntil || row.guaranteeClosedAt) throw new Error('Garantia indisponível.');
    const original = row.opportunity.posting;
    const contract = row.contractId ? await tx.commercialContract.findFirst({
      where: { orgId: ctx.orgId, id: row.contractId, postingId: original?.id, clientId: original?.clientCompanyId ?? '' },
      select: { id: true },
    }) : null;
    if (replacement && (!contract || !original || iso(row.guaranteeUntil) < taskDay() || form.get('covered') !== 'on')) {
      throw new Error('Confira o prazo e confirme que a reposição está coberta pelo contrato.');
    }
    const posting = replacement && original ? await tx.posting.create({ data: {
      orgId: ctx.orgId, title: original.title + ' · Reposição', slug: 'reposicao-' + randomUUID().slice(0, 16),
      clientCompanyId: original.clientCompanyId, state: 'DRAFT', departmentId: original.departmentId,
      location: original.location, workplaceType: original.workplaceType, commitment: original.commitment,
      salaryMin: original.salaryMin, salaryMax: original.salaryMax, salaryCurrency: original.salaryCurrency,
      content: original.content ?? undefined, tags: original.tags, ownerId: original.ownerId,
    }, select: { id: true } }) : null;
    await tx.admissionRecord.update({ where: { id }, data: { guaranteeClosedAt: new Date(), guaranteeNote: note,
      replacementPostingId: posting?.id } });
    await audit(tx, ctx, row.opportunityId, replacement ? 'admission.replacement_created' : 'admission.guarantee_closed');
  });
}

export async function savePerformanceTemplate(ctx: SessionContext, form: FormData) {
  requireAdmission(ctx);
  const name = text(form, 'name', 150);
  const questions = text(form, 'questions', 4400).split(/\r?\n/).map(value => value.trim()).filter(Boolean);
  const values = text(form, 'offsets', 150).split(',').map(value => value.trim());
  const offsets = values.map(Number);
  if (!questions.length || questions.length > 20 || questions.some(question => question.length > 240) ||
      offsets.length > 20 || offsets.some((days, i) => !/^\d+$/.test(values[i]) || days <= 0 || days > 3650) ||
      new Set(offsets).size !== offsets.length) throw new Error('Confira as perguntas e os prazos em dias.');
  await db.performanceTemplate.upsert({ where: { orgId_name: { orgId: ctx.orgId, name } },
    create: { orgId: ctx.orgId, name, questions, offsets }, update: { questions, offsets } });
}

export async function schedulePerformance(ctx: SessionContext, id: string, form: FormData) {
  requireAdmission(ctx);
  const templateId = text(form, 'templateId', 100);
  return db.$transaction(async tx => {
    const row = await lockAdmission(tx, ctx, id);
    const template = await tx.performanceTemplate.findFirst({ where: { id: templateId, orgId: ctx.orgId } });
    if (!row.startedOn || !template) throw new Error('Confirme a admissão efetiva e selecione um modelo.');
    const start = row.startedOn;
    const records = await tx.performanceReview.createMany({ skipDuplicates: true, data: template.offsets.map(days => ({
      admissionId: id, cycleDays: days, dueOn: daysFrom(start, days), templateName: template.name, questions: template.questions,
    })) });
    if (records.count) await audit(tx, ctx, row.opportunityId, 'performance.scheduled');
  });
}

export async function recordPerformance(ctx: SessionContext, id: string, form: FormData, source: 'manager' | 'self') {
  const user = requireAdmission(ctx);
  const reviewId = text(form, 'reviewId', 100);
  if (form.get('confirmed') !== 'on') throw new Error('Confirme a origem das respostas.');
  return db.$transaction(async tx => {
    const row = await lockAdmission(tx, ctx, id);
    const review = await tx.performanceReview.findFirst({ where: { id: reviewId, admissionId: id } });
    if (!review || (source === 'manager' ? review.managerAt : review.selfAt)) throw new Error('Devolutiva indisponível.');
    const answers = review.questions.map((_question, index) => text(form, 'answer-' + index, 1600));
    await tx.performanceReview.update({ where: { id: reviewId }, data: source === 'manager'
      ? { managerAnswers: answers, managerAt: new Date(), managerBy: user }
      : { selfAnswers: answers, selfAt: new Date(), selfBy: user } });
    await audit(tx, ctx, row.opportunityId, 'performance.' + source + '_recorded');
  });
}
