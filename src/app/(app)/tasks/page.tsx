import { FinanceView } from './finance';
import { AdmissionBillingControls } from '@/components/admission-billing-controls';
import { billingRows, billingLabels, type BillingStatus } from '@/server/admission-billing';
import { canViewClientCompanies } from '@/server/client-companies';
import { taskDay, taskDate, taskDateLabel } from '@/lib/task-dates';
import { admissionScope, replaceHire, sendAdmission } from '@/server/admissions';
import { btnPrimary, surface } from '@/components/form-controls';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import Link from 'next/link';
import { loadTasksPage } from '@/app/(app)/page-loaders';
import { PageHeader } from '@/components/page-header';
import { CandidateLink } from '@/components/candidate-link';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/session';
import { operationalConditions } from '@/server/operational-pipeline';
import { TasksScreen } from './screen';

export const metadata = { title: 'Operação & Pendências' };
type Params = {
  vence?: string;
  envio?: string;
  aba?: string;
  situacao?: string;
  responsavel?: string;
  busca?: string;
  pagina?: string;
  periodo?: string;
  status?: string;
};
const tabs = [
  ['tarefas', 'Tarefas', '/tasks'],
  ['atrasadas', 'Em atraso', '/tasks?situacao=overdue'],
  ['pareceres', 'Pareceres pendentes', '/tasks?aba=pareceres'],
  ['admissoes', 'Admissões', '/tasks?aba=admissoes'],
  ['garantias', 'Garantias', '/tasks?aba=garantias'],
  ['financeiro', 'Financeiro', '/tasks?aba=financeiro'],
] as const;

async function Participations({ page }: { page: number }) {
  const { orgId } = await requireSession();
  const conditions = operationalConditions(orgId, new Date(), [], [], []);
  const rows = await db.opportunity.findMany({
    where: {
      orgId,
      confidential: false,
      contact: { orgId, isAnonymized: false, retentionHold: false },
      AND: [conditions.opinion, { OR: [{ postingId: null }, { posting: { orgId } }] }],
    },
    select: { id: true, contact: { select: { name: true } }, posting: { select: { title: true } } },
    orderBy: [{ stageChangedAt: 'desc' }, { id: 'asc' }],
    skip: (page - 1) * 50,
    take: 51,
  });
  return (
    <section className="m-4 max-w-5xl rounded-xl border border-line bg-surface p-4 sm:m-6">
      {!rows.length && <p>Nenhuma participação nesta visão.</p>}
      {rows.slice(0, 50).map((row) => (
        <CandidateLink
          key={row.id}
          id={row.id}
          className="flex flex-wrap justify-between gap-2 border-b border-line py-3 text-sm hover:underline"
        >
          <strong>{row.contact.name}</strong>
          {row.posting?.title}
        </CandidateLink>
      ))}
      <div className="mt-3 flex gap-4 text-sm">
        {page > 1 && <Link href={`/tasks?aba=pareceres&pagina=${page - 1}`}>Anterior</Link>}
        {rows.length > 50 && <Link href={`/tasks?aba=pareceres&pagina=${page + 1}`}>Próxima</Link>}
      </div>
    </section>
  );
}

async function replace(id: string) {
  'use server';
  const postingId = await replaceHire(await requireSession(), id);
  revalidatePath('/postings');
  revalidatePath('/tasks');
  redirect('/postings/' + postingId);
}

async function resend(id: string) {
  'use server';
  const ok = await sendAdmission(await requireSession(), id);
  revalidatePath('/tasks');
  redirect('/tasks?aba=admissoes&envio=' + (ok ? 'ok' : 'erro'));
}

const money = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateLabel = (date: Date) => taskDateLabel(date.toISOString());
function upcoming(today: Date) {
  return { replacement: null, guaranteeUntil: { gte: today, lte: new Date(+today + 7 * 86400000) } };
}
async function AdmissionList({ guarantees, page, soon }: { guarantees: boolean; page: number; soon: boolean }) {
  const ctx = await requireSession();
  const { orgId } = ctx;
  const today = taskDate(taskDay());
  const rows = await db.opportunity.findMany({
    where: {
      orgId,
      status: 'HIRED',
      confidential: false,
      contact: { orgId, isAnonymized: false, retentionHold: false },
      OR: [{ postingId: null }, { posting: { orgId } }],
      ...(guarantees
        ? {
            admissions: {
              some: { orgId, cancelledAt: null, ...(soon ? upcoming(today) : { guaranteeUntil: { not: null } }) },
            },
          }
        : {}),
    },
    select: {
      contact: { select: { name: true } },
      id: true,
      posting: { select: { title: true, clientCompanyId: true } },
      admissions: {
        where: { orgId, cancelledAt: null },
        take: 1,
        include: {
          documents: { where: { orgId, deletePendingAt: null }, select: { documentKind: true, id: true } },
          replacement: { select: { id: true, orgId: true } },
        },
      },
    },
    orderBy: [{ hiredAt: 'desc' }, { id: 'asc' }],
    skip: (page - 1) * 50,
    take: 51,
  });
  const companies = await db.clientCompany.findMany({
    where: {
      orgId,
      id: { in: rows.flatMap((r) => (r.admissions[0]?.clientId ? [r.admissions[0].clientId] : [])) },
    },
    select: { id: true, name: true, active: true },
  });
  const financeRows = !guarantees && await canViewClientCompanies(ctx) ? await billingRows(ctx, { ids: rows.slice(0, 50).flatMap(r => r.admissions[0] ? [r.admissions[0].id] : []) }) : [];
  const billingById = new Map(financeRows.map(row => [row.id, row]));
  const tab = guarantees ? (soon ? 'garantias&vence=7' : 'garantias') : 'admissoes';
  return (
    <section className="m-4 grid max-w-5xl gap-3 sm:m-6">
      {!rows.length && <p>Nenhum registro nesta visão.</p>}
      {rows.slice(0, 50).map((row) => {
        const item = row.admissions[0];
        const client = companies.find((c) => c.id === item?.clientId);
        const billing = item ? billingById.get(item.id) : undefined;
        return (
          <article key={row.id} className={surface + ' grid gap-2 p-4 text-sm'}>
            <CandidateLink id={row.id} className="font-semibold underline">
              {row.contact.name}
            </CandidateLink>
            <p>{[client?.name, row.posting?.title].filter(Boolean).join(' · ')}</p>
            {item ? (
              <>
                <p>
                  Admissão em {dateLabel(item.admittedAt)} ·{' '}
                  {item.guaranteeUntil
                    ? 'Garantia até ' + dateLabel(item.guaranteeUntil)
                    : 'Garantia sem prazo cadastrado'}
                </p>
                {!guarantees && (
                  <>
                    <p>
                      Remuneração {item.salaryCents != null ? money(item.salaryCents) : 'a confirmar'} ·{' '}
                      {billingLabels[item.receivableStatus as BillingStatus] ?? 'Estado desconhecido'}
                      {billing && ' · ' + (item.receivableCents != null ? money(item.receivableCents) : 'Revisar contrato ou remuneração')}
                    </p>
                    {billing && <AdmissionBillingControls key={billing.id + ':' + billing.status + ':' + billing.amount} row={billing}/>}
                    <div className="flex flex-wrap gap-3">
                      {['identity', 'address'].map((kind) => {
                        const doc = item.documents.find((d) => d.documentKind === kind);
                        const title = kind === 'identity' ? 'Identidade' : 'Endereço';
                        return doc ? (
                          <a className="font-medium underline" key={kind} href={'/api/files/' + doc.id}>
                            {title} · PDF
                          </a>
                        ) : (
                          <span key={kind}>{title} pendente</span>
                        );
                      })}
                    </div>
                    {item.documents.length < 2 && (
                      <form action={resend.bind(null, item.id)}>
                        <button className="underline">
                          {item.sentAt ? 'Reenviar convite' : 'Envio pendente · Enviar convite'}
                        </button>
                      </form>
                    )}
                  </>
                )}
                {item.replacement?.orgId === orgId ? (
                  <Link className="underline" href={'/postings/' + item.replacement.id}>
                    Ver reposição
                  </Link>
                ) : (
                  item.guaranteeUntil &&
                  item.guaranteeUntil >= today &&
                  item.admittedAt <= today &&
                  client?.active &&
                  client.id === row.posting?.clientCompanyId && (
                    <form action={replace.bind(null, item.id)}>
                      <button className={btnPrimary}>Abrir reposição</button>
                    </form>
                  )
                )}
              </>
            ) : (
              <p>Contratação anterior ao registro admissional.</p>
            )}
          </article>
        );
      })}
      <div className="flex gap-3">
        {page > 1 && <Link href={`/tasks?aba=${tab}&pagina=${page - 1}`}>Anterior</Link>}
        {rows.length > 50 && <Link href={`/tasks?aba=${tab}&pagina=${page + 1}`}>Próxima</Link>}
      </div>
      {guarantees && soon && (
        <Link className="underline" href="/tasks?aba=garantias">
          Ver todas as garantias
        </Link>
      )}
      {guarantees && (
        <Link className="underline" href="/tasks?busca=garantia">
          Tarefas de garantia
        </Link>
      )}
    </section>
  );
}

export default async function TasksPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const ctx = await requireSession();
  const { orgId } = ctx;
  const showFinance = await canViewClientCompanies(ctx);
  const today = taskDate(taskDay());
  const expiring = await db.admission.count({ where: { ...admissionScope(orgId), ...upcoming(today) } });
  const tab =
    params.aba === 'pareceres' || params.aba === 'admissoes' || params.aba === 'financeiro'
      ? params.aba
      : params.aba === 'garantias'
        ? 'garantias'
        : params.situacao === 'overdue'
          ? 'atrasadas'
          : 'tarefas';
  const page = Math.min(10000, Math.max(1, parseInt(params.pagina ?? '', 10) || 1));
  return (
    <>
      <PageHeader title={metadata.title} />
      {expiring > 0 && (
        <Link
          className="mx-4 mb-3 block rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 sm:mx-6"
          href="/tasks?aba=garantias&vence=7"
        >
          {expiring} garantia(s) vencem nos próximos 7 dias · Ver garantias
        </Link>
      )}
      {params.envio && (
        <p role="status" className="m-4">
          {params.envio === 'ok'
            ? 'Convite enviado.'
            : 'Envio pendente. Confira o e-mail e a configuração de envio.'}
        </p>
      )}
      <nav aria-label="Pendências" className="mx-4 flex flex-wrap gap-2 sm:mx-6">
        {tabs.filter(([key]) => key !== 'financeiro' || showFinance).map(([key, label, href]) => (
          <Link
            key={key}
            href={href}
            aria-current={tab === key ? 'page' : undefined}
            className="rounded-lg border border-line px-3 py-2 text-sm font-medium aria-[current=page]:bg-brand aria-[current=page]:text-white"
          >
            {label}
          </Link>
        ))}
      </nav>
      {tab === 'financeiro' ? <FinanceView input={params} /> : tab === 'admissoes' || tab === 'garantias' ? (
        <AdmissionList soon={params.vence === '7'} guarantees={tab === 'garantias'} page={page} />
      ) : tab === 'pareceres' ? (
        <Participations page={page} />
      ) : (
        <TasksScreen data={await loadTasksPage(params)} />
      )}
    </>
  );
}
