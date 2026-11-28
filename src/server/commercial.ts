import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, type SessionContext } from '@/lib/session';
import { commercialAmount, commercialBilling, commercialTotal, installmentsFor, type CommercialSnapshot, type CommercialTerms } from '@/lib/commercial';
import { taskDate, taskDay } from '@/lib/task-dates';
import { actorOf, emitEvent } from './events';

function requireCommercial(ctx: SessionContext) {
  if (!ctx.userId || !isAdmin(ctx)) throw new Error('Operação comercial restrita à administração.');
  return ctx.userId;
}

function field(form: FormData, key: string, max: number, required = true) {
  const input = form.get(key);
  if (input !== null && typeof input !== 'string') throw new Error('Campo inválido.');
  const value = (input ?? '').trim();
  if (value.length > max || (required && !value)) throw new Error('Confira os campos obrigatórios.');
  return value;
}

function whole(form: FormData, key: string, min: number, max: number) {
  const text = field(form, key, 10);
  const value = Number(text);
  if (!/^\d+$/.test(text) || !Number.isInteger(value) || value < min || value > max) throw new Error('Confira quantidade, prazo e parcelas.');
  return value;
}

const amount = (form: FormData, key: string, label: string) => commercialAmount(field(form, key, 25), label);
const iso = (date: Date) => date.toISOString().slice(0, 10);

async function commercialEvent(tx: Prisma.TransactionClient, ctx: SessionContext, verb: string, subjectId: string) {
  await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb, subjectType: 'commercial', subjectId });
}

export async function saveCommercialPlan(ctx: SessionContext, form: FormData) {
  requireCommercial(ctx);
  const id = field(form, 'id', 100, false);
  const billing = field(form, 'billing', 20);
  if (!Object.hasOwn(commercialBilling, billing)) throw new Error('Modalidade inválida.');
  const data = {
    name: field(form, 'name', 150), billing: billing as keyof typeof commercialBilling,
    fixedCents: amount(form, 'fixed', 'o valor fixo'), rateBps: amount(form, 'rate', 'o percentual'),
    minimumCents: amount(form, 'minimum', 'o valor mínimo'),
    deliveryDays: whole(form, 'deliveryDays', 0, 10000), guaranteeDays: whole(form, 'guaranteeDays', 0, 10000),
    conditions: field(form, 'conditions', 4000), active: form.get('active') === 'on',
  };
  if (data.rateBps > 10_000 || (billing === 'MONTHLY' && (!data.fixedCents || data.rateBps || data.minimumCents)) ||
      (billing === 'PER_VACANCY' && !data.fixedCents && !data.rateBps && !data.minimumCents)) {
    throw new Error('Confira as condições e a composição do preço.');
  }
  return db.$transaction(async tx => {
    if (id) {
      if (!(await tx.commercialPlan.updateMany({ where: { id, orgId: ctx.orgId }, data })).count) throw new Error('Condição indisponível.');
    } else {
      const plan = await tx.commercialPlan.create({ data: { orgId: ctx.orgId, ...data }, select: { id: true } });
      await commercialEvent(tx, ctx, 'commercial.plan_created', plan.id);
      return plan.id;
    }
    await commercialEvent(tx, ctx, 'commercial.plan_updated', id);
    return id;
  });
}

async function lockProposal(tx: Prisma.TransactionClient, ctx: SessionContext, id: string) {
  await tx.$queryRaw`SELECT id FROM "CommercialProposal" WHERE id = ${id} AND "orgId" = ${ctx.orgId} FOR UPDATE`;
  const row = await tx.commercialProposal.findFirst({ where: { id, orgId: ctx.orgId, client: { orgId: ctx.orgId } },
    include: { client: { select: { name: true, legalName: true, cnpj: true } } } });
  if (!row) throw new Error('Proposta indisponível.');
  return row;
}

export async function saveCommercialProposal(ctx: SessionContext, form: FormData) {
  requireCommercial(ctx);
  const id = field(form, 'id', 100, false);
  const position = field(form, 'position', 200);
  const validUntil = taskDate(field(form, 'validUntil', 10));
  if (iso(validUntil) < taskDay()) throw new Error('A validade precisa estar vigente.');
  const firstDueOn = field(form, 'firstDueOn', 10);
  taskDate(firstDueOn);
  return db.$transaction(async tx => {
    const previous = id ? await lockProposal(tx, ctx, id) : null;
    if (previous && previous.status !== 'DRAFT') throw new Error('Crie uma revisão antes de editar.');
    const clientId = previous?.clientId ?? field(form, 'clientId', 100);
    if (!await tx.clientCompany.findFirst({ where: { id: clientId, orgId: ctx.orgId, active: true }, select: { id: true } })) {
      throw new Error('Empresa indisponível.');
    }
    const planId = field(form, 'planId', 100, false);
    const previousTerms = previous?.terms as unknown as CommercialTerms | undefined;
    const plan = planId ? await tx.commercialPlan.findFirst({ where: { id: planId, orgId: ctx.orgId, active: true } }) : null;
    if (planId && !plan) throw new Error('Condição comercial indisponível.');
    const pricing = plan ? { planName: plan.name, billing: plan.billing, fixedCents: plan.fixedCents,
      rateBps: plan.rateBps, minimumCents: plan.minimumCents, deliveryDays: plan.deliveryDays, guaranteeDays: plan.guaranteeDays,
      conditions: plan.conditions } : previousTerms;
    if (!pricing) throw new Error('Selecione uma condição comercial.');
    const terms = { ...pricing, quantity: whole(form, 'quantity', 1, 10000),
      salaryCents: amount(form, 'salary', 'o salário'), installments: whole(form, 'installments', 1, 120),
      discountCents: amount(form, 'discount', 'o desconto'), firstDueOn };
    if (terms.rateBps && !terms.salaryCents) throw new Error('Informe o salário base para aplicar o percentual.');
    const data = { position, validUntil, terms: { ...terms, totalCents: commercialTotal(terms) } };
    const row = previous ? await tx.commercialProposal.update({ where: { id }, data }) :
      await tx.commercialProposal.create({ data: { ...data, orgId: ctx.orgId, clientId, number: field(form, 'number', 80) } });
    await commercialEvent(tx, ctx, previous ? 'commercial.proposal_edited' : 'commercial.proposal_created', row.id);
    return row.id;
  });
}

export async function changeCommercialProposal(ctx: SessionContext, form: FormData, action: 'issue' | 'revise' | 'accept' | 'cancel') {
  const userId = requireCommercial(ctx);
  const id = field(form, 'id', 100);
  return db.$transaction(async tx => {
    const row = await lockProposal(tx, ctx, id);
    const status = row.status;
    if (action === 'issue') {
      if (status !== 'DRAFT' || iso(row.validUntil) < taskDay()) throw new Error('Use um rascunho com validade vigente.');
      const snapshot = { ...(row.terms as unknown as CommercialTerms), clientName: row.client.legalName ?? row.client.name,
        cnpj: row.client.cnpj, position: row.position, proposalNumber: row.number, validUntil: iso(row.validUntil) };
      await tx.commercialProposalVersion.create({
        data: { proposalId: id, version: row.version + 1, snapshot, issuedById: userId },
      });
      await tx.commercialProposal.update({ where: { id }, data: { version: { increment: 1 }, status: 'ISSUED' } });
    } else if (action === 'revise') {
      if (status !== 'ISSUED') throw new Error('Selecione uma proposta emitida.');
      await tx.commercialProposal.update({ where: { id }, data: { status: 'DRAFT' } });
    } else if (action === 'cancel') {
      if (status !== 'DRAFT' && status !== 'ISSUED') throw new Error('Proposta indisponível para cancelamento.');
      await tx.commercialProposal.update({ where: { id }, data: { status: 'CANCELLED' } });
    } else {
      if (status !== 'ISSUED' || row.version !== whole(form, 'version', 1, 2_147_483_647) || iso(row.validUntil) < taskDay()) {
        throw new Error('Confira a versão vigente antes de registrar o aceite.');
      }
      const proposal = await tx.commercialProposalVersion.findUniqueOrThrow({ where: { proposalId_version: { proposalId: id, version: row.version } } });
      const snapshot = proposal.snapshot as unknown as CommercialSnapshot;
      const signedOn = taskDate(field(form, 'signedOn', 10));
      if (iso(signedOn) > taskDay() || iso(signedOn) > snapshot.validUntil || snapshot.firstDueOn < iso(signedOn)) {
        throw new Error('Confira a data de aceite, a vigência e o primeiro vencimento.');
      }
      await tx.commercialContract.create({ data: {
        orgId: ctx.orgId, clientId: row.clientId, proposalId: id, proposalVersion: row.version,
        number: field(form, 'contractNumber', 80), signedOn, approvalReference: field(form, 'approvalReference', 500),
        snapshot: proposal.snapshot as Prisma.InputJsonValue,
        receivables: { create: installmentsFor(snapshot.totalCents, taskDate(snapshot.firstDueOn), snapshot.installments) },
      } });
      await tx.commercialProposal.update({ where: { id }, data: { status: 'ACCEPTED' } });
    }
    await commercialEvent(tx, ctx, 'commercial.proposal_' + action, id);
    return id;
  });
}

export async function linkCommercialPosting(ctx: SessionContext, form: FormData) {
  requireCommercial(ctx);
  const id = field(form, 'id', 100);
  const postingId = field(form, 'postingId', 100);
  return db.$transaction(async tx => {
    const contract = await tx.commercialContract.findFirst({ where: { id, orgId: ctx.orgId, client: { orgId: ctx.orgId } } });
    if (!contract || !await tx.posting.findFirst({
      where: { id: postingId, orgId: ctx.orgId, clientCompanyId: contract.clientId }, select: { id: true },
    })) throw new Error('Escolha uma vaga da mesma empresa.');
    await tx.commercialContract.update({ where: { id }, data: { postingId } });
    await commercialEvent(tx, ctx, 'commercial.posting_linked', id);
  });
}

export async function recordCommercialFinance(ctx: SessionContext, form: FormData, action: 'payment' | 'invoice' | 'charge') {
  const userId = requireCommercial(ctx);
  const id = field(form, 'id', 100);
  return db.$transaction(async tx => {
    await tx.$queryRaw`
      SELECT r.id FROM "CommercialReceivable" r
      JOIN "CommercialContract" c ON c.id = r."contractId"
      WHERE r.id = ${id} AND c."orgId" = ${ctx.orgId} FOR UPDATE OF r
    `;
    const row = await tx.commercialReceivable.findFirst({
      where: { id, contract: { orgId: ctx.orgId, client: { orgId: ctx.orgId } } },
    });
    if (!row) throw new Error('Conta indisponível.');
    if (action === 'payment') {
      const value = amount(form, 'amount', 'o valor recebido');
      const paidOn = taskDate(field(form, 'date', 10));
      const reference = field(form, 'reference', 150);
      const duplicate = await tx.commercialPayment.findUnique({ where: { receivableId_reference: { receivableId: id, reference } } });
      if (duplicate) {
        if (duplicate.amountCents === value && +duplicate.paidOn === +paidOn) return;
        throw new Error('Essa referência já existe com outros dados.');
      }
      if (iso(paidOn) > taskDay() || value < 1 || value > row.amountCents - row.paidCents) throw new Error('Confira data e saldo em aberto.');
      await tx.commercialPayment.create({ data: { receivableId: id, amountCents: value, paidOn, reference, recordedBy: userId } });
      await tx.commercialReceivable.update({ where: { id }, data: { paidCents: { increment: value } } });
    } else if (action === 'invoice') {
      const value = amount(form, 'amount', 'o valor da nota');
      const issuedOn = taskDate(field(form, 'date', 10));
      if (iso(issuedOn) > taskDay() || value < 1) throw new Error('Confira valor e data da nota.');
      await tx.commercialInvoice.create({ data: {
        receivableId: id, amountCents: value, issuedOn, number: field(form, 'number', 100), recordedBy: userId,
      } });
    } else {
      if (row.paidCents >= row.amountCents) throw new Error('A parcela já está quitada.');
      const channel = field(form, 'channel', 40);
      if (!['WhatsApp', 'E-mail', 'Telefone', 'Outro'].includes(channel)) throw new Error('Canal inválido.');
      await tx.commercialCharge.create({ data: { receivableId: id, channel, notes: field(form, 'notes', 1000), recordedBy: userId } });
    }
    await commercialEvent(tx, ctx, 'commercial.' + action + '_recorded', id);
  });
}
