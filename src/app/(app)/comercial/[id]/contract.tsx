import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { btnSecondary } from '@/components/form-controls';
import { dateKey, documentNumber, planTerms, today } from '@/server/commercial/common';
import { localDate, money } from '@/server/commercial/documents';
import { ActionForm } from '../action-form';
import { Check, Choice, DateField, Expand, Notes, Numeric, section } from '../ui';

export const contractRelations = {
  document: { select: { id: true } },
  jobs: { include: { posting: { select: { id: true, title: true } } } },
  periods: { orderBy: { startsAt: 'desc' } },
  warranties: { orderBy: { startsAt: 'desc' }, include: {
    opportunity: { select: { contact: { select: { name: true, isAnonymized: true, retentionHold: true } } } },
    originalPosting: { select: { id: true, title: true } },
    replacements: { include: { posting: { select: { id: true, title: true } } }, orderBy: { requestedAt: 'desc' } },
  } },
} as const;

type Contract = Prisma.CommercialContractGetPayload<{ include: typeof contractRelations }>;
type Option = { id: string; name: string };

export function ContractCard({ contract, companyId, openJobs, hires, storageAvailable, finance }: {
  contract: Contract; companyId: string; openJobs: Option[]; hires: Option[]; storageAvailable: boolean; finance: boolean;
}) {
  const terms = planTerms(contract.planTerms);
  const day = today();
  const status = contract.cancelledAt ? 'Cancelado' : contract.endsAt < day ? 'Encerrado' : contract.startsAt > day ? 'A iniciar' : 'Ativo';
  const fields = { contractId: contract.id };
  return <section className={section}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">Contrato {documentNumber('CONT', contract.number)}</h2>
        <p className="text-sm text-ink-2">{status} · {localDate(contract.startsAt)} a {localDate(contract.endsAt)} · {money(contract.total)}{terms ? '/ciclo' : ''}</p>
      </div>
      {finance ? <Link href={'/comercial/financeiro?company=' + companyId} className={btnSecondary}>Ver financeiro da empresa</Link> : null}
    </div>
    <p className="break-words text-sm">{contract.subject}</p>
    {contract.cancellationReason ? <p className="break-words text-sm text-ink-2">Cancelamento: {contract.cancellationReason}</p> : null}
    <p className="break-words text-sm text-ink-2">Aceite registrado por {contract.acceptedBy} em {localDate(contract.acceptedAt)} · {contract.acceptanceEvidence}</p>
    {contract.document ? <a className={btnSecondary + ' justify-self-start'} href={'/api/comercial/contrato/' + contract.id}>Baixar PDF do contrato</a>
      : storageAvailable ? <ActionForm command="saveContractDocument" label="Gerar e armazenar PDF do contrato" fields={fields} compact />
      : <p className="text-sm text-ink-2">Armazenamento privado indisponível. Peça ao administrador para conferir o R2 e o ClamAV.</p>}
    <Expand title="Vagas do contrato" open>
      {contract.jobs.length ? <ul className="grid gap-2 text-sm">{contract.jobs.map(job => <li key={job.id}>
        <Link href={'/postings/' + job.posting.id} className="underline">{job.posting.title}</Link>
        {' · '}{job.isReplacement ? 'Reposição' : job.units + ' vaga(s)'}
      </li>)}</ul> : <p className="text-sm text-ink-2">Nenhuma vaga vinculada.</p>}
      {!contract.cancelledAt ? <>
        <Link href={'/postings/new?client=' + companyId} className={btnSecondary + ' justify-self-start'}>Cadastrar nova vaga nesta empresa</Link>
        {openJobs.length ? <ActionForm command="linkContractJob" label="Vincular vaga existente" fields={fields}>
          <Choice label="Vaga da empresa" name="postingId" options={openJobs} empty="Selecione uma vaga" required />
          <Numeric label="Vagas nesta requisição" name="units" value={1} integer />
          {terms ? <>
            <DateField name="excessDueAt" label="Vencimento do excedente, se aplicável" optional />
            <Check name="confirmExcess" label={`Autorizar excedente contratual de R$ ${terms.excessFee.replace('.', ',')} por vaga.`} />
          </> : null}
        </ActionForm> : <p className="text-sm text-ink-2">Cadastre uma vaga da empresa para disponibilizá-la neste contrato.</p>}
      </> : null}
    </Expand>
    {terms ? <Expand title={'Histórico mensal · ' + terms.name}>
      {contract.periods.length ? <ul className="grid gap-2 text-sm">{contract.periods.map(period => <li key={period.id}>
        {localDate(period.startsAt)} a {localDate(period.endsAt)} · {Math.max(0, period.allowance - period.used)} disponível(is) de {period.allowance}
        {' · '}{period.used} utilizada(s) · {period.excess} excedente(s)
      </li>)}</ul> : <p className="text-sm text-ink-2">Nenhum período registrado.</p>}
      {!contract.cancelledAt ? <>
        <ActionForm command="renewContract" label="Registrar renovação" fields={fields}>
          <DateField label="Fim da nova vigência" name="endsAt" />
          <Notes label="Evidência do aceite da renovação" name="note" />
        </ActionForm>
        {terms.autoRenew && contract.endsAt < day ? <ActionForm command="renewContract" label="Aplicar renovação automática aceita"
          fields={{ ...fields, mode: 'automatic' }} compact /> : null}
      </> : null}
    </Expand> : null}
    <Expand title="Garantias e reposições" open>
      {hires.length ? <ActionForm command="recordWarranty" label="Registrar início efetivo e garantia" fields={fields}>
        <Choice label="Contratação no funil" name="opportunityId" options={hires} empty="Selecione a contratação" required />
        <DateField label="Data do início efetivo" name="startsAt" value={dateKey(day)} />
      </ActionForm> : <p className="text-sm text-ink-2">As contratações registradas no funil das vagas vinculadas ficam disponíveis para controle da garantia.</p>}
      {contract.warranties.map(warranty => {
        const { contact } = warranty.opportunity;
        const posting = warranty.originalPosting;
        const current = warranty.startsAt <= day && warranty.endsAt > day;
        const openReplacement = warranty.replacements.some(item => !item.closedAt);
        return <article key={warranty.id} className="grid gap-2 rounded-lg border border-line p-3">
          <h3 className="font-semibold">{contact.isAnonymized || contact.retentionHold ? 'Contratação com dados restritos' : contact.name}</h3>
          <p className="text-sm text-ink-2">
            {current ? 'Vigente' : 'Encerrada'} · Início {localDate(warranty.startsAt)} · Vencimento {localDate(warranty.endsAt)} · Vaga original{' '}
            {posting ? <Link className="underline" href={'/postings/' + posting.id}>{posting.title}</Link> : 'Indisponível'}
          </p>
          {warranty.replacements.map(item => <div key={item.id} className="grid gap-2 rounded-lg bg-muted p-3 text-sm">
            <p className="break-words"><strong>{item.closedAt ? 'Reposição encerrada' : 'Reposição em andamento'}</strong> · {localDate(item.requestedAt)} · {item.reason}</p>
            <p className="break-words">{item.charge.isZero() ? 'Isenta' : money(item.charge)} · {item.chargeReason}
              {item.posting ? <> · <Link href={'/postings/' + item.posting.id} className="underline">{item.posting.title}</Link></> : null}
            </p>
            {item.closedAt ? null : openJobs.length ? <ActionForm command="closeReplacement" label="Vincular vaga substituta e encerrar"
              fields={{ replacementId: item.id }}>
              <Choice name="postingId" label="Vaga substituta" options={openJobs} empty="Selecione a vaga substituta" required />
              {!item.charge.isZero() ? <DateField label="Vencimento da cobrança de reposição" name="dueAt" /> : null}
            </ActionForm> : <Link href={'/postings/new?client=' + companyId} className="underline">Cadastrar vaga substituta</Link>}
          </div>)}
          {!openReplacement ? <Expand title="Solicitar reposição">
            <p className="text-sm text-ink-2">Valor contratual em garantia: {money(contract.warrantyReplacementFee)}. Após o vencimento: {money(contract.expiredReplacementFee)}.</p>
            <ActionForm command="requestReplacement" label="Registrar solicitação de reposição" fields={{ warrantyId: warranty.id }}>
              <DateField label="Data da solicitação" name="requestedAt" value={dateKey(day)} />
              <Notes label="Motivo da reposição" name="reason" />
              <Notes label="Evidência da condição contratual" name="chargeReason" />
            </ActionForm>
          </Expand> : null}
        </article>;
      })}
    </Expand>
  </section>;
}
