import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { btnSecondary } from '@/components/form-controls';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/session';
import { commercialAccess, dateKey, documentNumber, today } from '@/server/commercial/common';
import { localDate } from '@/server/commercial/documents';
import { fileStorageAvailable } from '@/server/storage';
import { ActionForm } from '../action-form';
import { attemptStatus, Choice, DateField, Expand, FieldInput, Notes, section, stages } from '../ui';
import { ContractCard, contractRelations } from './contract';
import { ProposalCard, ProposalForm } from './proposals';

export const metadata = { title: 'Oportunidade comercial' };

const eventLabel: Record<string, string> = {
  'commercial_deal.created': 'Oportunidade criada',
  'commercial_deal.updated': 'Oportunidade atualizada',
  'commercial_deal.note': 'Registro de negociação',
  'commercial_proposal.created': 'Proposta criada',
  'commercial_proposal.updated': 'Rascunho atualizado',
  'commercial_proposal.revised': 'Versão criada',
  'commercial_proposal.duplicated': 'Proposta duplicada',
  'commercial_proposal.status': 'Situação de proposta registrada',
  'commercial_proposal.external_send': 'Envio externo registrado',
  'commercial_proposal.delivery': 'Tentativa de envio por e-mail',
  'commercial_contract.created': 'Contrato criado',
  'commercial_contract.document_created': 'PDF do contrato gerado',
  'commercial_contract.linked_job': 'Vaga vinculada',
  'commercial_contract.renewed': 'Contrato renovado',
  'commercial_contract.cancelled': 'Contrato cancelado',
  'commercial_warranty.created': 'Garantia registrada',
  'commercial_warranty.replacement_requested': 'Reposição solicitada',
  'commercial_warranty.replacement_closed': 'Reposição encerrada',
  'task.created': 'Tarefa criada',
  'task.updated': 'Tarefa atualizada',
  'task.completed': 'Tarefa concluída',
  'task.reopened': 'Tarefa reaberta',
};

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireSession();
  const access = await commercialAccess(ctx);
  if (!access.commercial) notFound();
  const { id } = await params;
  const deal = await db.commercialDeal.findFirst({
    where: { id, orgId: ctx.orgId },
    include: { company: { include: { commercialContacts: { orderBy: { name: 'asc' } } } }, contact: true, owner: true,
      tasks: { include: { assignee: { select: { name: true } } }, orderBy: { createdAt: 'desc' } },
      proposals: { orderBy: [{ number: 'desc' }, { version: 'desc' }], include: { contract: { include: contractRelations } } },
    },
  });
  if (!deal) notFound();
  const day = today();
  const contracts = deal.proposals.flatMap(proposal => proposal.contract ? [proposal.contract] : []);
  const [owners, rules, plans, openJobs, hires, events, attempts] = await Promise.all([
    db.user.findMany({ where: { orgId: ctx.orgId, deactivatedAt: null, OR: [
      { accessRole: { in: ['ADMIN', 'SUPER_ADMIN'] } }, { accessRole: 'TEAM_MEMBER', commercialGrant: { orgId: ctx.orgId, commercial: true } },
    ] }, orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    db.commercialPricingRule.findMany({ where: { orgId: ctx.orgId, active: true }, orderBy: { name: 'asc' } }),
    db.commercialPlan.findMany({ where: { orgId: ctx.orgId, active: true, startsAt: { lte: day },
      OR: [{ endsAt: null }, { endsAt: { gte: day } }] }, orderBy: { name: 'asc' } }),
    db.posting.findMany({ where: { orgId: ctx.orgId, clientCompanyId: deal.companyId, state: { not: 'CLOSED' }, commercialContractJob: null },
      select: { id: true, title: true }, orderBy: { title: 'asc' } }),
    db.opportunity.findMany({ where: { orgId: ctx.orgId, status: 'HIRED', confidential: false, commercialWarranty: null,
      contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false },
      posting: { orgId: ctx.orgId, commercialContractJob: { contractId: { in: contracts.map(contract => contract.id) } } },
    }, select: { id: true, contact: { select: { name: true } }, posting: { select: { title: true, commercialContractJob: { select: { contractId: true } } } } },
      orderBy: { updatedAt: 'desc' } }),
    db.event.findMany({ where: { orgId: ctx.orgId, OR: [
      { subjectType: 'commercial_deal', subjectId: id },
      { subjectType: 'commercial_proposal', subjectId: { in: deal.proposals.map(item => item.id) } },
      { subjectType: 'commercial_contract', subjectId: { in: contracts.map(item => item.id) } },
      { subjectType: 'commercial_warranty', subjectId: { in: contracts.flatMap(item => item.warranties.map(warranty => warranty.id)) } },
    ] }, orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 100 }),
    db.commercialContactAttempt.findMany({ where: { orgId: ctx.orgId, proposalId: { in: deal.proposals.map(item => item.id) } },
      orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);
  const clientContact = (deal.contact?.clientCompanyId === deal.companyId ? deal.contact.name : null) ?? deal.company.responsibleName ?? '';
  const possibleOwners = owners.some(owner => owner.id === deal.ownerId) ? owners
    : [{ id: deal.ownerId, name: deal.owner.name + ' (sem acesso atual)' }, ...owners];
  const accepted = deal.proposals.some(item => item.status === 'ACCEPTED');
  return <>
    <PageHeader title={deal.title} subtitle={<>
      <Link href={'/clients/' + deal.companyId} className="underline">{deal.company.name}</Link> · {stages[deal.stage]} · {deal.owner.name}
      {deal.expectedCloseAt ? ' · Previsão ' + localDate(deal.expectedCloseAt) : ''}
    </>} actions={<Link href="/comercial" className={btnSecondary}>Voltar às oportunidades</Link>} />
    <div className="grid min-w-0 gap-4 px-4 pb-8 sm:px-6">
      <section className={section}>
        <h2 className="text-lg font-semibold">Negociação</h2>
        <Expand title="Editar oportunidade e contato comercial">
          <ActionForm command="saveDeal" label="Atualizar oportunidade" fields={{ dealId: id, companyId: deal.companyId }}>
            <FieldInput label="Título da oportunidade" name="title" defaultValue={deal.title} required />
            <Choice label="Contato da empresa" name="contactId" options={deal.company.commercialContacts} value={deal.contactId} empty="Usar cadastro da empresa" />
            <Choice label="Responsável comercial" name="ownerId" options={possibleOwners} value={deal.ownerId} required />
            <DateField label="Previsão de fechamento" name="expectedCloseAt" value={deal.expectedCloseAt ? dateKey(deal.expectedCloseAt) : undefined} optional />
            {deal.stage === 'NEGOTIATION' || deal.stage === 'PROSPECTING' ? <Choice label="Etapa da negociação" name="stage" value={deal.stage}
              options={[{ id: 'PROSPECTING', name: 'Prospecção' }, { id: 'NEGOTIATION', name: 'Negociação' }]} /> : null}
          </ActionForm>
        </Expand>
        <Expand title="Registrar negociação">
          <ActionForm command="noteDeal" label="Salvar registro de negociação" fields={{ dealId: id }}>
            <Notes label="Registro da negociação" name="note" />
          </ActionForm>
        </Expand>
        <Expand title="Atividades de acompanhamento">
          <ActionForm command="addDealTask" label="Cadastrar tarefa comercial" fields={{ dealId: id }}>
            <FieldInput label="Título da tarefa" name="title" maxLength={300} required />
            <Choice label="Responsável pela tarefa" name="assigneeId" options={owners} value={ctx.userId} />
            <DateField label="Prazo da tarefa" name="dueAt" optional />
          </ActionForm>
          {deal.tasks.map(task => <p key={task.id} className="break-words text-sm">
            {task.title} · {task.assignee?.name ?? 'Sem responsável'} · {task.completedAt ? 'Concluída' : 'Pendente'}
            {task.dueAt ? ' · ' + localDate(task.dueAt) : ''}
          </p>)}
          <Link href="/tasks" className="text-sm underline">Abrir Central de Tarefas</Link>
        </Expand>
      </section>
      <section className={section}>
        <h2 className="text-lg font-semibold">Propostas</h2>
        {!accepted ? <Expand title="Nova proposta"><ProposalForm dealId={id} {...{ clientContact, rules, plans }} /></Expand> : null}
        {deal.proposals.map((proposal, index) => <ProposalCard key={proposal.id} proposal={proposal} dealId={id}
          latest={deal.proposals[index - 1]?.number !== proposal.number} dealAccepted={accepted} {...{ clientContact, rules, plans }} />)}
        {attempts.length ? <Expand title="Tentativas de envio por e-mail">
          {attempts.map(attempt => {
            const proposal = deal.proposals.find(item => item.id === attempt.proposalId);
            return <p key={attempt.id} className="break-words text-sm text-ink-2">{localDate(attempt.createdAt)} · {attemptStatus[attempt.status]}
              {proposal ? ' · ' + documentNumber('PROP', proposal.number) + ' v' + proposal.version : ''} · {attempt.destination}</p>;
          })}
        </Expand> : null}
      </section>
      {contracts.map(contract => <ContractCard key={contract.id} contract={contract} companyId={deal.companyId}
        openJobs={openJobs.map(job => ({ id: job.id, name: job.title }))}
        hires={hires.filter(item => item.posting?.commercialContractJob?.contractId === contract.id)
          .map(item => ({ id: item.id, name: item.contact.name + ' · ' + item.posting?.title }))}
        finance={access.finance} storageAvailable={fileStorageAvailable()} />)}
      <section className={section}>
        <h2 className="text-lg font-semibold">Histórico comercial</h2>
        {events.length ? <ul className="divide-y divide-line">
          {events.map(event => {
            const payload = event.payload;
            const details = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
            return <li key={event.id} className="break-words py-2 text-sm text-ink-2">
              {localDate(event.occurredAt)} · {eventLabel[event.verb] ?? event.verb}
              {typeof details.status === 'string' && details.status in stages ? ' · ' + stages[details.status as keyof typeof stages] : ''}
              {typeof details.note === 'string' ? ' · ' + details.note : ''}
              {typeof details.evidence === 'string' ? ' · ' + details.evidence : ''}
            </li>;
          })}
        </ul> : <p className="text-sm text-ink-2">Nenhum registro.</p>}
      </section>
    </div>
  </>;
}
