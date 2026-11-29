import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { badge } from '@/components/form-controls';
import { dateKey, documentNumber, today } from '@/server/commercial/common';
import { localDate, money } from '@/server/commercial/documents';
import { billingMessage, commercialResendAvailable } from '@/server/commercial/messages';
import { ActionForm } from '../action-form';
import { attemptStatus, Choice, DateField, Expand, Notes, Numeric } from '../ui';

export const receivableRelations = {
  posting: { select: { id: true, title: true } },
  contract: { include: {
    proposal: { include: { deal: { include: { company: true } } } },
    jobs: { include: { posting: { select: { id: true, title: true } } } },
  } },
  movements: { orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }] },
  contacts: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] },
} satisfies Prisma.CommercialReceivableInclude;

type Receivable = Prisma.CommercialReceivableGetPayload<{ include: typeof receivableRelations }>;
const movementLabels = { PAYMENT: 'Pagamento', DISCOUNT: 'Desconto', CANCELLATION: 'Cancelamento' } as const;
const channels = { EMAIL: 'Resend', WHATSAPP: 'WhatsApp', NEGOTIATION: 'Negociação', PROPOSAL_EMAIL: 'Proposta' } as const;

export function ReceivableCard({ item, commercial }: { item: Receivable; commercial: boolean }) {
  const { deal } = item.contract.proposal;
  const { company } = deal;
  const day = today();
  const balanceOpen = item.balance.gt(0);
  const hasPayment = item.movements.some(move => move.kind === 'PAYMENT');
  const hasCancellation = item.movements.some(move => move.kind === 'CANCELLATION');
  const status = balanceOpen
    ? item.dueAt < day ? 'Vencido' : hasPayment ? 'Pagamento parcial' : 'Em aberto'
    : hasCancellation ? 'Cancelado' : 'Quitado';
  const fields = { receivableId: item.id };
  return <article className="grid min-w-0 gap-3 rounded-lg border border-line p-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 className="font-semibold">{company.name} · {item.label}</h3>
        <p className="text-sm text-ink-2">
          {commercial ? <Link className="underline" href={'/comercial/' + deal.id}>{documentNumber('CONT', item.contract.number)}</Link>
            : documentNumber('CONT', item.contract.number)}
          {' · '}{item.posting ? item.posting.title : 'Sem vaga atribuída'}
        </p>
        <p className="text-sm text-ink-2">Vencimento {localDate(item.dueAt)} · Original {money(item.amount)} · Saldo {money(item.balance)}</p>
      </div>
      <span className={badge}>{status}</span>
    </div>
    {balanceOpen ? <Expand title="Registrar pagamento, desconto ou cancelamento">
      <ActionForm command="recordMovement" label="Confirmar movimentação" fields={{ ...fields, requestId: crypto.randomUUID() }}>
        <Choice label="Tipo de movimentação" name="kind" options={Object.entries(movementLabels).map(([id, name]) => ({ id, name }))} />
        <Numeric label="Valor da movimentação (R$)" name="amount" value={item.balance.toFixed(2)} />
        <DateField label="Data da movimentação" name="occurredAt" value={dateKey(day)} />
        <Notes label="Observação (obrigatória para descontos e cancelamentos)" name="note" optional />
      </ActionForm>
    </Expand> : null}
    <Expand title="Cobrança e negociação">
      <ActionForm command="contactReceivable" label="Registrar ação de cobrança" fields={{ ...fields, requestId: crypto.randomUUID() }}>
        <Choice name="channel" label="Canal de cobrança" options={[
          { id: 'NEGOTIATION', name: 'Registrar negociação' },
          ...(balanceOpen ? [{ id: 'WHATSAPP', name: 'Preparar WhatsApp' }] : []),
          ...(balanceOpen && commercialResendAvailable() ? [{ id: 'EMAIL', name: 'Enviar agora por Resend' }] : []),
        ]} />
        <Notes label="Mensagem de cobrança ou registro da negociação" name="message"
          value={balanceOpen ? billingMessage(company.name, item.label, item.balance, item.dueAt) : ''} />
      </ActionForm>
      {balanceOpen ? <p className="text-xs text-ink-2">
        O WhatsApp abre uma conversa com a mensagem preenchida. Confirme o envio no WhatsApp.
        {commercialResendAvailable() ? '' : ' Resend indisponível. Peça ao administrador para configurar RESEND_API_KEY e EMAIL_FROM.'}
      </p> : null}
      {item.contacts.length ? <ul className="grid gap-2 text-sm">
        {item.contacts.map(attempt => <li key={attempt.id} className="break-words border-t border-line pt-2">
          {localDate(attempt.createdAt)} · {channels[attempt.kind]} · {attemptStatus[attempt.status]}
          {attempt.destination ? ' · ' + attempt.destination : ''}<br />{attempt.message}
        </li>)}
      </ul> : <p className="text-xs text-ink-2">Nenhuma tentativa registrada.</p>}
    </Expand>
    {item.contract.jobs.length ? <Expand title="Atribuir receita a uma vaga">
      <ActionForm command="attributeReceivable" label="Salvar atribuição" fields={fields}>
        <Choice label="Vaga vinculada" name="postingId" empty="Sem atribuição" value={item.postingId}
          options={item.contract.jobs.map(job => ({ id: job.posting.id, name: job.posting.title }))} />
      </ActionForm>
    </Expand> : null}
    {item.movements.length ? <Expand title="Histórico de movimentações">
      <ul className="grid gap-2 text-sm">
        {item.movements.map(move => <li key={move.id} className="break-words">
          {localDate(move.occurredAt)} · {movementLabels[move.kind]} · {money(move.amount)}{move.note ? ' · ' + move.note : ''}
        </li>)}
      </ul>
    </Expand> : null}
  </article>;
}
