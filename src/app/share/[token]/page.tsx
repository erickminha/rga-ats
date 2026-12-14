import { AcceptOpinion } from '@/components/accept-opinion';
import { opinionFields } from '@/lib/i18n/pt-BR/assessment';
import { dateBR } from '@/lib/i18n/pt-BR/recruiting';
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
import { BriefcaseBusiness, CalendarCheck2, ListChecks, UsersRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { SourceLockup } from '@/components/powered-by';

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
          {person.opinionPdf && (person.opinionPdf.acceptedAt ? <p>Parecer aceito.</p> : <AcceptOpinion id={person.id} version={person.opinionPdf.version} />)}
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
        interviews: { select: { state: true, startAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const finalists = payload.scope === 'client' ? await db.opportunity.findMany({
    where: { orgId: org.id, status: 'ACTIVE', confidential: false, finalistClientId: payload.id,
      postingId: { in: postingIds }, posting: { orgId: org.id, state: 'PUBLISHED', clientCompanyId: payload.id, clientCompany: { orgId: org.id, active: true } },
      contact: { orgId: org.id, isAnonymized: false, retentionHold: false } },
    select: { postingId: true, contact: { select: { name: true } } },
  }) : [];
  const active = opportunities.filter((o) => o.status === 'ACTIVE');
  const hired = opportunities.filter((o) => o.status === 'HIRED');
  const interviewsDone = opportunities.reduce(
    (sum, o) => sum + o.interviews.filter((iv) => iv.state === 'COMPLETED').length,
    0,
  );
  const byPosting = new Map<string, typeof opportunities>();
  const activeByStage = new Map<string, number>();
  for (const row of opportunities) {
    if (row.postingId) {
      const rows = byPosting.get(row.postingId) ?? [];
      rows.push(row);
      byPosting.set(row.postingId, rows);
    }
    if (row.status === 'ACTIVE') activeByStage.set(row.stageId, (activeByStage.get(row.stageId) ?? 0) + 1);
  }
  const byStage = stages
    .map((stage) => ({ id: stage.id, name: stage.name, count: activeByStage.get(stage.id) ?? 0 }))
    .filter((s) => s.count > 0);
  const stageMax = Math.max(...byStage.map((s) => s.count), 1);

  const stats = [
    { label: 'Participações', value: opportunities.length },
    { label: 'Em processo', value: active.length },
    { label: 'Entrevistas concluídas', value: interviewsDone },
    { label: 'Pessoas entrevistadas', value: new Set(opportunities.filter(o => o.interviews.some(iv => iv.state === 'COMPLETED')).map(o => o.contactId)).size },
    { label: 'Contratados', value: hired.length },
  ];

  return (
      <main className="rga-external rga-share-client mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="rga-share-client__hero rounded-2xl px-5 py-6 text-white sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="rga-share-client__eyebrow text-xs font-semibold uppercase tracking-widest text-white/80">{org.name} · Acompanhamento de vagas</p>
            <h1 className="mt-3 text-3xl font-bold">{clientName ?? postings[0].title}</h1>
          </div>
          <SourceLockup className="rga-share-client__lockup" />
        </div>
      <p className="mt-3 max-w-2xl text-sm text-white/80">
        {postings.length > 1 ? `${postings.length} vagas abertas · ` : ''}
        Consultado em {dateBR(new Date())}
      </p></header>

      {(postings.length > 1 || byStage.length > 0) && <nav aria-label="Seções do acompanhamento" className="mt-3 flex flex-wrap gap-x-4">
        <a className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline" href="#evolucao-vagas">Evolução por vaga</a>
        <a className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline" href="#indicadores">Indicadores gerais</a>
        {byStage.length > 0 && <a className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline" href="#funil-ativo">Funil ativo</a>}
      </nav>}

      <section id="evolucao-vagas" aria-labelledby="evolucao-titulo" className="rga-share-client__evolution mt-5 grid gap-4">
        <div className="flex items-center gap-2">
          <BriefcaseBusiness aria-hidden size={20} className="text-[#116DA9]" />
          <h2 id="evolucao-titulo" className="text-lg font-semibold">Evolução por vaga</h2>
        </div>
        {postings.map(posting => {
          const people = byPosting.get(posting.id) ?? [];
          const open = people.filter(o => o.status === 'ACTIVE');
          const completed = people.filter(o => o.status === 'HIRED');
          const interviewed = new Set(people.filter(o => o.interviews.some(iv => iv.state === 'COMPLETED')).map(o => o.contactId)).size;
          const postingMetrics: { label: string; value: number; Icon: LucideIcon }[] = [
            { label: 'Participações', value: people.length, Icon: UsersRound },
            { label: 'Em processo', value: open.length, Icon: ListChecks },
            { label: 'Pessoas entrevistadas', value: interviewed, Icon: UsersRound },
            { label: 'Contratados', value: completed.length, Icon: CalendarCheck2 },
          ];
          const interviewDays = new Map<string, { date: string; count: number }>();
          for (const interview of people.flatMap(o => o.interviews).filter(iv => iv.state === 'COMPLETED').sort((a, b) => b.startAt.getTime() - a.startAt.getTime())) {
            const date = dateBR(interview.startAt);
            const entry = interviewDays.get(date) ?? { date, count: 0 };
            entry.count++;
            interviewDays.set(date, entry);
          }
          return <article key={posting.id} className="rga-share-client__posting rounded-card border border-line bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="min-w-0 break-words text-lg font-semibold">{posting.title}</h3><span className="rga-share-client__location text-sm">{posting.location || 'Localidade não informada'}</span></div>
            <p className="mt-2 text-sm text-ink-2">{clientName || org.name} · Acompanhamento da seleção</p>
            <dl className="rga-share-client__posting-metrics my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {postingMetrics.map(({ label, value, Icon }) => <div key={label} className="rounded-lg bg-muted p-3"><dt className="flex items-center gap-1.5 text-xs"><Icon aria-hidden size={14} className="text-[#6C336E]" />{label}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd></div>)}
            </dl>
            {finalists.some(f => f.postingId === posting.id) && <section className="mb-4">
              <h4 className="font-semibold">Finalistas</h4>
              <p>{finalists.filter(f => f.postingId === posting.id).map(f => f.contact.name).join(' · ')}</p>
            </section>}
            <h4 className="rga-share-client__subheading text-sm font-medium">Etapas em andamento</h4>
            {open.length === 0 ? <p className="mt-2 text-sm text-ink-2">Nenhuma participação ativa nesta vaga.</p> : <div className="mt-3 grid gap-2">{stages.map(stage => {
              const count = open.filter(o => o.stageId === stage.id).length;
              return count > 0 ? <div key={stage.id} className="flex items-center justify-between gap-3 text-sm"><span>{stage.name}</span><strong>{count}</strong></div> : null;
            })}</div>}
            {interviewDays.size > 0 && <div className="rga-share-client__interviews mt-5 border-t border-line pt-4">
              <h4 className="text-sm font-medium">Entrevistas realizadas nas últimas datas registradas</h4>
              <ul className="mt-2 grid gap-2 text-sm">
                {[...interviewDays.values()].slice(0, 5).map(({ date, count }) => <li key={date} className="flex justify-between gap-3">
                  <span>{date}</span><span>{count} {count === 1 ? 'entrevista' : 'entrevistas'}</span>
                </li>)}
              </ul>
            </div>}
          </article>;
        })}
      </section>

      <section id="indicadores" aria-labelledby="indicadores-titulo" className="mt-6">
        <h2 id="indicadores-titulo" className="text-lg font-semibold">Indicadores gerais</h2>
        <dl className="rga-share-client__stats mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="rga-share-client__stat rounded-card bg-surface p-4">
              <dt className="text-xs text-ink-2">{s.label}</dt>
              <dd className="mt-1 text-2xl tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-ink-2">Uma pessoa pode participar de várias vagas e realizar várias entrevistas.</p>
      </section>

      {byStage.length ? (
        <section id="funil-ativo" className="rga-share-client__funnel mt-8 rounded-card bg-surface p-5">
          <h2 className={`mb-4 flex items-center gap-2 ${sectionLabel}`}><ListChecks aria-hidden size={18} className="text-[#116DA9]" />Funil ativo</h2>
          <div className="flex flex-col gap-3">
            {byStage.map((s) => (
              <div key={s.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_32px] items-center gap-3">
                <span className="break-words text-sm">{s.name}</span>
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
    </main>
  );
}
