import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import { PageHeader } from '@/components/page-header';
import { btnSecondary } from '@/components/form-controls';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/session';
import { firstParams, type SearchParams } from '@/lib/utils';
import { taskDate } from '@/lib/task-dates';
import { commercialAccess, dateKey, documentNumber, today } from '@/server/commercial/common';
import { localDate, money } from '@/server/commercial/documents';
import { financialSummary, financeScope, summaryMetrics, type FinanceQuery } from '@/server/commercial/finance';
import { fileStorageAvailable } from '@/server/storage';
import { ActionForm } from '../action-form';
import { Check, Choice, DateField, Expand, FieldInput, Notes, Numeric, Pager, section } from '../ui';
import { ReceivableCard, receivableRelations } from './receivables';

export const metadata = { title: 'Financeiro' };
type Params = FinanceQuery & { tab?: string };
const size = 20;
const tabs = { contas: 'Contas a receber', contratos: 'Contratos', notas: 'Notas fiscais', indicadores: 'Indicadores e despesas' } as const;

function optionalDate(value?: string) {
  try { return value ? taskDate(value) : undefined; }
  catch { return undefined; }
}
function safePage(requested: string | undefined, total: number) {
  const page = /^\d{1,6}$/.test(requested ?? '') ? Math.max(1, Number(requested)) : 1;
  return Math.min(page, Math.max(1, Math.ceil(total / size)));
}

export default async function FinancePage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await requireSession();
  const access = await commercialAccess(ctx);
  if (!access.finance) notFound();
  const params = await firstParams(searchParams);
  const tab = params.tab && Object.hasOwn(tabs, params.tab) ? params.tab as keyof typeof tabs : 'contas';
  const day = today();
  const companyId = params.company || undefined;
  const companies = await db.clientCompany.findMany({
    where: { orgId: ctx.orgId }, orderBy: { name: 'asc' }, select: { id: true, name: true },
  });
  const scope = financeScope(ctx.orgId, companyId);
  const filterPath = (selection: Params) => '/comercial/financeiro?' + new URLSearchParams(
    Object.fromEntries(Object.entries(selection).filter((entry): entry is [string, string] => typeof entry[1] === 'string')),
  );
  let body;
  if (tab === 'contas') {
    const from = optionalDate(params.from);
    const to = optionalDate(params.to);
    const status = params.status ?? 'open';
    const statuses = { open: 'Em aberto', overdue: 'Vencidas', closed: 'Liquidadas', all: 'Todas' };
    const where: Prisma.CommercialReceivableWhereInput = {
      contract: scope,
      dueAt: from || to ? { gte: from, lte: to } : undefined,
      ...(status === 'closed' ? { balance: 0 } : status === 'all' ? {} : { balance: { gt: 0 } }),
      ...(status === 'overdue' ? { AND: [{ dueAt: { lt: day } }] } : {}),
    };
    const total = await db.commercialReceivable.count({ where });
    const page = safePage(params.page, total);
    const items = await db.commercialReceivable.findMany({
      where, include: receivableRelations, orderBy: [{ dueAt: 'asc' }, { id: 'asc' }], skip: (page - 1) * size, take: size,
    });
    body = <section className={section}>
      <h2 className="text-lg font-semibold">Recebimentos e cobranças</h2>
      <form className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <input type="hidden" name="tab" value={tab} />
        <Choice name="company" label="Empresa" options={companies} empty="Todas" value={companyId} />
        <Choice name="status" label="Situação da cobrança" value={status} options={Object.entries(statuses).map(([id, name]) => ({ id, name }))} />
        <DateField name="from" label="Vencimento inicial" value={from ? dateKey(from) : undefined} optional />
        <DateField name="to" label="Vencimento final" value={to ? dateKey(to) : undefined} optional />
        <button className={btnSecondary}>Filtrar</button>
      </form>
      {from && to && from > to ? <p role="alert" className="text-sm text-critical">O vencimento inicial precisa ser anterior ou igual ao final.</p> : null}
      {items.length ? items.map(item => <ReceivableCard key={item.id} item={item} commercial={access.commercial} />)
        : <p className="text-sm text-ink-2">Nenhuma conta para os filtros selecionados. Os lançamentos são gerados a partir dos contratos aceitos.</p>}
      <Pager page={page} total={total} size={size} href={next => filterPath({ ...params, tab, page: String(next) })} />
    </section>;
  } else if (tab === 'contratos') {
    const total = await db.commercialContract.count({ where: scope });
    const page = safePage(params.page, total);
    const contracts = await db.commercialContract.findMany({
      where: scope, include: { proposal: { include: { deal: { include: { company: true } } } } },
      orderBy: [{ acceptedAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * size, take: size,
    });
    body = <section className={section}>
      <h2 className="text-lg font-semibold">Contratos no financeiro</h2>
      <CompanyFilter {...{ tab, companies, companyId }} />
      {contracts.map(contract => <article key={contract.id} className="grid gap-3 rounded-lg border border-line p-3">
        <div>
          <h3 className="font-semibold">{documentNumber('CONT', contract.number)} · {contract.proposal.deal.company.name}</h3>
          <p className="text-sm text-ink-2">{money(contract.total)}{contract.planTerms ? '/ciclo' : ''} · {localDate(contract.startsAt)} a {localDate(contract.endsAt)}
            {contract.cancelledAt ? ' · Cancelado em ' + localDate(contract.cancelledAt) : ''}</p>
          {access.commercial ? <Link className="text-sm underline" href={'/comercial/' + contract.proposal.dealId}>Abrir oportunidade comercial</Link> : null}
        </div>
        {!contract.cancelledAt ? <>
          <ActionForm command="reconcileContract" label={contract.planTerms ? 'Gerar mensalidades disponíveis' : 'Conferir geração das parcelas'}
            fields={{ contractId: contract.id }} compact />
          <Expand title="Registrar cancelamento do contrato">
            <p className="text-sm text-ink-2">O cancelamento encerra saldos com vencimento futuro e gera a multa estipulada. Saldos vencidos ou com vencimento hoje permanecem em aberto.</p>
            <ActionForm command="cancelContract" label="Confirmar cancelamento do contrato" fields={{ contractId: contract.id }}>
              <Notes name="note" label="Motivo e condições de cancelamento" />
              <DateField name="dueAt" label="Vencimento da multa" value={dateKey(day)} />
              <Check name="afterInterviews" label="Já houve entrevistas. Aplicar percentual contratual desta etapa." />
            </ActionForm>
          </Expand>
        </> : null}
      </article>)}
      {!contracts.length ? <p className="text-sm text-ink-2">Nenhum contrato para a seleção.</p> : null}
      <Pager page={page} total={total} size={size} href={next => filterPath({ ...params, tab, page: String(next) })} />
    </section>;
  } else if (tab === 'notas') {
    const invoiceScope = { contract: scope };
    const [total, contracts] = await Promise.all([
      db.commercialInvoice.count({ where: invoiceScope }),
      db.commercialContract.findMany({
        where: scope, orderBy: { number: 'desc' },
        select: { id: true, number: true, proposal: { select: { deal: { select: { company: { select: { name: true } } } } } } },
      }),
    ]);
    const page = safePage(params.page, total);
    const invoices = await db.commercialInvoice.findMany({
      where: invoiceScope, include: { contract: { include: { proposal: { include: { deal: { include: { company: true } } } } } } },
      orderBy: [{ issuedAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * size, take: size,
    });
    body = <section className={section}>
      <h2 className="text-lg font-semibold">Registro de notas fiscais</h2>
      <CompanyFilter {...{ tab, companies, companyId }} />
      {fileStorageAvailable() && contracts.length ? <Expand title="Registrar nota emitida">
        <ActionForm command="recordInvoice" label="Salvar nota fiscal">
          <Choice name="contractId" label="Contrato da nota" empty="Selecione o contrato" required options={
            contracts.map(contract => ({ id: contract.id, name: documentNumber('CONT', contract.number) + ' · ' + contract.proposal.deal.company.name }))
          } />
          <FieldInput label="Número da nota fiscal" name="number" maxLength={100} required />
          <DateField label="Data de emissão da nota" name="issuedAt" value={dateKey(day)} />
          <Numeric label="Valor da nota (R$)" name="amount" />
          <FieldInput label="Arquivo PDF da nota fiscal" name="document" type="file" accept="application/pdf,.pdf" required />
        </ActionForm>
      </Expand> : <p className="text-sm text-ink-2">{!fileStorageAvailable()
        ? 'Armazenamento privado indisponível. Peça ao administrador para conferir o R2 e o ClamAV.'
        : 'Cadastre um contrato antes de registrar uma nota fiscal.'}</p>}
      {invoices.map(invoice => <article key={invoice.id} className="grid gap-2 rounded-lg border border-line p-3">
        <h3 className="font-semibold">Nota {invoice.number} · {invoice.contract.proposal.deal.company.name}</h3>
        <p className="text-sm text-ink-2">{documentNumber('CONT', invoice.contract.number)} · {localDate(invoice.issuedAt)} · {money(invoice.amount)}
          {' · '}{invoice.status === 'ISSUED' ? 'Emitida' : 'Cancelada'}</p>
        <a className={btnSecondary + ' justify-self-start'} href={'/api/comercial/nota/' + invoice.id}>Baixar PDF da nota</a>
        {invoice.status === 'ISSUED' ? <Expand title="Registrar cancelamento fiscal">
          <ActionForm command="cancelInvoice" label="Confirmar cancelamento da nota" fields={{ invoiceId: invoice.id }}>
            <Notes label="Motivo do cancelamento fiscal" name="note" />
          </ActionForm>
        </Expand> : null}
      </article>)}
      {!invoices.length ? <p className="text-sm text-ink-2">Nenhuma nota registrada para a seleção.</p> : null}
      <Pager page={page} total={total} size={size} href={next => filterPath({ ...params, tab, page: String(next) })} />
    </section>;
  } else {
    const [summary, expenses] = await Promise.all([
      financialSummary(ctx, params),
      db.commercialExpense.findMany({
        where: { orgId: ctx.orgId, companyId }, orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 20,
      }),
    ]);
    body = <>
      <section className={section}>
        <h2 className="text-lg font-semibold">Indicadores do período</h2>
        <form className="grid items-end gap-3 sm:grid-cols-3">
          <input type="hidden" name="tab" value={tab} />
          <FieldInput label="Período (AAAA-MM ou AAAA)" name="period" defaultValue={summary.period}
            pattern="20[0-9]{2}(-(0[1-9]|1[0-2]))?" required />
          <Choice label="Empresa" name="company" options={companies} value={companyId} empty="Todas" />
          <button className={btnSecondary}>Filtrar indicadores</button>
        </form>
        <a className={btnSecondary + ' justify-self-start'} href={'/api/comercial/export?' + new URLSearchParams({
          period: summary.period, company: companyId ?? '',
        })}>Exportar indicadores em CSV</a>
        <dl className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {Object.entries(summaryMetrics).map(([key, label]) => {
            const value = summary[key as keyof typeof summaryMetrics];
            return <div key={key} className="min-w-0 rounded-lg border border-line p-3">
              <dt className="text-sm text-ink-2">{label}</dt><dd className="break-words text-lg font-semibold">{value == null ? 'Sem alíquota aplicável' : money(value)}</dd>
            </div>;
          })}
        </dl>
        <p className="text-sm text-ink-2">Os saldos mostram o valor atual das contas com vencimento no período. A receita estimada deduz despesas e impostos estimados dos valores efetivamente recebidos.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {([{ title: 'Receita em caixa por cliente', rows: summary.clients }, { title: 'Receita em caixa por vaga', rows: summary.jobs }]).map(group =>
            <Expand key={group.title} title={group.title}>
              {group.rows.length ? <ul className="grid gap-2 text-sm">{group.rows.map((row, i) => <li key={i}>{row.name} · {money(row.total)}</li>)}</ul>
                : <p className="text-sm text-ink-2">Sem recebimentos no período.</p>}
            </Expand>)}
        </div>
      </section>
      <section className={section}>
        <h2 className="text-lg font-semibold">Despesas operacionais</h2>
        <Expand title="Registrar despesa paga">
          <ActionForm command="recordExpense" label="Salvar despesa">
            <FieldInput name="description" label="Descrição da despesa" required />
            <Choice label="Empresa da despesa" name="companyId" options={companies} empty="Despesa geral" value={companyId} />
            <Numeric name="amount" label="Valor da despesa (R$)" />
            <DateField name="occurredAt" label="Data do pagamento da despesa" value={dateKey(day)} />
          </ActionForm>
        </Expand>
        <h3 className="font-medium">Últimas despesas registradas</h3>
        {expenses.length ? <ul className="grid gap-2 text-sm">{expenses.map(item => <li key={item.id}>
          {localDate(item.occurredAt)} · {item.description} · {money(item.amount)}
        </li>)}</ul> : <p className="text-sm text-ink-2">Nenhuma despesa registrada.</p>}
      </section>
    </>;
  }
  return <>
    <PageHeader title="Financeiro" subtitle="Lançamentos de contratos, cobranças, notas fiscais e acompanhamento de caixa." />
    <div className="grid min-w-0 gap-4 px-4 pb-8 sm:px-6">
      <nav aria-label="Seções financeiras" className="flex flex-wrap gap-2">
        {Object.entries(tabs).map(([id, label]) => <Link key={id} className={btnSecondary} aria-current={tab === id ? 'page' : undefined}
          href={filterPath({ tab: id, company: companyId })}>{label}</Link>)}
      </nav>
      {body}
    </div>
  </>;
}

function CompanyFilter({ tab, companies, companyId }: {
  tab: keyof typeof tabs; companies: { id: string; name: string }[]; companyId?: string;
}) {
  return <form className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
    <input type="hidden" name="tab" value={tab} />
    <Choice name="company" label="Empresa" options={companies} value={companyId} empty="Todas" />
    <button className={btnSecondary}>Filtrar por empresa</button>
  </form>;
}
