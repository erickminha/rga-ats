import Link from 'next/link';
import { TalentDiscCentral } from '@/components/talent-disc-central';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { canManageRecruiting, isAdmin, requireSession } from '@/lib/session';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { DiscInterpretationEditor, DiscInvite, DiscManage, DiscPilotPrivacyForm } from '@/components/native-disc-controls';
import { emailPublicOrigin } from '@/lib/base-url';
import { discInviteBlock, fictionalDiscContact, pilotConsentNotice, pilotDiscAvailable, pilotDiscUsage, realDiscAvailable, testDiscOrganization } from '@/server/native-disc';
import { isPilotDiscKey, pilotDiscVersion, authorizedDiscKey, dimensions, isFlaggedDisc, isInconclusiveDisc, localDiscInterpretation, type Scores } from '@/lib/native-disc';

const colors = { D: '#B42318', I: '#F9C82B', S: '#23734D', C: '#116DA9' };
const date = (when: Date) => when.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

export default async function DiscPage({ searchParams }: { searchParams: Promise<{ vaga?: string; candidato?: string; empresa?: string; participacao?: string; situacao?: string; responsavel?: string; desde?: string; modo?: string; busca?: string; profissional?: string; estado?: string; aviso?: string }> }) {
  const ctx = await requireSession();
  if (!canManageRecruiting(ctx)) notFound();
  const params = await searchParams;
  const legacy = ['vaga','candidato','empresa','participacao','situacao','responsavel','desde'].some(key => Boolean(params[key as keyof typeof params]));
  if (!legacy && (params.modo === 'talentos' || (params.modo !== 'vagas' && !!(params.profissional || params.busca || params.estado || params.aviso)))) return <TalentDiscCentral ctx={ctx} params={params} />;
  const since = params.desde && /^\d{4}-\d{2}-\d{2}$/.test(params.desde) ? new Date(params.desde + 'T00:00:00-03:00') : null;
  const deadline = new Date();
  const confirmedWhatsapp = new Set((await db.$queryRaw<{ id: string }[]>`
    SELECT DISTINCT d.id
    FROM "Event" e
    JOIN "NativeDisc" d ON d.id = e.payload->>'assessmentId' AND d."opportunityId" = e."subjectId"
    WHERE e."orgId" = ${ctx.orgId}
      AND e."subjectType" = 'opportunity' AND e.verb = 'disc.whatsapp_confirmed'
      AND d."submittedAt" IS NULL AND d."cancelledAt" IS NULL AND d."expiresAt" > ${deadline}
  `).map(row => row.id));
  const pilotCompleted = { simulation: true, scoringKey: { path: ['version'], equals: pilotDiscVersion }, submittedAt: { not: null } } satisfies Prisma.NativeDiscWhereInput;
  const inconclusiveResult = { results: { path: ['quality'], equals: 'inconclusive' } } satisfies Prisma.NativeDiscWhereInput;
  const cases: Record<string, Prisma.NativeDiscWhereInput> = {
    gerado: { submittedAt: null, cancelledAt: null, expiresAt: { gt: deadline }, revision: 0, emailedAt: null, id: { notIn: [...confirmedWhatsapp] } },
    aguardando: { submittedAt: null, cancelledAt: null, expiresAt: { gt: deadline }, revision: 0, OR: [{ emailedAt: { not: null } }, { id: { in: [...confirmedWhatsapp] } }] },
    preenchendo: { submittedAt: null, cancelledAt: null, expiresAt: { gt: deadline }, revision: { gt: 0 } },
    inconclusivo: inconclusiveResult,
    sinalizado: { results: { path: ['quality'], equals: 'attention' }, reviewedAt: null },
    processamento: { NOT: [inconclusiveResult, pilotCompleted], submittedAt: { not: null }, reviewedAt: null, results: { path: ['analysis'], equals: Prisma.AnyNull } },
    revisao: { submittedAt: { not: null }, reviewedAt: null, NOT: { results: { path: ['analysis'], equals: Prisma.AnyNull } } },
    concluido: { OR: [{ reviewedAt: { not: null } }, pilotCompleted] },
    expirado: { expiresAt: { lte: deadline }, submittedAt: null, cancelledAt: null },
    cancelado: { cancelledAt: { not: null } },
  };
  const condition = Object.hasOwn(cases, params.situacao ?? '') ? cases[params.situacao as keyof typeof cases] : {};
  const filterDiscs = { ...condition, ...(params.responsavel ? { createdById: params.responsavel } : {}),
    ...(since && Number.isFinite(+since) ? { createdAt: { gte: since } } : {}) };
  const staff = await db.user.findMany({ where: { orgId: ctx.orgId }, select: { id: true, name: true }, orderBy: { name: 'asc' } });
  const vacancies = await db.posting.findMany({ where: { orgId: ctx.orgId }, select: { id: true, title: true }, orderBy: { title: 'asc' } });
  const staffNames = new Map(staff.map(user => [user.id, user.name]));
  const opportunities = await db.opportunity.findMany({ where: {
    orgId: ctx.orgId, confidential: false,
    ...(params.situacao === 'novo' ? { nativeDiscs: { none: {} } } :
      Object.keys(filterDiscs).length ? { nativeDiscs: { some: filterDiscs } } : {}),
    ...(params.participacao ? { id: params.participacao } : {}), ...(params.vaga ? { postingId: params.vaga } : {}),
    posting: { orgId: ctx.orgId, ...(params.empresa ? { clientCompany: { name: { contains: params.empresa, mode: 'insensitive' } } } : {}) },
    contact: { isAnonymized: false, retentionHold: false,
      ...(params.candidato ? { name: { contains: params.candidato, mode: 'insensitive' } } : {}) },
  }, orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }], take: 100, select: {
    id: true, status: true, contact: { select: { name: true, emails: true } }, posting: { select: { title: true, state: true, clientCompany: { select: { name: true } } } },
    _count: { select: { nativeDiscs: { where: { submittedAt: null, cancelledAt: null, expiresAt: { gt: deadline } } } } },
    nativeDiscs: { where: filterDiscs, orderBy: { createdAt: 'desc' }, take: 20,
      select: { id: true, createdById: true, simulation: true, scoringKey: true, createdAt: true, emailedAt: true, expiresAt: true, submittedAt: true, cancelledAt: true, reviewedAt: true, revision: true, results: true } },
  } });
  const test = testDiscOrganization(ctx.orgId);
  const origin = !!emailPublicOrigin();
  const privacyNotice = isAdmin(ctx) && pilotDiscAvailable(ctx.orgId) ? await pilotConsentNotice(ctx.orgId) : null;
  const policy = !!privacyNotice;
  const real = realDiscAvailable();
  const pilot = !real && isAdmin(ctx) && pilotDiscAvailable(ctx.orgId);
  const usage = pilot ? await pilotDiscUsage(ctx.orgId) : null;
  return <main className="grid gap-4 p-5">
    <PageHeader title="Central DISC" subtitle="Solicite o DISC, gere o link individual e acompanhe as respostas." />
    <Link className="underline" href="/disc?modo=talentos">Histórico e instrumentos externos (banco de talentos)</Link>
    {pilot && usage && <section className="rga-card grid gap-2 p-4"><h2 className="font-semibold">Validação controlada DISC · {usage.issued}/{usage.limit} convites</h2><p>{usage.completed} respostas concluídas. Pontuações experimentais exclusivamente para conferência do método; sem classificação de candidatos, uso em parecer ou seleção. Cada emissão ou renovação consome um convite.</p>{usage.issued >= usage.limit && <p>Limite atingido. Revise os resultados antes de ampliar a validação.</p>}</section>}
    {isAdmin(ctx) && <section className="rga-card grid gap-2 p-4">
      <h2 className="font-semibold">Diagnóstico de emissão DISC</h2>
      <p>Origem pública: {origin ? 'configurada' : 'pendente · AUTH_URL'}</p>
      <p>Organização para validação: {pilotDiscAvailable(ctx.orgId) ? 'autorizada' : 'pendente · RGA_WORKSPACE_ID'}</p>
      <p>Metodologia para seleção: {real ? 'manifesto configurado' : 'não autorizada · validação experimental separada'}</p>
      {pilotDiscAvailable(ctx.orgId) && <><p>Canal e guarda da validação: {policy ? 'configurados' : 'pendentes'}</p><DiscPilotPrivacyForm notice={privacyNotice ? { contact: privacyNotice.contact, retention: privacyNotice.retention } : null} /></>}
    </section>}
    {!origin && <p role="status" className="text-sm">{discInviteBlock({ active: true, closed: false, origin, mode: null })}</p>}
    {!test && !real && !pilot && <p className="text-sm">A validação experimental exige conta ADMIN na organização configurada. A emissão para seleção depende de metodologia autorizada.</p>}
    {isAdmin(ctx) && <Link className="underline" href="/settings/ia">Configurar inteligência artificial</Link>}
    <form className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="modo" value="vagas" />
      <label className="grid text-sm">Candidato <input className="rounded-field border border-line p-2" name="candidato" defaultValue={params.candidato} /></label>
      <label className="grid text-sm">Empresa <input className="rounded-field border border-line p-2" name="empresa" defaultValue={params.empresa} /></label>
      <label className="grid text-sm">Vaga <select className="rounded-field border border-line p-2" name="vaga" defaultValue={params.vaga}>
        <option value="">Todas</option>{vacancies.map(vacancy => <option key={vacancy.id} value={vacancy.id}>{vacancy.title}</option>)}
      </select></label>
      <label className="grid text-sm">Desde <input className="rounded-field border border-line p-2" type="date" name="desde" defaultValue={params.desde} /></label>
      <label className="grid text-sm">Responsável <select name="responsavel" defaultValue={params.responsavel} className="rounded-field border border-line p-2">
        <option value="">Todos</option>{staff.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select></label>
      <label className="grid text-sm">Situação <select name="situacao" defaultValue={params.situacao} className="rounded-field border border-line p-2">
        {Object.entries({ '': 'Todas', novo: 'Não solicitado', gerado: 'Convite gerado', aguardando: 'Aguardando resposta', preenchendo: 'Em preenchimento',
          inconclusivo: 'Inconclusivo', sinalizado: 'Sinalizado para revisão', processamento: 'Aguardando processamento', revisao: 'Aguardando revisão', concluido: 'Concluído', expirado: 'Expirado', cancelado: 'Cancelado' }).map(([value,label]) =>
          <option key={value} value={value}>{label}</option>)}
      </select></label>
      <button className="rounded-field border border-line px-4 py-2 font-medium">Buscar candidatos</button>
    </form>
    {opportunities.length === 0 && <p>Nenhuma participação corresponde aos filtros.</p>}
    {opportunities.map(item => <section key={item.id} className="rga-card grid gap-3 p-4">
      <h2 className="font-semibold"><Link href={'/candidates/' + item.id}>{item.contact.name}</Link></h2>
      <p>{item.posting?.title} {item.posting?.clientCompany && '· ' + item.posting.clientCompany.name}</p>
      {(() => {
        const fictional = test && fictionalDiscContact(item.contact.emails);
        const mode = fictional ? 'simulation' : real ? 'authorized' : pilot ? 'pilot' : null;
        const error = discInviteBlock({ active: item.status === 'ACTIVE', closed: item.posting?.state === 'CLOSED',
          origin, mode, policy, quota: !!usage && usage.issued < usage.limit });
        return error ? <p className="text-sm">{error}</p> :
          <DiscInvite opportunityId={item.id} test={fictional} pilot={mode === 'pilot'} hasActiveInvite={item._count.nativeDiscs > 0} />;
      })()}
      {item.nativeDiscs.length === 0 && <p>Não solicitado</p>}
      {item.nativeDiscs.map(row => {
        const pilotRow = row.simulation && isPilotDiscKey(row.scoringKey);
        const inconclusive = isInconclusiveDisc(row.results);
        const flagged = isFlaggedDisc(row.results);
        const historical = !row.simulation && !authorizedDiscKey(row.scoringKey);
        const qualityReviewed = inconclusive && (row.results as Record<string, unknown>).qualityReviewed === true;
        const label = pilotRow && row.submittedAt ? 'Participação voluntária concluída' : historical ? 'Histórico · metodologia não confirmada' : inconclusive ? 'Inconclusivo' : row.reviewedAt ? 'Concluído' : flagged ? 'Sinalizado para revisão' : row.submittedAt ? (row.results && 'analysis' in (row.results as object) ? 'Aguardando revisão' : 'Aguardando processamento') : row.cancelledAt ? 'Cancelado' :
          +row.expiresAt <= Date.now() ? 'Expirado' : row.revision ? 'Em preenchimento' : (row.emailedAt || confirmedWhatsapp.has(row.id)) ? 'Aguardando resposta' : 'Convite gerado';
        const experimental = pilotRow && isAdmin(ctx) ? (row.results as { experimentalScores?: Scores; experimentalQuality?: string } | null) : null;
        const scores = (pilotRow || inconclusive ? null : row.results) as (Scores & { analysis?: ReturnType<typeof localDiscInterpretation>; provider?: string; model?: string; aiPending?: boolean }) | null;
        const analysis = scores && (scores.analysis ?? localDiscInterpretation(scores));
        const version = (row.scoringKey as { version?: string } | null)?.version;
        return <article className="grid gap-2 border-t border-line pt-3" key={row.id}>
          <h3 className="font-medium">{label}{pilotRow ? ' · Validação experimental' : row.simulation && ' · Simulação'}</h3>
          <p className="text-sm">{staffNames.get(row.createdById) ?? 'Responsável indisponível'} · Criado em {date(row.createdAt)} · Prazo até {date(row.expiresAt)}{row.emailedAt && ' · Enviado em ' + date(row.emailedAt)}{row.submittedAt && ' · Respondido em ' + date(row.submittedAt)}</p>
          {experimental?.experimentalQuality === 'repeated' && <p className="text-sm">Sequência repetida: tentativa experimental sem pontuação.</p>}
          {experimental?.experimentalScores && <section className="grid gap-2 rounded-card border border-line p-3"><p className="font-medium">Conferência matemática · não usar em seleção</p>{dimensions.map(d => <div key={d} className="grid grid-cols-[4rem_1fr] items-center gap-2"><span>{d} {experimental.experimentalScores![d]}</span><div aria-hidden="true" className="h-2 rounded bg-[#F5F5F5]"><div className="h-2 rounded" style={{ backgroundColor: colors[d], width: (experimental.experimentalScores![d] / 40 * 100) + '%' }} /></div></div>)}<p className="text-sm">Soma posicional provisória, sem norma ou perfil profissional validado.</p></section>}
          {inconclusive && <p className="text-sm">Tentativa preservada, sem pontuação. {qualityReviewed ? 'Ocorrência revisada.' : 'Aguardando revisão da ocorrência.'} Gere outro link se precisar solicitar nova tentativa.</p>}
          {inconclusive && !qualityReviewed && <DiscManage id={row.id} action="review" label="Revisar ocorrência inconclusiva" />}
          {flagged && <p className="text-sm">A tentativa tem um sinal de qualidade que merece conferência humana. Considere o contexto ou solicite uma nova tentativa.</p>}
          {scores && analysis && <>
            <p>{analysis.profile} · {version} · {scores.provider === 'manual' ? 'Revisão humana' : scores.provider && scores.provider !== 'local' ? 'IA · ' + scores.model : 'Modelo local'}</p>
            {dimensions.map(d => <div key={d} className="grid grid-cols-[3rem_1fr] items-center gap-2">
              <span>{d} {scores[d]}</span><div aria-hidden="true" className="h-2 rounded bg-[#F5F5F5]"><div className="h-2 rounded" style={{ backgroundColor: colors[d], width: (scores[d] / 40 * 100) + '%' }} /></div>
            </div>)}
            <p>{analysis.expected}</p><p>{analysis.detail}</p><p>{analysis.strengths.join(' · ')}</p><p>{analysis.attention}</p><p>{analysis.environment}</p><p>{analysis.interview}</p>
          </>}
          {!row.submittedAt && !row.cancelledAt && <DiscManage id={row.id} action="cancel" />}
          {!historical && row.submittedAt && !row.reviewedAt && scores?.analysis && <DiscInterpretationEditor id={row.id} revision={row.revision} analysis={scores.analysis} />}
          {!pilotRow && !historical && !flagged && !inconclusive && row.submittedAt && !row.reviewedAt && (!scores?.analysis || scores.aiPending) && <DiscManage id={row.id} action="prepare" />}
          {!historical && row.submittedAt && !row.reviewedAt && scores?.analysis && <DiscManage id={row.id} action="review" label={flagged ? "Revisar ocorrência e concluir avaliação" : undefined} />}
          {isAdmin(ctx) && realDiscAvailable() && row.reviewedAt && !row.simulation && <DiscManage id={row.id} action="recalculate" />}
          {row.reviewedAt && <Link className="underline" href={'/candidates/' + item.id}>Abrir ficha e preparar parecer</Link>}
        </article>;
      })}
    </section>)}
  </main>;
}
