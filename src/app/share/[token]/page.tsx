import { opinionFields } from '@/lib/i18n/pt-BR/assessment';
import { appLocale } from '@/lib/i18n';
import { notFound } from 'next/navigation';
import { PoweredBySource } from '@/components/powered-by';
import { db } from '@/lib/db';
import { readShortlistShare, resolveShare, shareableOpportunity, shareablePosting } from '@/server/share-links';
import { ensureSamplePresentation, SAMPLE_PRESENTATION_CODE } from '@/server/sample-boards';

/** Share links are for the people they're sent to, never search results. */
export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' };
import { CandidatePresentation } from '@/components/candidate-presentation';
import { sectionLabel } from '@/components/form-controls';
import { DitherBar } from '@/components/ui/dither';

/**
 * Client-facing hiring update — public via signed link, deliberately
 * shallow: pipeline shape and candidate progress only. Nothing internal
 * crosses this boundary (no notes, scorecards, emails, comp, sources,
 * origins, or team identities). Same data philosophy as Reports, scoped
 * to what a client of the hiring process should see.
 */
export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (token === SAMPLE_PRESENTATION_CODE) await ensureSamplePresentation();
  const payload = await resolveShare(token);
  if (!payload) notFound();

  const org = await db.organization.findUnique({ where: { id: payload.orgId } });
  if (!org) notFound();

  if (payload.scope === 'shortlist') {
    const presentation = await readShortlistShare(payload);
    if (!presentation) notFound();
    return <main className="mx-auto max-w-3xl px-5 py-10">
      <p className={sectionLabel}>{org.name} · Apresentação de finalistas</p>
      <h1 className="my-3 text-2xl font-semibold">{presentation.title}</h1>
      {presentation.finalists.length === 0 && <p>Nenhum finalista está disponível para consulta.</p>}
      <div className="grid gap-3">
        {presentation.finalists.map((person) => <article key={person.id} className="rounded-card bg-surface p-4">
          <h2 className="font-semibold">{person.name}</h2>
          {person.headline && <p>{person.headline}</p>}
          {person.opinionPdf && <p><a className="underline" href={`/share/documento/${person.id}/parecer`}>Visualizar parecer em PDF</a></p>}
          {person.resumeId && <p><a className="underline" href={`/share/documento/${person.id}/curriculo`}>Baixar currículo autorizado</a></p>}
          {person.discId && <p><a className="underline" href={`/share/documento/${person.id}/disc`}>Baixar relatório DISC autorizado</a></p>}
          {person.opinion && Object.entries(person.opinion).map(([key, value]) => value && <div className="mt-3" key={key}>
            <h3 className="text-sm font-medium">{opinionFields[key as keyof typeof opinionFields]}</h3>
            <p className="whitespace-pre-wrap text-sm">{value}</p>
          </div>)}
        </article>)}
      </div>
      <PoweredBySource className="mt-8" />
    </main>;
  }

  if (payload.scope === 'candidate') {
    return (
      <>
        <CandidatePresentation orgId={org.id} opportunityId={payload.id} />
        <footer className="mx-auto flex max-w-3xl justify-center px-6 pb-8">
          <PoweredBySource />
        </footer>
      </>
    );
  }

  if (payload.scope === 'client' && !await db.clientCompany.findFirst({
    where: { id: payload.id, orgId: org.id, active: true }, select: { id: true },
  })) notFound();

  const postingWhere =
    payload.scope === 'posting' ? { id: payload.id } : { clientCompanyId: payload.id };
  const postings = await db.posting.findMany({
    where: { orgId: org.id, ...shareablePosting, ...postingWhere },
    include: { clientCompany: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  if (!postings.length) notFound();

  const clientName = payload.scope === 'client' ? postings[0].clientCompany?.name : null;
  const postingIds = postings.map((p) => p.id);

  const [stages, opportunities] = await Promise.all([
    db.stage.findMany({ where: { orgId: org.id }, orderBy: { order: 'asc' } }),
    db.opportunity.findMany({
      where: { ...shareableOpportunity(org.id), postingId: { in: postingIds } },
      include: {
        stage: { select: { name: true, order: true } },
        posting: { select: { title: true } },
        interviews: { select: { state: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const active = opportunities.filter((o) => o.status === 'ACTIVE');
  const hired = opportunities.filter((o) => o.status === 'HIRED');
  const interviewsDone = opportunities.reduce(
    (sum, o) => sum + o.interviews.filter((iv) => iv.state === 'COMPLETED').length,
    0,
  );
  const byStage = stages
    .map((s) => ({ name: s.name, count: active.filter((o) => o.stage.name === s.name).length }))
    .filter((s) => s.count > 0);
  const stageMax = Math.max(...byStage.map((s) => s.count), 1);

  const byPosting = new Map<string, { active: number; hired: number }>();
  for (const opportunity of opportunities) {
    if (!opportunity.postingId) continue;
    const counts = byPosting.get(opportunity.postingId) ?? { active: 0, hired: 0 };
    if (opportunity.status === 'ACTIVE') counts.active++;
    if (opportunity.status === 'HIRED') counts.hired++;
    byPosting.set(opportunity.postingId, counts);
  }

  const stats = [
    { label: 'Candidatos', value: opportunities.length },
    { label: 'Em processo', value: active.length },
    { label: 'Entrevistas concluídas', value: interviewsDone },
    { label: 'Contratados', value: hired.length },
  ];

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <p className={sectionLabel}>{org.name} · Acompanhamento de vagas</p>
      <h1 className="mt-2 text-3xl">{clientName ?? postings[0].title}</h1>
      <p className="mt-2 text-sm text-ink-2">
        {postings.length > 1 ? `${postings.length} vagas abertas · ` : ''}
        Atualizado em {new Date().toLocaleDateString(appLocale, { month: 'long', day: 'numeric', year: 'numeric' })}
      </p>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-card bg-surface p-4">
            <p className="text-2xl tabular-nums">{s.value}</p>
            <p className="mt-1 text-xs text-ink-2">{s.label}</p>
          </div>
        ))}
      </div>

      {payload.scope === 'client' ? (
        <section className="mt-8 rounded-card bg-surface p-5">
          <h2 className={sectionLabel}>Vagas acompanhadas</h2>
          <ul className="mt-3 divide-y divide-line">
            {postings.map((posting) => {
              const counts = byPosting.get(posting.id);
              return <li key={posting.id} className="flex flex-wrap justify-between gap-1 py-2 text-sm">
                <span className="min-w-0 break-words font-medium">{posting.title}</span>
                <span className="text-ink-2">{counts?.active ?? 0} em processo · {counts?.hired ?? 0} contratado(s)</span>
              </li>;
            })}
          </ul>
        </section>
      ) : null}

      {byStage.length ? (
        <section className="mt-8 rounded-card bg-surface p-5">
          <h2 className={`mb-4 ${sectionLabel}`}>Funil ativo</h2>
          <div className="flex flex-col gap-3">
            {byStage.map((s) => (
              <div key={s.name} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] sm:grid-cols-[140px_1fr_32px] items-center gap-3">
                <span className="truncate text-sm">{s.name}</span>
                <DitherBar value={s.count} max={stageMax} label={`${s.name}: ${s.count}`} />
                <span className="text-right text-xs tabular-nums text-ink-2">{s.count}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}



      <div className="mt-8 flex justify-center">
        <PoweredBySource />
      </div>
    </div>
  );
}
