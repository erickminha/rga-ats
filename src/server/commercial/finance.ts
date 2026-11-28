import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, type SessionContext } from '@/lib/session';
import { taskDate } from '@/lib/task-dates';
import { addMonths, audit, CommercialError, date, decimal, orgContract, requireCommercial, requireValue, text, today, transaction } from './common';

export async function recordMovement(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const receivableId = text(form, 'receivableId', 'parcela');
  const requestId = text(form, 'requestId', 'identificador do lançamento', 100);
  const kind = form.get('kind');
  if (kind !== 'PAYMENT' && kind !== 'DISCOUNT' && kind !== 'CANCELLATION') throw new CommercialError('Selecione a movimentação.');
  const amount = decimal(form, 'amount', 'valor');
  const occurredAt = date(form, 'occurredAt', 'data da movimentação');
  const note = text(form, 'note', 'observação', 3000, kind === 'PAYMENT');
  if (amount.isZero() || occurredAt > today()) throw new CommercialError('Confira o valor e a data da movimentação.');
  return transaction(async tx => {
    const receivable = requireValue(await tx.commercialReceivable.findFirst({
      where: { id: receivableId, contract: orgContract(ctx.orgId) },
      include: { contract: { select: { acceptedAt: true } } },
    }));
    const previous = await tx.commercialMovement.findUnique({ where: { receivableId_requestId: { receivableId, requestId } } });
    if (previous) {
      if (previous.kind !== kind || !previous.amount.eq(amount) || +previous.occurredAt !== +occurredAt || previous.note !== note) {
        throw new CommercialError('Identificador já usado com outros dados.');
      }
      return previous;
    }
    if (occurredAt < receivable.contract.acceptedAt) throw new CommercialError('A movimentação deve ocorrer a partir do aceite do contrato.');
    if (amount.gt(receivable.balance)) throw new CommercialError('O valor excede o saldo em aberto.');
    if (kind === 'CANCELLATION' && !amount.eq(receivable.balance)) throw new CommercialError('O cancelamento deve corresponder ao saldo aberto.');
    const movement = await tx.commercialMovement.create({
      data: { receivableId, kind, amount, occurredAt, note, requestId, actorId: ctx.userId! },
    });
    await tx.commercialReceivable.update({ where: { id: receivableId }, data: { balance: { decrement: amount } } });
    await audit(tx, ctx, 'commercial_receivable.moved', receivableId, { movementId: movement.id, kind, amount: amount.toFixed(2) });
    return movement;
  });
}

export async function attributeReceivable(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const id = text(form, 'receivableId', 'parcela');
  const postingId = text(form, 'postingId', 'vaga', 50, true) || null;
  return transaction(async tx => {
    const item = requireValue(await tx.commercialReceivable.findFirst({ where: { id, contract: orgContract(ctx.orgId) } }));
    if (postingId) requireValue(await tx.commercialContractJob.findFirst({
      where: { contractId: item.contractId, postingId, posting: { orgId: ctx.orgId } },
    }), 'A vaga deve estar vinculada ao contrato.');
    await tx.commercialReceivable.update({ where: { id }, data: { postingId } });
    await audit(tx, ctx, 'commercial_receivable.attributed', id, { previousPostingId: item.postingId, postingId });
  });
}

export async function recordExpense(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const description = text(form, 'description', 'descrição', 1000);
  const companyId = text(form, 'companyId', 'empresa', 50, true) || null;
  const amount = decimal(form, 'amount', 'valor');
  const occurredAt = date(form, 'occurredAt', 'data da despesa');
  if (amount.isZero() || occurredAt > today()) throw new CommercialError('Confira o valor e a data da despesa.');
  return transaction(async tx => {
    if (companyId) requireValue(await tx.clientCompany.findFirst({ where: { id: companyId, orgId: ctx.orgId } }));
    const expense = await tx.commercialExpense.create({ data: { orgId: ctx.orgId, description, companyId, amount, occurredAt } });
    await audit(tx, ctx, 'commercial_expense.recorded', expense.id, { companyId, amount: amount.toFixed(2) });
    return expense;
  });
}

export async function saveTaxRate(ctx: SessionContext, form: FormData) {
  if (!isAdmin(ctx) || !ctx.userId) throw new CommercialError('Esta operação requer administração.');
  const startsAt = date(form, 'startsAt', 'início da estimativa');
  const rate = decimal(form, 'rate', 'alíquota estimada', '100');
  return transaction(async tx => {
    const key = { orgId: ctx.orgId, startsAt };
    await tx.commercialTaxRate.upsert({ where: { orgId_startsAt: key }, create: { ...key, rate }, update: { rate } });
    await audit(tx, ctx, 'commercial_tax_rate.saved', ctx.orgId, { startsAt: startsAt.toISOString().slice(0, 10), rate: rate.toFixed(2) });
  });
}

export type FinanceQuery = { period?: string; company?: string; status?: string; from?: string; to?: string; page?: string };

export function financialPeriod(value?: string) {
  const period = /^20\d{2}(?:-(?:0[1-9]|1[0-2]))?$/.test(value ?? '') ? value! : today().toISOString().slice(0, 7);
  const monthly = period.length === 7;
  const start = taskDate(period + (monthly ? '-01' : '-01-01'));
  const end = new Date(start);
  if (monthly) end.setUTCMonth(end.getUTCMonth() + 1);
  else end.setUTCFullYear(end.getUTCFullYear() + 1);
  return { period, start, end };
}

export function financeScope(orgId: string, company?: string) {
  return company
    ? { orgId, proposal: { deal: { orgId, companyId: company } } }
    : orgContract(orgId);
}

function sum(values: Iterable<Prisma.Decimal>) {
  let total = new Prisma.Decimal(0);
  for (const value of values) total = total.plus(value);
  return total;
}

export async function financialSummary(ctx: SessionContext, params: FinanceQuery) {
  await requireCommercial(ctx, 'finance');
  const { period, start, end } = financialPeriod(params.period);
  const companyId = params.company || undefined;
  const scope = financeScope(ctx.orgId, companyId);
  const range = { gte: start, lt: end };
  const [contracts, invoiced, received, outstanding, overdue, expenses, taxRates] = await Promise.all([
    db.commercialContract.findMany({ where: { ...scope, acceptedAt: range }, select: {
      total: true, planTerms: true, originalEndsAt: true, startsAt: true, cancelledAt: true,
    } }),
    db.commercialInvoice.aggregate({ where: { contract: scope, issuedAt: range, status: 'ISSUED' }, _sum: { amount: true } }),
    db.commercialMovement.findMany({
      where: { kind: 'PAYMENT', occurredAt: range, receivable: { contract: scope } },
      orderBy: { occurredAt: 'desc' },
      select: { amount: true, occurredAt: true, receivable: { select: { posting: { select: { id: true, title: true } },
        contract: { select: { planTerms: true, proposal: { select: { deal: { select: { company: { select: { id: true, name: true } } } } } } } },
      } } },
    }),
    db.commercialReceivable.aggregate({ where: { contract: scope, dueAt: range }, _sum: { balance: true } }),
    db.commercialReceivable.aggregate({ where: { contract: scope, AND: [{ dueAt: range }, { dueAt: { lt: today() } }] }, _sum: { balance: true } }),
    db.commercialExpense.aggregate({ where: { orgId: ctx.orgId, companyId, occurredAt: range }, _sum: { amount: true } }),
    db.commercialTaxRate.findMany({ where: { orgId: ctx.orgId, startsAt: { lt: end } }, orderBy: { startsAt: 'desc' } }),
  ]);
  const zero = new Prisma.Decimal(0);
  const contracted = sum(contracts.map(contract => {
    if (!contract.planTerms) return contract.total;
    let cycles = 1;
    while (addMonths(contract.startsAt, cycles) <= contract.originalEndsAt) cycles++;
    return contract.total.mul(cycles);
  }));
  const cash = sum(received.map(item => item.amount));
  const estimatedTax = !received.length && !taxRates.length || received.some(item => !taxRates.some(rate => rate.startsAt <= item.occurredAt))
    ? null
    : sum(received.map(item => item.amount.mul(taxRates.find(rate => rate.startsAt <= item.occurredAt)!.rate).div(100))).toDecimalPlaces(2);
  const expenseTotal = expenses._sum.amount ?? zero;
  const clients = new Map<string, { name: string; total: Prisma.Decimal }>();
  const jobs = new Map<string, { name: string; total: Prisma.Decimal }>();
  for (const payment of received) {
    const { posting, contract } = payment.receivable;
    const { company } = contract.proposal.deal;
    const jobId = posting?.id ?? '';
    clients.set(company.id, { name: company.name, total: (clients.get(company.id)?.total ?? zero).plus(payment.amount) });
    jobs.set(jobId, { name: posting?.title ?? 'Sem atribuição a uma vaga', total: (jobs.get(jobId)?.total ?? zero).plus(payment.amount) });
  }
  return {
    period, contracted, invoiced: invoiced._sum.amount ?? zero, cash, outstanding: outstanding._sum.balance ?? zero,
    overdue: overdue._sum.balance ?? zero, expenseTotal, estimatedTax,
    netCash: estimatedTax == null ? null : cash.minus(expenseTotal).minus(estimatedTax),
    recurring: sum(received.filter(item => item.receivable.contract.planTerms != null).map(item => item.amount)),
    average: contracts.length ? contracted.div(contracts.length).toDecimalPlaces(2) : zero,
    clients: [...clients.values()].sort((a, b) => b.total.comparedTo(a.total)),
    jobs: [...jobs.values()].sort((a, b) => b.total.comparedTo(a.total)),
  };
}

export const summaryMetrics = {
  contracted: 'Valor contratado (aceites do período)',
  invoiced: 'Faturamento (notas emitidas)',
  cash: 'Recebido em caixa',
  outstanding: 'Saldo a receber (por vencimento)',
  overdue: 'Saldo vencido (por vencimento)',
  recurring: 'Receita recorrente recebida',
  average: 'Ticket médio contratado',
  expenseTotal: 'Despesas operacionais pagas',
  estimatedTax: 'Impostos estimados sobre recebimentos',
  netCash: 'Receita líquida estimada em caixa',
} as const;
