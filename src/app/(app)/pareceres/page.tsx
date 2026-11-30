import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { btnTonal, inputClass, surface } from '@/components/form-controls';
import { canManageRecruiting, requireSession } from '@/lib/session';
import { listProfessionalOpinions, opinionStatuses } from '@/server/professional-opinion';

export const metadata = { title: 'Central de pareceres' };

type Params = { busca?: string; vaga?: string; empresa?: string; responsavel?: string; situacao?: string; pagina?: string };
const date = (value: Date) => value.toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
});

export default async function OpinionsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const ctx = await requireSession();
  if (!canManageRecruiting(ctx)) notFound();
  const params = await searchParams;
  const query = typeof params.busca === 'string' ? params.busca.trim().slice(0, 120) : '';
  const status: keyof typeof opinionStatuses | '' = typeof params.situacao === 'string' && Object.hasOwn(opinionStatuses, params.situacao)
    ? params.situacao as keyof typeof opinionStatuses : '';
  const requestedPage = Number(params.pagina ?? 1);
  const page = Number.isSafeInteger(requestedPage) ? Math.min(200, Math.max(1, requestedPage)) : 1;
  const validId = (value?: string) => typeof value === 'string' ? value.slice(0, 100) : '';
  const filters = { query, status, page, postingId: validId(params.vaga), clientId: validId(params.empresa), ownerId: validId(params.responsavel) };
  const { rows, total, pending, pageSize, postings, clients, owners, history } = await listProfessionalOpinions(ctx, filters);
  const address = (update: Params) => {
    const values = new URLSearchParams(
      Object.entries({ busca: query, situacao: status, vaga: filters.postingId, empresa: filters.clientId,
        responsavel: filters.ownerId, pagina: String(page), ...update }).filter((entry): entry is [string, string] => !!entry[1]),
    );
    return '/pareceres?' + values;
  };
  return <div className="grid gap-4 p-5">
    <PageHeader title="Central de pareceres" subtitle="Acompanhe finalistas, revise versões e consulte os envios ao cliente." />
    <div className="flex flex-wrap items-center gap-4">
      <Link className="underline" href={address({ situacao: '', pagina: '1' })}>Todos os pareceres</Link>
      <Link className="underline" href={address({ situacao: 'pendente', pagina: '1' })}>{pending} pendente(s) de emissão</Link>
    </div>
    <form className={`${surface} grid items-end gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6`}>
      <label className="grid gap-1 text-sm">Pesquisar por candidato, vaga ou empresa
        <input name="busca" defaultValue={query} maxLength={120} className={inputClass} />
      </label>
      <label className="grid gap-1 text-sm">Empresa<select name="empresa" defaultValue={filters.clientId} className={inputClass}>
        <option value="">Todas</option>{clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Vaga<select name="vaga" defaultValue={filters.postingId} className={inputClass}>
        <option value="">Todas</option>{postings.map(job => <option key={job.id} value={job.id}>{job.title}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Responsável<select name="responsavel" defaultValue={filters.ownerId} className={inputClass}>
        <option value="">Todos</option>{owners.map(owner => <option key={owner.id} value={owner.id}>{owner.name}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Situação<select name="situacao" defaultValue={status} className={inputClass}>
        <option value="">Todas</option>{Object.entries(opinionStatuses).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <button className={btnTonal}>Filtrar</button>
    </form>
    <p className="text-sm">{total} seleção(ões) encontrada(s)</p>
    {!rows.length && <div className={`${surface} grid gap-2 p-4`}>
      <p>Quando uma participação chegar a Finalistas ou receber um rascunho de parecer, ela aparecerá nesta central.</p>
      <Link className="underline" href="/pipeline">Abrir funil de recrutamento</Link>
    </div>}
    <ul className="grid gap-3">
      {rows.map(row => {
        const assessment = row.recruitingAssessment;
        const version = assessment?.opinionVersions[0];
        const sends = history.get(row.id) ?? [];
        const label = assessment?.opinionFinalizedAt ? 'Emitido' : assessment?.opinionDraftAt ? 'Rascunho' : 'Aguardando parecer';
        return <li key={row.id} className={`${surface} grid gap-2 p-4`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="break-words font-semibold">{row.contact.name}</h2>
            <span className="text-sm">{label}</span>
          </div>
          <p className="text-sm">{[row.posting?.title, row.posting?.clientCompany?.name, row.owner?.name ?? row.posting?.owner?.name].filter(Boolean).join(' · ')}</p>
          {version && <p className="text-sm">Versão {version.version} · {date(version.issuedAt)}</p>}
          <div className="flex flex-wrap gap-3 text-sm">
            <Link className="underline" href={'/candidates/' + row.id + '?secao=parecer#parecer'}>{assessment?.opinionDraftAt ? 'Revisar e emitir' : 'Preparar parecer'}</Link>
            {version && <a className="underline" href={'/api/pareceres/' + row.id + '/' + version.version} target="_blank" rel="noreferrer">Abrir PDF emitido</a>}
            {row.posting && <Link className="underline" href={'/postings/' + row.posting.id}>Abrir vaga e apresentação</Link>}
          </div>
          {sends.length ? <details className="text-sm">
            <summary className="cursor-pointer">Histórico de envio ao cliente ({sends.length})</summary>
            <ul className="mt-2 grid gap-1">
              {sends.map(item => <li key={item.id}>{date(item.sentAt)} · {item.channel} · {item.revokedAt ? 'Link revogado' : 'Envio confirmado'}</li>)}
            </ul>
          </details> : <p className="text-sm">Nenhum envio de parecer confirmado.</p>}
        </li>;
      })}
    </ul>
    <nav className="flex flex-wrap gap-4 text-sm" aria-label="Páginas dos pareceres">
      {page > 1 && <Link className="underline" href={address({ pagina: String(page - 1) })}>Página anterior</Link>}
      {page * pageSize < total && page < 200 && <Link className="underline" href={address({ pagina: String(page + 1) })}>Próxima página</Link>}
    </nav>
  </div>;
}
