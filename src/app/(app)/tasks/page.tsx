import Link from 'next/link';
import { loadTasksPage } from '@/app/(app)/page-loaders';
import { PageHeader } from '@/components/page-header';
import { CandidateLink } from '@/components/candidate-link';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/session';
import { operationalConditions } from '@/server/operational-pipeline';
import { TasksScreen } from './screen';

export const metadata = { title: 'Operação & Pendências' };
type Params = { aba?: string; situacao?: string; responsavel?: string; busca?: string; pagina?: string };
const tabs = [
  ['tarefas', 'Tarefas', '/tasks'],
  ['atrasadas', 'Em atraso', '/tasks?situacao=overdue'],
  ['pareceres', 'Pareceres pendentes', '/tasks?aba=pareceres'],
  ['admissoes', 'Admissões', '/tasks?aba=admissoes'],
  ['garantias', 'Garantias', '/tasks?busca=garantia'],
] as const;

async function Participations({ tab, page }: { tab: 'pareceres' | 'admissoes'; page: number }) {
  const { orgId } = await requireSession();
  const conditions = operationalConditions(orgId, new Date(), [], [], []);
  const rows = await db.opportunity.findMany({
    where: {
      orgId,
      confidential: false,
      contact: { orgId, isAnonymized: false, retentionHold: false },
      AND: [
        tab === 'pareceres' ? conditions.opinion : conditions.hired,
        { OR: [{ postingId: null }, { posting: { orgId } }] },
      ],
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
        {page > 1 && <Link href={`/tasks?aba=${tab}&pagina=${page - 1}`}>Anterior</Link>}
        {rows.length > 50 && <Link href={`/tasks?aba=${tab}&pagina=${page + 1}`}>Próxima</Link>}
      </div>
    </section>
  );
}

export default async function TasksPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const tab =
    params.aba === 'pareceres' || params.aba === 'admissoes'
      ? params.aba
      : params.busca === 'garantia'
        ? 'garantias'
        : params.situacao === 'overdue'
          ? 'atrasadas'
          : 'tarefas';
  const page = Math.min(10000, Math.max(1, parseInt(params.pagina ?? '', 10) || 1));
  return (
    <>
      <PageHeader title={metadata.title} />
      <nav aria-label="Pendências" className="mx-4 flex flex-wrap gap-2 sm:mx-6">
        {tabs.map(([key, label, href]) => (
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
      {tab === 'pareceres' || tab === 'admissoes' ? (
        <Participations tab={tab} page={page} />
      ) : (
        <TasksScreen data={await loadTasksPage(params)} />
      )}
    </>
  );
}
