import type { CommercialPlan } from '@prisma/client';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { isAdmin, requireSession } from '@/lib/session';
import { commercialBilling, displayBrl, moneyInput, type CommercialSnapshot, type CommercialTerms } from '@/lib/commercial';
import { taskDay } from '@/lib/task-dates';
import { PageHeader } from '@/components/page-header';
import { btnPrimary, btnTonal, inputClass, surface } from '@/components/form-controls';
import { commercialAction } from './actions';

export const metadata = { title: 'Comercial e financeiro' };
const utcDate = (value: Date) => value.toISOString().slice(0, 10);
const dateLabel = (value: string) => value.split('-').reverse().join('/');
const card = surface + ' grid gap-3 p-4';
const fields = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3';
const label = 'grid gap-1 text-sm';
const proposalStatus = { DRAFT: 'Rascunho', ISSUED: 'Emitida', ACCEPTED: 'Aceita', CANCELLED: 'Cancelada' } as const;

function Action({ name, id }: { name: string; id?: string }) {
  return <><input type="hidden" name="action" value={name} />{id && <input type="hidden" name="id" value={id} />}</>;
}

function PlanForm({ plan }: { plan?: CommercialPlan }) {
  return <form action={commercialAction} className="grid gap-3">
    <Action name="plan" id={plan?.id} />
    <div className={fields}>
      <label className={label}>Nome<input name="name" required maxLength={150} defaultValue={plan?.name} className={inputClass} /></label>
      <label className={label}>Cobrança<select name="billing" defaultValue={plan?.billing ?? 'PER_VACANCY'} className={inputClass}>
        {Object.entries(commercialBilling).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
      </select></label>
      <label className={label}>Valor fixo (R$)<input name="fixed" inputMode="decimal" required defaultValue={moneyInput(plan?.fixedCents ?? 0)} className={inputClass} /></label>
      <label className={label}>Percentual sobre o salário<input name="rate" inputMode="decimal" required defaultValue={moneyInput(plan?.rateBps ?? 0)} className={inputClass} /></label>
      <label className={label}>Honorário mínimo por posição (R$)<input name="minimum" inputMode="decimal" required defaultValue={moneyInput(plan?.minimumCents ?? 0)} className={inputClass} /></label>
      <label className={label}>Prazo de entrega (dias)<input name="deliveryDays" type="number" min={0} required defaultValue={plan?.deliveryDays} className={inputClass} /></label>
      <label className={label}>Garantia (dias)<input name="guaranteeDays" type="number" min={0} required defaultValue={plan?.guaranteeDays} className={inputClass} /></label>
    </div>
    <label className={label}>Condições comerciais e de garantia<textarea name="conditions" required rows={3} maxLength={4000} defaultValue={plan?.conditions} className={inputClass} /></label>
    <p className="text-sm">No plano mensal, informe o valor fixo por mês e preencha percentual e mínimo com zero.</p>
    <label className="text-sm"><input name="active" type="checkbox" defaultChecked={plan?.active ?? true} /> Disponível para novas propostas</label>
    <button className={btnTonal + ' justify-self-start'}>{plan ? 'Salvar condição' : 'Cadastrar condição'}</button>
  </form>;
}

type ProposalEdit = { id: string; position: string; validUntil: Date; terms: unknown };
function ProposalForm({ plans, clients, proposal }: { plans: CommercialPlan[]; clients: { id: string; name: string }[]; proposal?: ProposalEdit }) {
  const terms = proposal?.terms as CommercialTerms | undefined;
  return <form action={commercialAction} className="grid gap-3">
    <Action name="proposal" id={proposal?.id} />
    <div className={fields}>
      {!proposal && <>
        <label className={label}>Número da proposta<input name="number" required maxLength={80} className={inputClass} /></label>
        <label className={label}>Empresa<select name="clientId" required className={inputClass}>
          <option value="">Selecione</option>{clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
        </select></label>
      </>}
      <label className={label}>Condição comercial<select name="planId" required={!proposal} className={inputClass}>
        <option value="">{terms ? 'Manter condição ' + terms.planName : 'Selecione'}</option>
        {plans.filter(plan => plan.active).map(plan => <option value={plan.id} key={plan.id}>{plan.name} · {commercialBilling[plan.billing]}</option>)}
      </select></label>
      <label className={label}>Cargo ou serviço<input name="position" required maxLength={200} defaultValue={proposal?.position} className={inputClass} /></label>
      <label className={label}>Quantidade de posições<input name="quantity" type="number" min={1} required defaultValue={terms?.quantity ?? 1} className={inputClass} /></label>
      <label className={label}>Salário base por posição (R$)<input name="salary" inputMode="decimal" required defaultValue={moneyInput(terms?.salaryCents ?? 0)} className={inputClass} /></label>
      <label className={label}>Desconto total (R$)<input name="discount" inputMode="decimal" required defaultValue={moneyInput(terms?.discountCents ?? 0)} className={inputClass} /></label>
      <label className={label}>Parcelas ou meses do plano<input name="installments" type="number" min={1} max={120} required defaultValue={terms?.installments ?? 1} className={inputClass} /></label>
      <label className={label}>Validade da proposta<input name="validUntil" type="date" min={taskDay()} required defaultValue={proposal && utcDate(proposal.validUntil)} className={inputClass} /></label>
      <label className={label}>Primeiro vencimento<input name="firstDueOn" type="date" required defaultValue={terms?.firstDueOn} className={inputClass} /></label>
    </div>
    <button className={btnPrimary + ' justify-self-start'}>Salvar rascunho</button>
  </form>;
}

function Terms({ terms }: { terms: CommercialTerms }) {
  return <div className="grid gap-1 text-sm">
    <p>{terms.planName} · {commercialBilling[terms.billing]} · {terms.quantity} posição(ões)</p>
    <p>{terms.installments} parcela(s) · Primeiro vencimento em {dateLabel(terms.firstDueOn)}</p>
    <p>Entrega em {terms.deliveryDays} dia(s) · Garantia de {terms.guaranteeDays} dia(s)</p>
    <p className="whitespace-pre-wrap break-words">{terms.conditions}</p>
  </div>;
}

export default async function CommercialPage({ searchParams }: { searchParams: Promise<{ aviso?: string; empresa?: string }> }) {
  const ctx = await requireSession();
  if (!ctx.userId || !isAdmin(ctx)) notFound();
  const { orgId } = ctx;
  const { aviso, empresa } = await searchParams;
  const clientId = typeof empresa === 'string' ? empresa.slice(0, 100) : '';
  const scope = { orgId, client: { orgId }, ...(clientId ? { clientId } : {}) };
  const [clients, plans, proposals, contracts, totals, late, postings] = await Promise.all([
    db.clientCompany.findMany({ where: { orgId }, select: { id: true, name: true, active: true }, orderBy: { name: 'asc' } }),
    db.commercialPlan.findMany({ where: { orgId }, orderBy: { name: 'asc' } }),
    db.commercialProposal.findMany({ where: scope, orderBy: { updatedAt: 'desc' }, include: {
      client: { select: { name: true } }, revisions: { select: { version: true, issuedAt: true, snapshot: true }, orderBy: { version: 'desc' } },
    } }),
    db.commercialContract.findMany({ where: scope, orderBy: { createdAt: 'desc' }, include: {
      posting: { select: { id: true, title: true, orgId: true, clientCompanyId: true } }, receivables: { orderBy: { ordinal: 'asc' },
        include: { payments: { orderBy: { paidOn: 'desc' } }, invoices: { orderBy: { issuedOn: 'desc' } }, charges: { orderBy: { createdAt: 'desc' } } } },
    } }),
    db.commercialReceivable.aggregate({ where: { contract: scope }, _sum: { amountCents: true, paidCents: true } }),
    db.commercialReceivable.aggregate({
      where: { contract: scope, dueOn: { lt: new Date(taskDay()) } }, _sum: { amountCents: true, paidCents: true },
    }),
    db.posting.findMany({ where: { orgId, clientCompany: { orgId } }, select: { id: true, title: true, clientCompanyId: true }, orderBy: { title: 'asc' } }),
  ]);
  const total = totals._sum.amountCents ?? 0;
  const paid = totals._sum.paidCents ?? 0;
  const overdue = (late._sum.amountCents ?? 0) - (late._sum.paidCents ?? 0);
  return <div className="grid gap-4 p-5">
    <PageHeader title="Comercial e financeiro" subtitle="Configure honorários, emita propostas e acompanhe os recebimentos." />
    {typeof aviso === 'string' && <p role="status" className={card}>{aviso.slice(0, 130)}</p>}
    <nav className="flex flex-wrap gap-4 text-sm">
      <a className="underline" href="#propostas">Propostas</a><a className="underline" href="#contratos">Contratos e recebíveis</a>
      <a className="underline" href="#condicoes">Condições comerciais</a>
    </nav>
    <form className={card + ' sm:flex sm:items-end'}>
      <label className={label}>Empresa<select name="empresa" defaultValue={clientId} className={inputClass}>
        <option value="">Todas</option>{clients.map(client => <option value={client.id} key={client.id}>{client.name}</option>)}
      </select></label>
      <button className={btnTonal}>Filtrar</button>
    </form>
    <div className="grid gap-2 grid-cols-2 lg:grid-cols-4">
      {Object.entries({ Contratado: total, Recebido: paid, 'Em aberto': total - paid, Vencido: overdue }).map(([name, value]) =>
        <div className={card} key={name}><span className="text-sm">{name}</span><strong>{displayBrl(value)}</strong></div>)}
    </div>
    <section className="grid gap-3" id="propostas">
      <h2 className="font-semibold">Propostas comerciais</h2>
      <details className={card}>
        <summary className="cursor-pointer font-medium">Nova proposta</summary>
        {!clients.some(client => client.active) ? <Link className="underline" href="/clients">Cadastrar empresa</Link>
          : !plans.some(plan => plan.active) ? <a className="underline" href="#condicoes">Cadastrar condição comercial</a>
          : <ProposalForm plans={plans} clients={clients.filter(client => client.active)} />}
      </details>
      {proposals.map(row => {
        const terms = row.terms as unknown as CommercialTerms;
        return <article className={card} key={row.id}>
          <h3 className="break-words font-semibold">{row.number} · {row.client.name} · {row.position}</h3>
          <p>{proposalStatus[row.status]} · {displayBrl(terms.totalCents)} · Válida até {dateLabel(utcDate(row.validUntil))}</p>
          <Terms terms={terms} />
          {row.status === 'DRAFT' && <details><summary className="cursor-pointer">Editar rascunho</summary>
            <ProposalForm plans={plans} clients={[]} proposal={row} /></details>}
          <div className="flex flex-wrap gap-2">
            {(row.status === 'DRAFT' ? ['issue', 'cancel'] : row.status === 'ISSUED' ? ['revise', 'cancel'] : []).map(action =>
              <form action={commercialAction} key={action}><Action name={action} id={row.id} />
                <button className={btnTonal}>{action === 'issue' ? 'Emitir proposta' : action === 'revise' ? 'Preparar revisão' : 'Cancelar proposta'}</button>
              </form>)}
          </div>
          {row.status === 'ISSUED' && <details>
            <summary className="cursor-pointer font-medium">Registrar aceite e gerar contrato</summary>
            <form action={commercialAction} className="mt-2 grid gap-2">
              <Action name="accept" id={row.id} /><input name="version" type="hidden" value={row.version} />
              <label className={label}>Número do contrato<input name="contractNumber" required maxLength={80} className={inputClass} /></label>
              <label className={label}>Data do aceite<input name="signedOn" type="date" max={taskDay()} required className={inputClass} /></label>
              <label className={label}>Referência do aceite do cliente<input name="approvalReference" required maxLength={500} className={inputClass} /></label>
              <button className={btnPrimary + ' justify-self-start'}>Registrar aceite e gerar recebíveis</button>
            </form>
          </details>}
          {row.revisions.length > 0 && <details><summary className="cursor-pointer">Versões emitidas</summary>
            <ul className="grid gap-2">{row.revisions.map(revision => <li className="rounded-field border border-line p-2" key={revision.version}>
              <p>Versão {revision.version} · {dateLabel(utcDate(revision.issuedAt))}</p>
              <Terms terms={revision.snapshot as unknown as CommercialSnapshot} />
              <a className="text-sm underline" target="_blank" rel="noreferrer" href={'/api/comercial/proposta/' + row.id + '?versao=' + revision.version}>Abrir PDF da proposta</a>
            </li>)}</ul>
          </details>}
        </article>;
      })}
    </section>
    <section className="grid gap-3" id="contratos">
      <h2 className="font-semibold">Contratos e recebíveis</h2>
      {!contracts.length && <p>Registre o aceite de uma proposta emitida para gerar o contrato e os recebíveis.</p>}
      {contracts.map(contract => {
        const snapshot = contract.snapshot as unknown as CommercialSnapshot;
        const linked = contract.posting?.orgId === orgId && contract.posting.clientCompanyId === contract.clientId ? contract.posting : null;
        const jobs = postings.filter(posting => posting.clientCompanyId === contract.clientId);
        return <article className={card} key={contract.id}>
          <h3 className="break-words font-semibold">{contract.number} · {snapshot.clientName}</h3>
          <p>{snapshot.position} · Proposta {snapshot.proposalNumber}, versão {contract.proposalVersion} · {displayBrl(snapshot.totalCents)}</p>
          <p className="text-sm break-words">Aceite em {dateLabel(utcDate(contract.signedOn))} · {contract.approvalReference}</p>
          <Terms terms={snapshot} />
          <a className="text-sm underline" target="_blank" rel="noreferrer" href={'/api/comercial/contrato/' + contract.id}>Abrir PDF do contrato</a>
          {linked && <Link className="underline text-sm" href={'/postings/' + linked.id}>{linked.title}</Link>}
          {jobs.length > 0 ? <form action={commercialAction} className="grid gap-2 sm:flex sm:items-end">
            <Action name="link" id={contract.id} />
            <label className={label}>Vaga do contrato<select name="postingId" defaultValue={linked?.id ?? ''} required className={inputClass}>
              <option value="">Selecione</option>{jobs.map(job => <option value={job.id} key={job.id}>{job.title}</option>)}
            </select></label><button className={btnTonal}>Vincular vaga</button>
          </form> : <Link className="underline text-sm" href="/postings/new">Cadastrar vaga da empresa</Link>}
          {contract.receivables.map(row => {
            const balance = row.amountCents - row.paidCents;
            return <details className="rounded-field border border-line p-3" key={row.id}>
              <summary className="cursor-pointer break-words">Parcela {row.ordinal} · {dateLabel(utcDate(row.dueOn))} · {displayBrl(row.amountCents)} · {balance === 0 ? 'Quitada' : row.paidCents ? 'Parcial' : utcDate(row.dueOn) < taskDay() ? 'Vencida' : 'Em aberto'}</summary>
              <p className="mt-2 text-sm">Recebido {displayBrl(row.paidCents)} · Saldo {displayBrl(balance)}</p>
              <ul className="my-2 grid gap-1 text-sm">
                {row.payments.map(payment => <li key={payment.id}>{dateLabel(utcDate(payment.paidOn))} · Recebimento de {displayBrl(payment.amountCents)} · {payment.reference}</li>)}
                {row.invoices.map(invoice => <li key={invoice.id}>{dateLabel(utcDate(invoice.issuedOn))} · NF {invoice.number} · {displayBrl(invoice.amountCents)}</li>)}
                {row.charges.map(charge => <li key={charge.id}>{dateLabel(utcDate(charge.createdAt))} · Cobrança por {charge.channel} · {charge.notes}</li>)}
              </ul>
              <div className="grid gap-2 xl:grid-cols-3">
                {balance > 0 && <form className="grid gap-2" action={commercialAction}>
                  <Action name="payment" id={row.id} /><strong>Recebimento</strong>
                  <label className={label}>Valor (R$)<input name="amount" inputMode="decimal" required className={inputClass} /></label>
                  <label className={label}>Data<input name="date" type="date" required max={taskDay()} className={inputClass} /></label>
                  <label className={label}>Referência do pagamento<input name="reference" maxLength={150} required className={inputClass} /></label>
                  <button className={btnTonal}>Registrar recebimento</button>
                </form>}
                <form className="grid gap-2" action={commercialAction}>
                  <Action name="invoice" id={row.id} /><strong>Nota fiscal</strong>
                  <label className={label}>Número da NF<input name="number" maxLength={100} required className={inputClass} /></label>
                  <label className={label}>Valor (R$)<input name="amount" inputMode="decimal" required className={inputClass} /></label>
                  <label className={label}>Data da emissão<input name="date" type="date" required max={taskDay()} className={inputClass} /></label>
                  <button className={btnTonal}>Registrar NF</button>
                </form>
                {balance > 0 && <form className="grid gap-2" action={commercialAction}>
                  <Action name="charge" id={row.id} /><strong>Cobrança</strong>
                  <label className={label}>Canal<select name="channel" className={inputClass}>{['WhatsApp', 'E-mail', 'Telefone', 'Outro'].map(channel =>
                    <option value={channel} key={channel}>{channel}</option>)}</select></label>
                  <label className={label}>Registro do contato<textarea name="notes" rows={3} maxLength={1000} required className={inputClass} /></label>
                  <button className={btnTonal}>Registrar cobrança</button>
                </form>}
              </div>
            </details>;
          })}
        </article>;
      })}
    </section>
    <section className="grid gap-3" id="condicoes">
      <h2 className="font-semibold">Condições comerciais</h2>
      <details className={card}><summary className="cursor-pointer font-medium">Nova condição</summary><PlanForm /></details>
      {plans.map(plan => <details className={card} key={plan.id}>
        <summary className="cursor-pointer font-medium">{plan.name} · {commercialBilling[plan.billing]} · {plan.active ? 'Ativa' : 'Inativa'}</summary>
        <PlanForm plan={plan} />
      </details>)}
    </section>
  </div>;
}
