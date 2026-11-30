import type { Prisma } from '@prisma/client';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { canManageRecruiting, requireSession } from '@/lib/session';
import { approvedForMessage, messageKinds, readWhatsappTemplates } from '@/lib/rga-productivity';
import { readCareerProfile } from '@/lib/talent-profile';
import { localizedEmailTemplate } from '@/server/email';
import { EmailSection } from '@/components/email-section';
import { WhatsappComposer } from '@/components/rga-productivity';
import { PageHeader } from '@/components/page-header';
import { btnPrimary, inputClass, surface } from '@/components/form-controls';

export const metadata = { title: 'Central de comunicação' };
type Params = { busca?: string; empresa?: string; vaga?: string; responsavel?: string; participacao?: string; pagina?: string };

const date = (value: Date) => value.toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
});

export default async function CommunicationPage({ searchParams }: { searchParams: Promise<Params> }) {
  const ctx = await requireSession();
  if (!canManageRecruiting(ctx)) notFound();
  const { orgId } = ctx;
  const input = await searchParams;
  const param = (key: keyof Params, limit = 100) => typeof input[key] === 'string' ? input[key].trim().slice(0, limit) : '';
  const q = param('busca', 120), clientId = param('empresa'), postingId = param('vaga'), ownerId = param('responsavel');
  const pageSize = 25;
  const number = Number(param('pagina') || '1');
  const page = Number.isSafeInteger(number) && number >= 1 ? Math.min(number, 10_000) : 1;
  const scope = { orgId, confidential: false, contact: { orgId, isAnonymized: false, retentionHold: false } } satisfies Prisma.OpportunityWhereInput;
  const listScope: Prisma.OpportunityWhereInput = {
    ...scope, contact: { ...scope.contact, ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}) },
    ...(postingId ? { postingId, posting: { orgId } } : {}),
    ...(clientId ? { posting: { orgId, clientCompany: { orgId, id: clientId } } } : {}),
    ...(ownerId ? { OR: [{ owner: { id: ownerId, orgId } }, { ownerId: null, posting: { orgId, owner: { id: ownerId, orgId } } }] } : {}),
  };
  const selectedId = param('participacao');
  const [org, clients, jobs, owners, results, total, selected] = await Promise.all([
    db.organization.findUnique({ where: { id: orgId }, select: { name: true, whatsappTemplates: true } }),
    db.clientCompany.findMany({ where: { orgId }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    db.posting.findMany({ where: { orgId }, select: { id: true, title: true }, orderBy: { title: 'asc' } }),
    db.user.findMany({ where: { orgId, deactivatedAt: null }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    db.opportunity.findMany({ where: listScope, orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize,
      select: { id: true, contact: { select: { name: true } }, posting: { select: { orgId: true, title: true } } } }),
    db.opportunity.count({ where: listScope }),
    selectedId ? db.opportunity.findFirst({ where: { id: selectedId, ...scope }, select: {
      id: true, contactId: true, status: true, contact: { select: { name: true, emails: true, phones: true, careerProfile: true } },
      posting: { select: { orgId: true, title: true, clientCompanyId: true } },
      recruitingAssessment: { select: { clientFeedback: true } },
      interviews: { where: { orgId, state: 'SCHEDULED', startAt: { gte: new Date() } },
        orderBy: { startAt: 'asc' }, take: 1, select: { startAt: true, location: true } },
    } }) : null,
  ]);
  const [templates, emails, messages] = selected ? await Promise.all([
    db.emailTemplate.findMany({ where: { orgId }, orderBy: { name: 'asc' }, select: { id: true, name: true, subject: true, body: true } }),
    db.emailMessage.findMany({ where: { orgId, opportunityId: selected.id, OR: [{ contactId: selected.contactId }, { contactId: null }] },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50,
      select: { id: true, subject: true, toEmail: true, status: true, scheduledAt: true, sentAt: true, senderId: true } }),
    db.event.findMany({ where: { orgId, subjectType: 'opportunity', subjectId: selected.id, verb: 'whatsapp.manual_confirmed' },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 50, select: { id: true, occurredAt: true, payload: true } }),
  ]) : [[], [], []];
  const address = (page: number, participation = '') => '/comunicacao?' + new URLSearchParams({
    busca: q, empresa: clientId, vaga: postingId, responsavel: ownerId, pagina: String(page), participacao: participation,
  });
  const interview = selected?.interviews[0];
  const job = selected?.posting?.orgId === orgId ? selected.posting : null;

  return <div className="grid gap-4 p-5">
    <PageHeader title="Central de comunicação" subtitle="Prepare contatos de seleção e consulte o histórico dos envios." />
    <nav className="flex flex-wrap gap-4 text-sm">
      <Link className="underline" href="/settings?section=email">Modelos e automações</Link>
      <Link className="underline" href="/disc">Convites DISC</Link>
      <Link className="underline" href="/tasks">Tarefas e lembretes</Link>
    </nav>
    <form className={`${surface} grid items-end gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5`}>
      <label className="grid gap-1 text-sm">Nome do candidato<input name="busca" maxLength={120} defaultValue={q} className={inputClass} /></label>
      <label className="grid gap-1 text-sm">Empresa<select name="empresa" defaultValue={clientId} className={inputClass}>
        <option value="">Todas</option>{clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Vaga<select name="vaga" defaultValue={postingId} className={inputClass}>
        <option value="">Todas</option>{jobs.map(job => <option key={job.id} value={job.id}>{job.title}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Responsável<select name="responsavel" defaultValue={ownerId} className={inputClass}>
        <option value="">Todos</option>{owners.map(owner => <option key={owner.id} value={owner.id}>{owner.name}</option>)}
      </select></label>
      <button className={btnPrimary}>Pesquisar</button>
    </form>
    <div className="grid gap-4 xl:grid-cols-[minmax(20rem,1fr)_minmax(0,2fr)]">
      <section className={surface + ' grid content-start gap-3 p-4'}>
        <h2 className="font-semibold">Participações</h2>
        <p className="text-sm">{total} resultado(s)</p>
        {!results.length && <div className="grid gap-2 text-sm">
          <p>Nenhuma participação encontrada. Ajuste a pesquisa ou cadastre uma candidatura.</p>
          <Link href="/contacts/new?mode=application" className="underline">Cadastrar candidatura</Link>
        </div>}
        {results.map(row => <Link key={row.id} href={address(page, row.id) + '#mensagens'} aria-current={selected?.id === row.id ? 'page' : undefined}
          className="block break-words rounded-field border border-line p-2 text-sm aria-[current=page]:border-brand">
          <strong>{row.contact.name}</strong><br />{row.posting?.orgId === orgId ? row.posting.title : 'Sem vaga'}
        </Link>)}
        <nav className="flex flex-wrap gap-3 text-sm" aria-label="Páginas das participações">
          {page > 1 && <Link className="underline" href={address(page - 1, selectedId)}>Página anterior</Link>}
          {page * pageSize < total && page < 10_000 && <Link className="underline" href={address(page + 1, selectedId)}>Próxima página</Link>}
        </nav>
      </section>
      <section id="mensagens" className={surface + ' grid content-start gap-4 p-4'}>
        {selected ? <>
          <h2 className="break-words font-semibold">{selected.contact.name}</h2>
          <Link className="text-sm underline" href={'/candidates/' + selected.id}>Abrir ficha da seleção</Link>
          <WhatsappComposer key={selected.id + '-whatsapp'} opportunityId={selected.id} name={selected.contact.name} job={job?.title ?? 'processo seletivo'}
            brand={org?.name ?? 'RGA Consultoria de RH'} phones={[readCareerProfile(selected.contact.careerProfile).whatsapp ?? '', ...selected.contact.phones]}
            status={selected.status} approved={approvedForMessage(selected.status, job?.clientCompanyId, selected.recruitingAssessment?.clientFeedback)}
            templates={readWhatsappTemplates(org?.whatsappTemplates)}
            nextInterview={interview ? { at: date(interview.startAt) + ' (horário de Brasília)', location: interview.location ?? '' } : undefined} />
          <details>
            <summary className="cursor-pointer">Envios informados de WhatsApp</summary>
            <ul className="mt-2 grid gap-1 text-sm">{messages.map(item => {
              const name = (item.payload as { template?: keyof typeof messageKinds } | null)?.template;
              return <li key={item.id}>{date(item.occurredAt)} · {name && Object.hasOwn(messageKinds, name) ? messageKinds[name] : 'Envio registrado'}</li>;
            })}</ul>
            {!messages.length && <p className="mt-2 text-sm">Nenhum envio informado para esta participação.</p>}
          </details>
          <EmailSection key={selected.id + '-email'} opportunityId={selected.id} toEmail={selected.contact.emails[0] ?? null}
            templates={templates.map(template => ({ ...template, ...localizedEmailTemplate(template) }))}
            emails={emails.map(email => ({ ...email, scheduledAt: email.scheduledAt?.toISOString() ?? null,
              sentAt: email.sentAt?.toISOString() ?? null, automated: !email.senderId }))} />
        </> : <p>{selectedId ? 'Participação indisponível.' : 'Selecione uma participação para consultar e preparar mensagens.'}</p>}
      </section>
    </div>
  </div>;
}
