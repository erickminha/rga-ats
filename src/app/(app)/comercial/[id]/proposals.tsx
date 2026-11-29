import type { CommercialPlan, CommercialPricingRule, CommercialProposal } from '@prisma/client';
import { btnSecondary, badge } from '@/components/form-controls';
import { dateKey, documentNumber, planTerms, today } from '@/server/commercial/common';
import { localDate, money } from '@/server/commercial/documents';
import { commercialResendAvailable } from '@/server/commercial/messages';
import { ActionForm } from '../action-form';
import { ProposalPricing } from './proposal-pricing';
import { Check, DateField, Expand, FieldInput, Notes, Numeric, stages } from '../ui';

export function ProposalForm({ dealId, clientContact, rules, plans, proposal }: {
  dealId: string; clientContact: string; rules: CommercialPricingRule[]; plans: CommercialPlan[]; proposal?: CommercialProposal;
}) {
  return <ActionForm command="saveProposal" label={proposal ? 'Atualizar rascunho' : 'Criar proposta'}
    fields={{ dealId, ...(proposal ? { proposalId: proposal.id } : {}) }}>
    <FieldInput label="Cargo da proposta" name="roleTitle" defaultValue={proposal?.roleTitle} required />
    <FieldInput label="Responsável no cliente" name="clientContact" defaultValue={proposal?.clientContact ?? clientContact} required />
    <Numeric label="Quantidade de vagas" name="vacancyCount" value={proposal?.vacancyCount ?? 1} integer />
    <Numeric label="Salário de referência (R$)" name="salary" value={proposal?.salary.toFixed(2)} />
    <ProposalPricing
      key={proposal?.updatedAt.toISOString()}
      rates={rules.filter(rule => rule.feeKind === 'PERCENT').map(rule => ({
        id: rule.id, name: rule.name, percentage: rule.fee.toFixed(2).replace('.', ','),
      }))}
      plans={plans.map(({ id, name }) => ({ id, name }))}
      currentPlan={Boolean(proposal?.planTerms)}
      currentRate={proposal?.feeKind === 'PERCENT' && !proposal.planTerms ? proposal.fee.toFixed(2) : undefined}
      conditions={proposal ? {
        minimum: proposal.minimum.toFixed(2), discount: proposal.discount.toFixed(2),
        cancelRate: proposal.cancelRate.toFixed(2), interviewCancelRate: proposal.interviewCancelRate.toFixed(2),
        warrantyDays: proposal.warrantyDays,
      } : undefined}
    />
    <Numeric label="Prazo de apresentação em dias" name="presentationDays" value={proposal?.presentationDays} integer />
    <Numeric label="Quantidade de finalistas" name="finalistCount" value={proposal?.finalistCount} integer />
    <DateField label="Validade da proposta" name="validUntil" value={proposal ? dateKey(proposal.validUntil) : undefined} />
    <Notes label="Condições de pagamento da proposta" name="paymentTerms" value={proposal?.paymentTerms} />
    <Notes label="Observações da proposta" name="notes" value={proposal?.notes} optional />
  </ActionForm>;
}

export function ProposalCard({ proposal, latest, dealAccepted, dealId, clientContact, rules, plans }: {
  proposal: CommercialProposal & { contract: { id: string } | null };
  latest: boolean; dealAccepted: boolean; dealId: string; clientContact: string; rules: CommercialPricingRule[]; plans: CommercialPlan[];
}) {
  const id = proposal.id;
  const fields = { proposalId: id };
  const number = documentNumber('PROP', proposal.number);
  const ResendAvailable = commercialResendAvailable();
  const terms = planTerms(proposal.planTerms);
  const salaryFee = !terms && proposal.feeKind === 'PERCENT';
  return <article className="grid min-w-0 gap-3 rounded-lg border border-line p-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 className="font-semibold">{number} · Versão {proposal.version}</h3>
        <p className="text-sm text-ink-2">{proposal.roleTitle} · {money(proposal.total)}{terms ? '/ciclo' : ''} · Válida até {localDate(proposal.validUntil)}</p>
        {salaryFee ? <p className="text-sm text-ink-2">{proposal.fee.toFixed(2).replace('.', ',')}% sobre {money(proposal.salary)} por vaga</p> : null}
        <p className="break-words text-sm text-ink-2">Destinatário · {proposal.clientContact}{proposal.clientEmail ? ' · ' + proposal.clientEmail : ''}</p>
      </div>
      <span className={badge}>{proposal.status === 'DRAFT' ? 'Rascunho' : stages[proposal.status]}</span>
    </div>
    <div className="flex flex-wrap items-start gap-2">
      <a href={'/api/comercial/proposta/' + id} className={btnSecondary}>Baixar PDF da proposta</a>
      <ActionForm command="copyProposal" label={dealAccepted ? 'Duplicar em nova oportunidade' : 'Duplicar proposta'} fields={{ ...fields, dealId }} compact />
      {latest && !dealAccepted ? <ActionForm command="copyProposal" label="Criar revisão" fields={{ ...fields, dealId, mode: 'revision' }} compact /> : null}
    </div>
    {proposal.status === 'DRAFT' ? <>
      <Expand title="Editar rascunho"><ProposalForm {...{ dealId, clientContact, rules, plans, proposal }} /></Expand>
      {latest && !dealAccepted && proposal.validUntil >= today() ? <>
        <Expand title="Registrar envio por outro canal">
          <ActionForm command="registerExternalSend" label="Registrar envio externo" fields={fields}>
            <Notes name="note" label="Canal e evidência do envio" />
          </ActionForm>
        </Expand>
        <Expand title="Enviar PDF por e-mail">
          {ResendAvailable ? <ActionForm command="sendProposal" label="Confirmar envio por Resend"
            fields={{ ...fields, requestId: crypto.randomUUID() }}>
            <Notes label="Mensagem ao cliente" name="message" value="Olá, segue a proposta de serviços de recrutamento da RGA. Ficamos à disposição." />
          </ActionForm> : <p className="text-sm text-ink-2">Resend indisponível. Peça ao administrador para configurar RESEND_API_KEY e EMAIL_FROM. Você pode baixar o PDF e registrar o envio por outro canal.</p>}
        </Expand>
      </> : null}
    </> : null}
    {proposal.status === 'SENT' && !dealAccepted ? <ActionForm command="changeProposal" label="Marcar em análise"
      fields={{ ...fields, status: 'REVIEW' }} compact /> : null}
    {['SENT', 'REVIEW'].includes(proposal.status) && !dealAccepted ? <>
      {latest && proposal.validUntil >= today() ? <Expand title="Registrar aceite da proposta">
        <ActionForm command="changeProposal" label="Confirmar aceite da proposta" fields={{ ...fields, status: 'ACCEPTED' }}>
          <FieldInput label="Quem aceitou a proposta" name="acceptedBy" required />
          <Notes label="Evidência do aceite da proposta" name="acceptanceEvidence" />
          {terms ? <Check name="confirmPlan" required label={`O cliente aceitou o plano, ${terms.carryover ? 'com' : 'sem'} acúmulo e ${terms.autoRenew ? 'com renovação automática' : 'com renovação mediante aceite'}.`} /> : null}
        </ActionForm>
      </Expand> : null}
      <ActionForm command="changeProposal" label="Registrar recusa" fields={{ ...fields, status: 'REFUSED' }} compact />
    </> : null}
    {proposal.acceptedAt ? <p className="break-words text-sm text-ink-2">
      Aceite registrado em {localDate(proposal.acceptedAt)} por {proposal.acceptedBy} · {proposal.acceptanceEvidence}
    </p> : null}
    {proposal.status === 'ACCEPTED' && !proposal.contract ? <Expand title="Converter proposta em contrato">
      <ActionForm command="convertContract" label="Criar contrato e gerar lançamentos" fields={fields}>
        <Notes label="Objeto do contrato" name="subject" value={'Recrutamento e seleção · ' + proposal.roleTitle} />
        <DateField label="Início da vigência do contrato" name="startsAt" value={dateKey(today())} />
        <DateField label="Fim da vigência do contrato" name="endsAt" />
        <DateField label="Primeiro vencimento" name="firstDueAt" value={dateKey(today())} />
        <Numeric label={terms ? 'Cobrança por ciclo (1)' : 'Número de parcelas mensais'} name="installments" value={1} integer />
        {!terms ? <>
          <Notes name="schedule" label="Cronograma personalizado (opcional)" optional />
          <p className="text-xs text-ink-2 sm:col-span-full">Uma parcela por linha no formato AAAA-MM-DD | valor. O cronograma substitui as parcelas mensais e precisa somar o total contratado.</p>
        </> : null}
        {!salaryFee ? <>
          <Numeric label="Valor contratado ajustado (R$)" name="contractTotal" optional />
          <FieldInput label="Justificativa do ajuste de valor" name="adjustment" />
        </> : null}
        <Numeric label="Reposição durante a garantia (R$)" name="warrantyReplacementFee" value={0} />
        <Numeric label="Reposição após a garantia (R$)" name="expiredReplacementFee" value={0} />
        <Notes label="Condições de cancelamento" name="cancellationTerms" />
        <Notes label="Responsabilidades das partes" name="responsibilities" />
        <DateField label="Data do aceite do contrato" name="acceptedAt" value={dateKey(today())} />
        <FieldInput label="Quem aceitou o contrato" name="acceptedBy" required />
        <Notes label="Evidência do aceite do contrato" name="acceptanceEvidence" />
        {terms ? <Check name="confirmPlan" required label="O aceite do contrato inclui as condições de acúmulo e renovação do plano." /> : null}
      </ActionForm>
    </Expand> : null}
  </article>;
}
