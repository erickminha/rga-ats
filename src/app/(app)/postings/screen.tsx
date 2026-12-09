import Link from 'next/link';
import { Briefcase, Eye, Plus, Search } from 'lucide-react';
import type { loadPostingsPage } from '@/app/(app)/page-loaders';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { PostingStateBadge, PostingStateMenu, PostingStateScope } from '@/components/posting-state-menu';
import { RequisitionsManager } from '@/components/requisitions-manager';
import { RequisitionLink } from '@/components/requisition-link';
import { btnPrimary, inputClass, noAutofill } from '@/components/form-controls';
import { buttonClass } from '@/components/ui/button';
import { Segmented } from '@/components/ui/primitives';

const COMMITMENT_LABELS: Record<string, string> = {
  FULL_TIME: 'Tempo integral',
  PART_TIME: 'Meio período',
  CONTRACT: 'Contrato',
  INTERNSHIP: 'Estágio',
};

const WORKPLACE_LABELS: Record<string, string> = {
  ONSITE: 'Presencial',
  HYBRID: 'Híbrida',
  REMOTE: 'Remota',
};

const VISIBILITY = [
  { key: '', label: 'Todas', tone: 'neutral' },
  { key: 'active', label: 'Publicadas e internas' },
  { key: 'DRAFT', label: 'Rascunhos', tone: 'neutral' },
  { key: 'PENDING_APPROVAL', label: 'Aguardando aprovação', tone: 'caution' },
  { key: 'PUBLISHED', label: 'Externa', tone: 'positive' },
  { key: 'INTERNAL', label: 'Somente interna', tone: 'info' },
] as const;

export function PostingsScreen({ data }: { data: Awaited<ReturnType<typeof loadPostingsPage>> }) {
  const href = (over: Record<string, string>) => {
    const params = new URLSearchParams();
    const merged = {
      status: data.archived ? "archived" : '',
      state: data.stateFilter,
      q: data.q,
      client: data.client,
      ...over,
    };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    return qs ? `/postings?${qs}` : '/postings';
  };


  return (
    <div className="t-reveal flex h-screen flex-col">
      <PageHeader
        title="Vagas"
        subtitle="Crie e gerencie as vagas do recrutamento"
        actions={data.canEditPostings ? (
          <Link href="/postings/new" className={btnPrimary}>
            <Plus /> Criar vaga
          </Link>
        ) : undefined}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto px-6 pb-6 pt-4">
        <div className="mb-4 grid gap-3">
          <Segmented
            size="sm"
            value={data.archived ? 'archived' : 'active'}
            items={[
              { value: 'active', label: 'Em andamento', href: href({ status: '', state: '' }) },
              { value: 'archived', label: 'Encerradas', href: href({ status: 'archived', state: '' }) },
            ]}
          />
          <form method="get" action="/postings" className="flex flex-wrap items-end gap-3">
            {data.archived && <input type="hidden" name="status" value="archived" />}
            <label className="grid min-w-40 flex-1 gap-1 text-sm">
              Buscar vagas
              <input {...noAutofill} type="search" name="q" maxLength={120} defaultValue={data.q} placeholder="Cargo ou localidade" className={inputClass} />
            </label>
            {data.clientOptions.length > 0 || data.client ? <label className="grid gap-1 text-sm">
              Empresa
              <select name="client" defaultValue={data.client} className={inputClass}>
                <option value="">Todas</option>
                {data.client && !data.clientOptions.some(([id]) => id === data.client) && <option value={data.client}>Empresa sem vagas visíveis</option>}
                {data.clientOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label> : null}
            {!data.archived && <label className="grid gap-1 text-sm">
              Situação
              <select name="state" defaultValue={data.stateFilter} className={inputClass}>
                {VISIBILITY.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>}
            <button type="submit" className={buttonClass({ variant: 'secondary' })}><Search /> Filtrar</button>
            {(data.q || data.client || data.stateFilter) && <Link href={href({ q: '', client: '', state: '' })} className={buttonClass({ variant: 'ghost' })}>Limpar filtros</Link>}
          </form>
        </div>

        {data.rows.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={data.q || data.client || data.stateFilter ? 'Nenhuma vaga corresponde aos filtros' : data.archived ? 'Nenhuma vaga encerrada' : 'Nenhuma vaga em andamento'}
            description={data.q || data.client || data.stateFilter ? 'Altere ou limpe os filtros para ampliar a lista.' : 'As vagas aparecem aqui conforme forem cadastradas ou encerradas.'}
          />
        ) : (
          <section aria-label="Vagas encontradas">
            <p className="mb-2 text-sm text-ink-2">{data.rows.length.toLocaleString('pt-BR')} {data.rows.length === 1 ? 'vaga' : 'vagas'}</p>
            <ul className="divide-y divide-line rounded-card bg-surface">
              {data.rows.map((posting) => (
                <PostingStateScope key={posting.id} postingId={posting.id} state={posting.state} isAdmin={data.isAdmin}
                  requireApproval={data.org?.requirePostingApproval ?? false}>
                  <li className="grid gap-2 p-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
                    <div className="min-w-0">
                      <Link href={{ pathname: '/postings/' + posting.id, query: { retorno: href({}) } }}
                        className="inline-flex min-h-10 items-center break-words font-semibold text-ink hover:underline">{posting.title}</Link>
                      <p className="break-words text-sm text-ink-2">{[posting.orgLabel, posting.location, WORKPLACE_LABELS[posting.workplaceType], COMMITMENT_LABELS[posting.commitment]].filter(Boolean).join(' · ')}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <PostingStateBadge />
                      <Link href={{ pathname: '/pipeline', query: { posting: posting.id, view: posting.state === 'CLOSED' ? undefined : 'kanban', status: posting.state === 'CLOSED' ? 'archived' : undefined } }}
                        className={buttonClass({ variant: 'secondary', size: 'sm' })} aria-label={'Abrir funil de ' + posting.title}>Funil</Link>
                      {posting.state === 'PUBLISHED' && data.org?.slug && <a href={`/careers/${data.org.slug}/${posting.slug}`}
                        target="_blank" rel="noreferrer" className={buttonClass({ variant: 'ghost', size: 'sm' })}><Eye /> Página pública</a>}
                      {data.canEditPostings && <>
                        <RequisitionLink postingId={posting.id} requisitionId={posting.requisitionId} requisitions={data.openReqs} />
                        <PostingStateMenu />
                      </>}
                    </div>
                  </li>
                </PostingStateScope>
              ))}
            </ul>
          </section>
        )}

        <details className="mt-5 rounded-card border border-line bg-surface px-3 py-2.5">
          <summary className="cursor-pointer font-medium text-sm">Requisições ({data.requisitions.length})</summary>
          <RequisitionsManager requisitions={data.requisitions} />
        </details>
        <div className="pb-8" />
      </div>
    </div>
  );
}
