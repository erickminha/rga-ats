import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { btnPrimary, btnTonal, inputClass } from '@/components/form-controls';
import { MiningCandidates } from '@/components/mining-candidates';
import { TalentReuseForm } from '@/components/talent-search-controls';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/session';
import { firstParams, type SearchParams } from '@/lib/utils';
import { cleanCriteria } from '@/lib/match-criteria';
import { publicPostingText } from '@/lib/public-careers';
import { cleanMiningRequirements, hasProtectedCriterion, parseMiningQuestion } from '@/lib/assistant-search';
import { statesBR } from '@/lib/talent-profile';
import { mineProfessionalProfiles } from '@/server/rga-assistant';

const path = '/contacts/mineracao';

export default async function MiningPage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await requireSession();
  const params = await firstParams(searchParams);
  const question = (params.q ?? '').slice(0, 1000);
  const where = { orgId: ctx.orgId, state: { not: 'CLOSED' as const } };
  const [posting, available] = await Promise.all([
    params.posting ? db.posting.findFirst({ where: { ...where, id: params.posting }, select: {
      id: true, title: true, content: true, matchCriteria: true, location: true, workplaceType: true,
    } }) : null,
    db.posting.findMany({ where, orderBy: { title: 'asc' }, select: { id: true, title: true } }),
  ]);
  if (params.posting && !posting) notFound();
  const location = (posting?.workplaceType === 'REMOTE' ? '' : posting?.location ?? '').split(/[,/–-]/).map(v => v.trim()).filter(Boolean);
  const last = location.at(-1)?.toUpperCase() ?? '';
  const state = statesBR.find(uf => uf === last);
  const roleText = publicPostingText(posting?.content);
  const postingCriteria = cleanMiningRequirements([
    ...cleanCriteria(posting?.matchCriteria).map(c => c.label),
    ...roleText.requirements,
    ...roleText.description.split(/\r?\n|[.;](?=\s)/).filter(v => v.trim().length >= 8 && v.trim().length <= 150),
  ]);
  const natural = question && !hasProtectedCriterion(question) ? parseMiningQuestion(question) : null;
  const defaults = natural ?? {
    requirements: postingCriteria.length ? postingCriteria : cleanMiningRequirements(posting ? [posting.title] : []),
    city: location[0] && location[0] !== state ? location[0] : '',
    states: state ? [state] : [],
  };
  const requirements = params.requirements?.slice(0, 1600).split(/\r?\n/) ?? defaults.requirements;
  const city = params.city?.slice(0, 100) ?? defaults.city;
  const states = params.uf === undefined ? defaults.states : params.uf ? [params.uf] : [];
  const result = params.run === 'yes' ? await mineProfessionalProfiles(ctx, { requirements, city, states },
    Number(params.page), params.groq === 'yes') : null;
  const ids = result?.candidates.map(person => person.id) ?? [];
  const [stages, links] = posting && ids.length ? await Promise.all([
    db.stage.findMany({ where: { orgId: ctx.orgId, type: { not: 'HIRED' }, disabled: false,
      postingExclusions: { none: { postingId: posting.id } } }, orderBy: { order: 'asc' }, select: { id: true, name: true } }),
    db.opportunity.findMany({ where: { orgId: ctx.orgId, postingId: posting.id, contactId: { in: ids } }, select: { contactId: true } }),
  ]) : [[], []];
  const linked = posting ? new Set(links.map(link => link.contactId)) : undefined;
  const href = (page: number) => path + '?' + new URLSearchParams({
    ...(posting ? { posting: posting.id } : {}), requirements: requirements.join('\n'), city, uf: states[0] ?? '',
    run: 'yes', page: String(page), ...(params.groq === 'yes' ? { groq: 'yes' } : {}),
  });

  return <main className="mx-auto grid max-w-5xl gap-5 px-4 pb-12 md:px-6">
    <PageHeader title="Mineração de talentos" subtitle={posting ? posting.title : 'Confira os requisitos e as evidências antes de selecionar profissionais.'} />
    <nav className="flex flex-wrap gap-3 text-sm">
      <Link className="underline" href={'/contacts/busca' + (posting ? '?posting=' + posting.id : '')}>Busca convencional</Link>
      {posting && <Link className="underline" href={'/postings/' + posting.id}>Voltar para a vaga</Link>}
    </nav>
    <form action={path} className="rga-card grid gap-3 p-4">
      {posting && <input type="hidden" name="posting" value={posting.id} />}
      <label className="grid gap-1">Descreva o profissional que procura
        <input className={inputClass} name="q" maxLength={1000} defaultValue={question}
          placeholder="Ex.: candidatos em Manaus com experiência em estoque, inventário e CNH B" />
      </label>
      <button className={btnTonal}>Interpretar consulta</button>
      {question && hasProtectedCriterion(question) && <p role="alert">Use apenas requisitos profissionais e a localidade da vaga.</p>}
    </form>
    <form action={path} className="rga-card grid gap-3 p-4">
      <h2 className="font-semibold">Critérios da busca</h2>
      <label className="grid gap-1">Vaga de destino
        <select className={inputClass} name="posting" defaultValue={posting?.id ?? ''}>
          <option value="">Pesquisar sem vincular a uma vaga</option>
          {available.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}
        </select>
      </label>
      <label className="grid gap-1">Requisitos, um por linha
        <textarea className={inputClass} name="requirements" rows={5} maxLength={1600} defaultValue={requirements.join('\n')} />
      </label>
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <label className="grid gap-1">Cidade <input className={inputClass} name="city" maxLength={100} defaultValue={city} /></label>
        <label className="grid gap-1">UF <select className={inputClass} name="uf" defaultValue={states[0] ?? ''}>
          <option value="">Todas</option>{statesBR.map(uf => <option key={uf}>{uf}</option>)}
        </select></label>
      </div>
      <label><input type="checkbox" name="groq" value="yes" defaultChecked={params.groq === 'yes'} /> Usar Groq para interpretar trechos da pré-seleção</label>
      <button className={btnPrimary} name="run" value="yes">Buscar evidências</button>
    </form>
    {result && <section className="grid gap-3" aria-label="Resultados da mineração">
      {result.message && <p role="status">{result.message}</p>}
      {posting && ids.length ? <TalentReuseForm postingId={posting.id} stages={stages}>
        <MiningCandidates result={result} linked={linked} />
      </TalentReuseForm> : <MiningCandidates result={result} />}
      {(result.page > 1 || result.next) && <nav className="flex flex-wrap gap-4 text-sm" aria-label="Páginas de resultados">
        {result.page > 1 && <Link className="underline" href={href(result.page - 1)} prefetch={false}>Página anterior</Link>}
        <span>Página {result.page}</span>
        {result.next && <Link className="underline" href={href(result.page + 1)} prefetch={false}>Próxima página</Link>}
      </nav>}
    </section>}
  </main>;
}
