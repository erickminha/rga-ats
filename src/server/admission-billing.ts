import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { canViewClientCompanies } from '@/server/client-companies';
import { admissionScope } from '@/server/admissions';
import { lockIdentifiableContact } from '@/server/contact-lock';
import { actorOf, emitEvent } from '@/server/events';
import { taskDay } from '@/lib/task-dates';
import { operationalDate } from '@/server/operational-pipeline';

export const billingLabels = {
  DRAFT: 'A liberar', READY_TO_INVOICE: 'Pronto para NF', INVOICED: 'NF emitida · A receber',
  PAID: 'Recebido', EXEMPT: 'Reposição isenta', CANCELLED: 'Cancelado',
} as const;
export type BillingStatus = keyof typeof billingLabels;
export class BillingError extends Error {}
export const billingMoney = (cents: number | null) => cents === null ? 'A definir' : (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function parseBillingCents(value: unknown) {
  if (typeof value !== 'string' || !/^\d{1,8}(?:[.,]\d{1,2})?$/.test(value.trim())) throw new BillingError('Informe um valor em reais com até duas casas decimais.');
  const [whole, fraction = ''] = value.trim().replace(',', '.').split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 2147483647) throw new BillingError('Informe um valor positivo dentro do limite.');
  return cents;
}

async function assertBilling(ctx: SessionContext) {
  requireRecruitingAccess(ctx);
  if (!(await canViewClientCompanies(ctx))) throw new BillingError('Sem acesso ao faturamento.');
}

const rowSelect = {
  id: true, postingId: true, clientId: true, opportunityId: true, admittedAt: true, receivableStatus: true,
  receivableCents: true, billedAt: true, invoiceNumber: true, invoicedAt: true, paidAt: true, billingNotes: true,
  opportunity: { select: { contact: { select: { name: true } }, posting: { select: { title: true } } } },
} satisfies Prisma.AdmissionSelect;

const companySelect = {
  id: true, name: true, legalName: true, cnpj: true, address: true, postalCode: true, city: true, state: true, email: true,
  commercialContacts: { select: { role: true, email: true }, orderBy: { id: 'asc' as const } },
} satisfies Prisma.ClientCompanySelect;

export const billingScope = (orgId: string): Prisma.AdmissionWhereInput => ({
  orgId,
  opportunity: {
    orgId, confidential: false, contact: { orgId, isAnonymized: false, retentionHold: false },
    OR: [{ postingId: null }, { posting: { orgId } }],
  },
  OR: [{ cancelledAt: null, opportunity: { status: 'HIRED' } }, { receivableStatus: 'CANCELLED', cancelledAt: { not: null } }],
});
const activeScope = (orgId: string): Prisma.AdmissionWhereInput => ({ AND: [billingScope(orgId), admissionScope(orgId)] });

export type BillingRow = {
  id: string; opportunityId: string; postingId: string | null; candidate: string; posting: string;
  client: string; legalName: string | null; cnpj: string | null; address: string; email: string | null; emailIsFinancial: boolean;
  status: string; amount: number | null; admittedAt: string; billedAt: string | null;
  invoiceNumber: string | null; invoicedAt: string | null; paidAt: string | null; notes: string | null;
};

async function enrich(orgId: string, rows: Prisma.AdmissionGetPayload<{ select: typeof rowSelect }>[]): Promise<BillingRow[]> {
  const ids = [...new Set(rows.flatMap(r => r.clientId ? [r.clientId] : []))];
  const companies = ids.length ? await db.clientCompany.findMany({ where: { orgId, id: { in: ids } }, select: companySelect }) : [];
  const byId = new Map(companies.map(c => [c.id, c]));
  return rows.map(row => {
    const c = row.clientId ? byId.get(row.clientId) : undefined;
    const finance = c?.commercialContacts.find(contact => /financeir|faturamento|contas a pagar/i.test(contact.role ?? '') && contact.email)?.email ?? null;
    return {
      id: row.id, opportunityId: row.opportunityId, postingId: row.postingId, candidate: row.opportunity.contact.name,
      posting: row.opportunity.posting?.title ?? 'Vaga não informada', client: c?.name ?? 'Cliente não cadastrado',
      legalName: c?.legalName ?? null, cnpj: c?.cnpj ?? null,
      address: [c?.address, c?.city, c?.state, c?.postalCode].filter(Boolean).join(' · '),
      email: finance ?? c?.email ?? null, emailIsFinancial: !!finance,
      status: row.receivableStatus, amount: row.receivableCents, admittedAt: row.admittedAt.toISOString().slice(0, 10),
      billedAt: row.billedAt ? taskDay(row.billedAt) : null, invoiceNumber: row.invoiceNumber,
      invoicedAt: row.invoicedAt ? taskDay(row.invoicedAt) : null, paidAt: row.paidAt ? taskDay(row.paidAt) : null, notes: row.billingNotes,
    };
  });
}

export async function billingRows(ctx: SessionContext, filter: { ids?: string[]; opportunityId?: string; postingId?: string }) {
  await assertBilling(ctx);
  const where: Prisma.AdmissionWhereInput = { AND: [activeScope(ctx.orgId), {
    ...(filter.ids ? { id: { in: filter.ids } } : {}),
    ...(filter.opportunityId ? { opportunityId: filter.opportunityId } : {}),
    ...(filter.postingId ? { postingId: filter.postingId, opportunity: { postingId: filter.postingId, posting: { orgId: ctx.orgId } } } : {}),
  }] };
  return enrich(ctx.orgId, await db.admission.findMany({ where, select: rowSelect, orderBy: [{ admittedAt: 'desc' }, { id: 'asc' }], take: 50 }));
}

const states = Object.keys(billingLabels) as BillingStatus[];
export async function loadBilling(ctx: SessionContext, input: { status?: string; periodo?: string; pagina?: string }) {
  await assertBilling(ctx);
  const current = taskDay().slice(0, 7);
  const period = typeof input.periodo === 'string' && /^(?:19\d{2}|20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/.test(input.periodo) ? input.periodo : 'todos';
  const status = typeof input.status === 'string' && states.includes(input.status as BillingStatus) ? input.status as BillingStatus : '';
  const month = period === 'todos' ? current : period;
  const from = operationalDate(month + '-01')!;
  const next = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString().slice(0, 10);
  const to = operationalDate(next)!;
  const range = { gte: from, lt: to };
  // admittedAt is a calendar date stored at midnight UTC; billing events use São Paulo boundaries.
  const admittedRange = { gte: new Date(month + '-01T00:00:00Z'), lt: new Date(next + 'T00:00:00Z') };
  const dateScope = (s: BillingStatus): Prisma.AdmissionWhereInput => ({
    receivableStatus: s, ...(s === 'DRAFT' || s === 'EXEMPT' ? { admittedAt: admittedRange } :
      s === 'READY_TO_INVOICE' ? { billedAt: range } : s === 'INVOICED' ? { invoicedAt: range } :
      s === 'PAID' ? { paidAt: range } : { cancelledAt: range }),
  });
  const scope = billingScope(ctx.orgId);
  const where: Prisma.AdmissionWhereInput = { AND: [scope, ...(status ? [{ receivableStatus: status }] : []),
    ...(period === 'todos' ? [] : [{ OR: (status ? [status] : states).map(dateScope) }])] };
  const page = Math.min(10000, Math.max(1, Number.parseInt(input.pagina ?? '', 10) || 1));
  const cards = ['DRAFT', 'READY_TO_INVOICE', 'INVOICED', 'PAID'] as const;
  const [rows, summaries] = await Promise.all([
    db.admission.findMany({ where, select: rowSelect, orderBy: [{ admittedAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * 50, take: 51 }),
    Promise.all(cards.map(async s => {
      const aggregate = await db.admission.aggregate({
        where: { AND: [scope, period === 'todos' && s !== 'PAID' ? { receivableStatus: s } : dateScope(s)] },
        _sum: { receivableCents: true }, _count: { _all: true, receivableCents: true },
      });
      return { status: s, cents: aggregate._sum.receivableCents ?? 0, count: aggregate._count._all, undefinedCount: aggregate._count._all - aggregate._count.receivableCents };
    })),
  ]);
  return { rows: await enrich(ctx.orgId, rows.slice(0, 50)), summaries, period, month, status, page, more: rows.length > 50 };
}

function eventDate(value: string, minimum: Date | null) {
  const day = value || taskDay();
  const date = operationalDate(day);
  if (!date || day > taskDay() || (minimum && day < taskDay(minimum))) throw new BillingError('Data inválida para esta etapa.');
  return date;
}

export async function changeAdmissionBilling(ctx: SessionContext, id: string, input: {
  operation: string; amount?: string; invoiceNumber?: string; date?: string; notes?: string;
  expectedStatus?: string; expectedAmount?: string;
}) {
  await assertBilling(ctx);
  const { orgId } = ctx;
  return db.$transaction(async tx => {
    const scope = { AND: [activeScope(orgId), { id }] };
    const first = await tx.admission.findFirst({ where: scope, select: { opportunity: { select: { contactId: true } } } });
    if (!first || !(await lockIdentifiableContact(tx, orgId, first.opportunity.contactId))) throw new BillingError('Admissão indisponível.');
    const row = await tx.admission.findFirst({ where: scope, select: { id: true, opportunityId: true, postingId: true, clientId: true,
      receivableStatus: true, receivableCents: true, billedAt: true, invoicedAt: true, invoiceNumber: true } });
    if (!row) throw new BillingError('Admissão indisponível.');
    if ((input.expectedStatus !== undefined && input.expectedStatus !== row.receivableStatus) ||
        (input.expectedAmount !== undefined && input.expectedAmount !== String(row.receivableCents ?? ''))) {
      throw new BillingError('O status ou valor mudou. Atualize a página e confira antes de continuar.');
    }
    const data: Prisma.AdmissionUpdateManyMutationInput = {};
    if (input.operation === 'save' || input.operation === 'release') {
      if (row.receivableStatus !== 'DRAFT' && row.receivableStatus !== 'READY_TO_INVOICE') throw new BillingError('Valor não pode mais ser alterado.');
      if (input.operation === 'release' && row.receivableStatus !== 'DRAFT') throw new BillingError('Faturamento já liberado.');
      data.receivableCents = parseBillingCents(input.amount);
      if (input.notes !== undefined) {
        if (input.notes.length > 2000) throw new BillingError('Observações: máximo de 2000 caracteres.');
        data.billingNotes = input.notes.trim() || null;
      }
      if (input.operation === 'release') {
        if (!row.clientId || !(await tx.clientCompany.count({ where: { id: row.clientId, orgId } }))) throw new BillingError('Cliente não identificado. Revise o contrato.');
        data.receivableStatus = 'READY_TO_INVOICE';
        data.billedAt = new Date();
      }
    } else if (input.operation === 'invoice') {
      if (row.receivableStatus !== 'READY_TO_INVOICE' || !row.billedAt || !row.receivableCents || row.receivableCents <= 0) throw new BillingError('Libere o faturamento com valor válido primeiro.');
      const nf = input.invoiceNumber?.trim();
      if (!nf || nf.length > 100 || /[\r\n\t]/.test(nf)) throw new BillingError('Informe o número da NF.');
      if (!row.clientId || !(await tx.clientCompany.count({ where: { id: row.clientId, orgId } }))) throw new BillingError('Cliente não identificado.');
      data.invoiceNumber = nf;
      data.invoicedAt = eventDate(input.date ?? '', row.billedAt);
      data.receivableStatus = 'INVOICED';
    } else if (input.operation === 'pay') {
      if (row.receivableStatus !== 'INVOICED' || !row.invoicedAt || !row.invoiceNumber) throw new BillingError('Registre a NF primeiro.');
      data.paidAt = eventDate(input.date ?? '', row.invoicedAt);
      data.receivableStatus = 'PAID';
    } else throw new BillingError('Ação inválida.');
    const changed = await tx.admission.updateMany({
      where: { AND: [scope, { receivableStatus: row.receivableStatus, receivableCents: row.receivableCents }] }, data,
    });
    if (changed.count !== 1) throw new BillingError('Registro alterado por outra operação. Atualize e tente novamente.');
    await emitEvent(tx, { orgId, ...actorOf(ctx), verb: 'admission.billing_' + input.operation, subjectType: 'opportunity',
      subjectId: row.opportunityId, payload: { admissionId: id, from: row.receivableStatus, to: typeof data.receivableStatus === 'string' ? data.receivableStatus : row.receivableStatus,
        previousCents: row.receivableCents, amountCents: typeof data.receivableCents === 'number' ? data.receivableCents : row.receivableCents } });
    return { opportunityId: row.opportunityId, postingId: row.postingId };
  });
}
