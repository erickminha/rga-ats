import { boardDisc } from '@/server/disc-operations';
import { redirect } from 'next/navigation';
import { dayBR } from '@/lib/i18n/pt-BR/recruiting';
import { taskDate, taskDay } from '@/lib/task-dates';
import { operationalConditions, operationalDate } from '@/server/operational-pipeline';
import { taskScope } from '@/server/tasks';
import { interviewAccess } from '@/server/interview-access';
import { organization } from '@/lib/i18n/pt-BR/organization';
/**
 * Page data loaders. Server components call these directly, so each page's
 * data arrives in the same response as its HTML — no client-side fetch. The
 * long lists' later pages come from the GET routes under /api/lists, which
 * reuse the same keyset functions (src/server/lists).
 */
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { decodeCursor } from '@/lib/list-cursor';
import { canManageRecruiting, requireAuthenticatedSession, getAuthSession, isAdmin, requireSession } from '@/lib/session';
import { aiConfigured } from '@/server/ai';
import { searchAll } from '@/server/contacts';
import { listPostings } from '@/server/postings';
import { listReferrals } from '@/server/referrals';
import { listPendingApprovals } from '@/server/approvals';
import { meetingsToReview } from '@/server/notetakers/review';
import type { ListMeta } from '@/server/list-meta';
import { cachedContactsTotal, cachedPipelineCounts, cachedPoolCounts, getListMeta } from '@/server/lists/cache';
import {
  PAGE_SIZE,
  pipelineFilterFor,
  pipelineHasAny,
  pipelinePage,
  type PipelineParams,
} from '@/server/lists/pipeline';
import {
  contactsPage,
  normalizeContactsInput,
  resolvePool,
  type ContactsInput as ContactsFilterInput,
} from '@/server/lists/contacts';

/** Rows per page for the long lists (contacts, pipeline, review). */
export { PAGE_SIZE };

const dashboardInterviewSelect = (orgId: string) => ({
  id: true,
  title: true,
  startAt: true,
  durationMins: true,
  panelists: { where: { orgId }, select: { name: true }, orderBy: { name: 'asc' } },
  opportunity: {
    select: {
      contact: { select: { name: true } },
      posting: { select: { title: true, orgId: true, clientCompany: { select: { name: true, orgId: true } } } },
    },
  },
} satisfies Prisma.InterviewSelect);

function todayInterviews(scope: Prisma.InterviewWhereInput, now: Date): Prisma.InterviewWhereInput {
  const day = dayBR(now);
  return { AND: [scope, { state: 'SCHEDULED', startAt: { gte: operationalDate(day), lt: operationalDate(day, true) } }] };
}

export async function loadDashboardPage() {
  const ctx = await requireSession();
  const session = await getAuthSession();
  const now = new Date();
  const interviewScope: Prisma.InterviewWhereInput = { AND: [interviewAccess(ctx), { opportunity: { orgId: ctx.orgId, contact: { orgId: ctx.orgId, isAnonymized: false }, OR: [{ postingId: null }, { posting: { orgId: ctx.orgId, OR: [{ clientCompanyId: null }, { clientCompany: { orgId: ctx.orgId } }] } }] } }] };
  const interviewWhere = todayInterviews(interviewScope, now);
  const pending = operationalConditions(ctx.orgId, now, [], [], []);
  const participation = { orgId: ctx.orgId, contact: { orgId: ctx.orgId, isAnonymized: false } };
  const due = taskDate(taskDay(now));
  const pipelineWhere: Prisma.OpportunityWhereInput = { ...participation, stage: { orgId: ctx.orgId }, status: { in: ['ACTIVE', 'HIRED'] }, AND: [{ OR: [{ snoozedUntil: null }, { snoozedUntil: { lte: now } }] }, { OR: [{ postingId: null }, { posting: { orgId: ctx.orgId } }] }] };
  const [interviews, interviewCount, pendingApprovals, activePostingCount, taskCount, discCount, opinionCount, postingCount, contactCount, upcomingCount, pipelineStages, pipelineTotals, upcoming, recent] = await Promise.all([
    db.interview.findMany({ where: interviewWhere, orderBy: { startAt: 'asc' }, take: 5, select: dashboardInterviewSelect(ctx.orgId) }),
    db.interview.count({ where: interviewWhere }),
    isAdmin(ctx) ? listPendingApprovals(ctx.orgId) : Promise.resolve([]),
    db.posting.count({ where: { orgId: ctx.orgId, state: { in: ['PUBLISHED', 'INTERNAL'] } } }),
    db.task.count({ where: { ...taskScope(ctx.orgId), completedAt: null, dueAt: { gte: due, lt: new Date(+due + 86_400_000) } } }),
    db.opportunity.count({ where: { AND: [participation, pending.disc] } }),
    db.opportunity.count({ where: { AND: [participation, pending.opinion] } }),
    db.posting.count({ where: { orgId: ctx.orgId } }),
    db.contact.count({ where: { orgId: ctx.orgId, isAnonymized: false } }),
    db.interview.count({ where: { AND: [interviewScope, { state: 'SCHEDULED', startAt: { gte: now } }] } }),
    db.stage.findMany({ where: { orgId: ctx.orgId }, orderBy: { order: 'asc' }, select: { id: true, name: true } }),
    db.opportunity.groupBy({ by: ['stageId'], where: pipelineWhere, _count: { _all: true } }),
    db.interview.findMany({ where: { AND: [interviewScope, { state: 'SCHEDULED', startAt: { gte: now } }] }, orderBy: { startAt: 'asc' }, take: 20, select: dashboardInterviewSelect(ctx.orgId) }),
    db.interview.findMany({ where: { AND: [interviewScope, { state: { not: 'CANCELED' }, startAt: { lt: now } }] }, orderBy: { startAt: 'desc' }, take: 10, select: dashboardInterviewSelect(ctx.orgId) }),
  ]);

  return {
    activePostingCount,
    postingCount,
    contactCount,
    upcomingCount,
    activeCount: pipelineTotals.reduce((total, row) => total + row._count._all, 0),
    stageSummary: pipelineStages.map(stage => ({ ...stage, count: pipelineTotals.find(row => row.stageId === stage.id)?._count._all ?? 0 })),
    interviewCount,
    taskCount,
    discCount,
    opinionCount,
    today: now.toISOString(),
    firstName: (session?.user.name ?? '').trim().split(/\s+/)[0],
    isAdmin: isAdmin(ctx),
    pendingApprovals: pendingApprovals.map((a) => ({
      id: a.id,
      subjectType: a.subjectType,
      title: a.title,
      href: a.href,
      requestedByName: a.requestedByName,
    })),
    interviews: [...new Map([...interviews, ...upcoming, ...recent].map(iv => [iv.id, iv])).values()].map((iv) => ({
      id: iv.id,
      title: iv.title,
      startAt: iv.startAt.toISOString(),
      durationMins: iv.durationMins,
      contactName: iv.opportunity.contact.name,
      postingTitle: iv.opportunity.posting?.orgId === ctx.orgId ? iv.opportunity.posting.title : null,
      clientName: iv.opportunity.posting?.orgId === ctx.orgId && iv.opportunity.posting.clientCompany?.orgId === ctx.orgId ? iv.opportunity.posting.clientCompany.name : null,
      panelistNames: iv.panelists.map(p => p.name),
    })),
  };
}

export type PipelineInput = PipelineParams & {
  view?: string;
  /** Keyset cursor: render the page after it (Load more without JavaScript). */
  after?: string;
};

/** Rail groups: postings under their client (agencies) or department. */
function postingGroupsFor(meta: ListMeta, client: string | undefined) {
  const groupsMap = new Map<string | null, { id: string; title: string }[]>();
  for (const p of meta.postings) {
    if (client && p.clientCompanyId !== client) continue;
    const label = p.clientName ?? p.departmentName ?? null;
    if (!groupsMap.has(label)) groupsMap.set(label, []);
    groupsMap.get(label)!.push({ id: p.id, title: p.title });
  }
  return [...groupsMap.entries()]
    .sort(([a], [b]) => (a ?? '').localeCompare(b ?? ''))
    .map(([label, postings]) => ({ label, postings }));
}

export async function loadPipelinePage(input: PipelineInput) {
  const ctx = await requireSession();
  const q = input.q ?? '';
  const archived = input.status === 'archived';
  const sort = input.sort === 'name' ? 'name' : 'time';
  // Meta and counts come from the data cache, so a stage switch usually runs
  // one query: its rows. Only a client filter needs the meta up front.
  const metaP = getListMeta(ctx.orgId);
  const f = pipelineFilterFor(ctx.orgId, input, input.client ? await metaP : null);
  const after = decodeCursor(input.after, sort);

  const [meta, counts, page, hasAny, recruitingPostings, owners] = await Promise.all([
    metaP,
    cachedPipelineCounts(f),
    pipelinePage(f, sort, { after }),
    // "Pipeline is empty" means nothing in scope — not "no search results".
    !archived && f.q ? pipelineHasAny(f) : Promise.resolve(null),
    canManageRecruiting(ctx) ? db.posting.findMany({
      where: { orgId: ctx.orgId, state: { not: 'CLOSED' }, ...(input.client ? { clientCompanyId: input.client } : {}) },
      orderBy: { title: 'asc' },
      select: { id: true, title: true, clientCompany: { select: { name: true } } },
    }) : Promise.resolve([]),
    db.user.findMany({ where: { orgId: ctx.orgId }, orderBy: [{ name: 'asc' }, { id: 'asc' }], select: { id: true, name: true } }),
  ]);

  const board = input.view === 'kanban' && !archived ? await Promise.all(meta.stages.map(async (stage) => {
    const result = await pipelinePage({ ...f, stageId: stage.id }, sort, { limit: 25 });
    return { ...stage, rows: result.rows, hasMore: result.hasMore };
  })) : null;
  return {
    empty: !archived && (hasAny === null ? counts.total === 0 : !hasAny),
    archived,
    q,
    sort: input.sort === 'name' ? 'name' : '',
    stageFilter: board ? '' : input.stage ?? '',
    postingFilter: input.posting ?? '',
    clientFilter: input.client ?? '',
    ownerFilter: f.ownerId ?? '',
    owners,
    /** The cursor this page was rendered after ('' for the first page). */
    after: after ? (input.after ?? '') : '',
    fallbackGroupLabel: meta.kind === 'AGENCY' ? organization.client.other : 'Vagas',
    stages: meta.stages,
    counts,
    page,
    postingGroups: postingGroupsFor(meta, input.client),
    recruitingPostings: recruitingPostings.map((posting) => ({ id: posting.id, title: posting.title, client: posting.clientCompany?.name ?? null })),
    canAddCandidate: canManageRecruiting(ctx),
    board,
    badges: board ? await boardDisc(ctx.orgId, board.flatMap(stage => stage.rows.map(row => row.id))) : {},
    boardPostings: meta.postings.map((posting) => ({ id: posting.id, title: posting.title, clientId: posting.clientCompanyId, client: posting.clientName })),
    reason: f.reasonId ?? '',
    archiveReasons: meta.archiveReasons,
    clients: meta.clients,
  };
}

export type ContactsInput = ContactsFilterInput & { after?: string };

export async function loadContactsPage(input: ContactsInput) {
  const ctx = await requireSession();
  // The same list the client's key and Load more describe: search trimmed.
  const filter = normalizeContactsInput(input);
  const q = filter.q ?? '';
  const tag = filter.tag ?? '';
  const poolId = filter.pool ?? '';
  const after = decodeCursor(input.after, 'created');

  const [pools, activePool, talentTags] = await Promise.all([
    db.talentPool.findMany({
      where: { orgId: ctx.orgId },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, kind: true, rules: true },
    }),
    resolvePool(ctx.orgId, filter.pool),
    db.$queryRaw<{ tag: string }[]>`SELECT DISTINCT tag FROM "Contact", LATERAL unnest(tags) AS t(tag) WHERE "orgId" = ${ctx.orgId} AND NOT "isAnonymized" ORDER BY tag LIMIT 200`,
  ]);
  const advanced = (rules: unknown) => !!rules && typeof rules === 'object' && 'advanced' in rules && rules.advanced === true;
  if (activePool && advanced(activePool.rules)) redirect(`/contacts/busca?pool=${encodeURIComponent(activePool.id)}`);
  // The rows are the page; the rail's pool counts and the total under the
  // list stream in after them (a segment's count is a text search over every
  // contact, 0.7-4 s cold at 300k), so they are handed over as promises.
  const poolCounts = cachedPoolCounts(ctx.orgId, pools.filter((pool) => !advanced(pool.rules))).catch(() => null);
  const total = cachedContactsTotal(ctx.orgId, filter, activePool).catch(() => null);
  const page = await contactsPage(ctx.orgId, filter, { after, pool: activePool });

  return {
    q,
    tag,
    talentTags: talentTags.map(row => row.tag),
    poolId,
    after: after ? (input.after ?? '') : '',
    pools: pools.map((p) => ({ id: p.id, name: p.name, kind: p.kind, advanced: advanced(p.rules) })),
    poolCounts,
    page,
    total,
    staticPools: pools.filter((p) => p.kind === 'STATIC').map((p) => ({ id: p.id, name: p.name })),
    currentPoolId: activePool?.id ?? null,
    currentPoolStatic: activePool?.kind === 'STATIC',
  };
}

const interviewListSelect = {
  id: true,
  title: true,
  startAt: true,
  state: true,
  location: true,
  panelists: { select: { name: true }, orderBy: { name: 'asc' } },
  opportunity: {
    select: {
      contact: { select: { name: true } },
      posting: { select: { title: true } },
    },
  },
} satisfies Prisma.InterviewSelect;

type InterviewListRow = Prisma.InterviewGetPayload<{ select: typeof interviewListSelect }>;

function interviewRow(iv: InterviewListRow) {
  return {
    id: iv.id,
    title: iv.title,
    startAt: iv.startAt.toISOString(),
    state: iv.state,
    location: iv.location,
    panelistNames: iv.panelists.map((p) => p.name),
    contactName: iv.opportunity.contact.name,
    postingTitle: iv.opportunity.posting?.title ?? null,
  };
}

/** Scheduled interviews from an hour ago on (soonest first), plus the 20 most recent others. */
export async function loadInterviewsPage(period?: string) {
  const ctx = await requireAuthenticatedSession();
  const scope = interviewAccess(ctx);
  const today = period === 'hoje';
  const cutoff = new Date(Date.now() - 3_600_000);
  const [upcoming, past, suggested] = await Promise.all([
    db.interview.findMany({
      where: today ? todayInterviews(scope, new Date()) : { AND: [scope, { state: 'SCHEDULED', startAt: { gte: cutoff } }] },
      orderBy: { startAt: 'asc' },
      take: 100,
      select: interviewListSelect,
    }),
    today ? Promise.resolve([]) : db.interview.findMany({
      where: {
        ...scope,
        OR: [{ state: { not: 'SCHEDULED' } }, { startAt: { lt: cutoff } }],
      },
      orderBy: { startAt: 'desc' },
      take: 20,
      select: interviewListSelect,
    }),
    // The signed-in person's notetaker meetings waiting for them (only
    // theirs), each with who it could have been with.
    canManageRecruiting(ctx) ? meetingsToReview(ctx) : Promise.resolve([]),
  ]);
  return { upcoming: upcoming.map(interviewRow), past: past.map(interviewRow), suggested, today };
}

export async function loadTasksPage(params: {situacao?:string; responsavel?:string; busca?:string; pagina?:string} = {}) {
  const ctx=await requireSession();
  const now=new Date();
  const today=taskDay(now);
  const start=taskDate(today);
  const tomorrow=new Date(+start+86400000);
  const status=['pending','today','overdue','completed','all'].includes(params.situacao??'')?params.situacao!:'pending';
  const assignee=(params.responsavel??'').slice(0,100);
  const q=(params.busca??'').trim().slice(0,120);
  const requested=Number(params.pagina??1);
  const page=Number.isSafeInteger(requested)&&requested>0?Math.min(requested,10000):1;
  const scope:Prisma.TaskWhereInput={...taskScope(ctx.orgId),...(assignee?{assigneeId:assignee==='me'?ctx.userId:assignee}:{}),
    ...(q?{title:{contains:q,mode:'insensitive'}}:{})};
  const pending:Prisma.TaskWhereInput={...scope,completedAt:null};
  const late:Prisma.TaskWhereInput={...pending,dueAt:{lt:start}};
  const dueToday:Prisma.TaskWhereInput={...pending,dueAt:{gte:start,lt:tomorrow}};
  const completed:Prisma.TaskWhereInput={...scope,completedAt:{not:null}};
  const selected=status==='all'?scope:status==='today'?dueToday:status==='overdue'?late:status==='completed'?completed:pending;
  const [tasks,total,pendingCount,todayCount,lateCount,doneCount,staff,opportunities,snoozed]=await Promise.all([
    db.task.findMany({where:selected,orderBy:status==='completed'?[{completedAt:'desc'},{id:'desc'}]:[{completedAt:{sort:'asc',nulls:'first'}},{dueAt:{sort:'asc',nulls:'last'}},{createdAt:'asc'},{id:'asc'}],
      skip:(page-1)*50,take:50,select:{id:true,title:true,dueAt:true,completedAt:true,assigneeId:true,opportunityId:true,
      assignee:{select:{name:true}},opportunity:{select:{contact:{select:{name:true}},posting:{select:{title:true}}}}}}),
    db.task.count({where:selected}),db.task.count({where:pending}),db.task.count({where:dueToday}),db.task.count({where:late}),db.task.count({where:completed}),
    db.user.findMany({where:{orgId:ctx.orgId,deactivatedAt:null},select:{id:true,name:true},orderBy:{name:'asc'}}),
    db.opportunity.findMany({where:{orgId:ctx.orgId,status:'ACTIVE',confidential:false,contact:{orgId:ctx.orgId,isAnonymized:false,retentionHold:false}},
      orderBy:{updatedAt:'desc'},take:100,select:{id:true,contact:{select:{name:true}},posting:{select:{title:true}}}}),
    db.opportunity.findMany({where:{orgId:ctx.orgId,status:'ACTIVE',confidential:false,snoozedUntil:{gt:now},contact:{orgId:ctx.orgId,isAnonymized:false,retentionHold:false}},
      orderBy:{snoozedUntil:'asc'},take:50,select:{id:true,snoozedUntil:true,contact:{select:{name:true}}}}),
  ]);
  return {now:now.toISOString(),today,status,assignee,q,page,total,userId:ctx.userId,counts:{pending:pendingCount,today:todayCount,overdue:lateCount,completed:doneCount},
    staff,opportunities:opportunities.map(o=>({id:o.id,label:o.contact.name+' · '+(o.posting?.title??'Sem vaga')})),
    tasks:tasks.map(t=>({id:t.id,title:t.title,dueAt:t.dueAt?.toISOString()??null,completed:!!t.completedAt,
      completedAt:t.completedAt?.toISOString()??null,assigneeId:t.assigneeId,assigneeName:t.assignee?.name??null,opportunityId:t.opportunityId,
      contactName:t.opportunity?.contact.name??null,postingTitle:t.opportunity?.posting?.title??null})),
    snoozed:snoozed.map(o=>({id:o.id,name:o.contact.name,snoozedUntil:o.snoozedUntil?.toISOString()??null}))};
}

export async function loadSearchPage(q: string) {
  const ctx = await requireSession();
  const results = await searchAll(ctx.orgId, q);
  return { q, results };
}

export async function loadReviewPage(postingFilter: string) {
  const ctx = await requireSession();
  const queueWhere: Prisma.OpportunityWhereInput = {
    orgId: ctx.orgId,
    status: 'ACTIVE',
    stage: { type: { in: ['LEAD', 'APPLICANT'] } },
    ...(postingFilter ? { postingId: postingFilter } : {}),
  };
  // Rank in SQL: latest AI recommendation first (unreviewed last), then the
  // match against the role's criteria, then oldest application — so a
  // 10k-deep queue still returns its true top rows.
  const ranked = await db.$queryRaw<{ id: string }[]>`
    SELECT o.id
    FROM "Opportunity" o
    JOIN "Stage" s ON s.id = o."stageId"
    LEFT JOIN LATERAL (
      SELECT e.recommendation, e."matchScore" FROM "AiEvaluation" e
      WHERE e."opportunityId" = o.id
      ORDER BY e."createdAt" DESC
      LIMIT 1
    ) ev ON true
    WHERE o."orgId" = ${ctx.orgId}
      AND o.status = 'ACTIVE'
      AND s.type IN ('LEAD', 'APPLICANT')
      AND (${postingFilter} = '' OR o."postingId" = ${postingFilter})
    ORDER BY COALESCE(ev.recommendation, 0) DESC, COALESCE(ev."matchScore", -1) DESC, o."createdAt" ASC, o.id ASC
    LIMIT ${PAGE_SIZE}`;

  const [stages, archiveReasons, postings, queueLength, unevaluated, queue] = await Promise.all([
    db.stage.findMany({ where: { orgId: ctx.orgId }, orderBy: { order: 'asc' } }),
    db.archiveReason.findMany({ where: { orgId: ctx.orgId }, orderBy: { name: 'asc' } }),
    db.posting.findMany({
      where: { orgId: ctx.orgId, state: { in: ['PUBLISHED', 'INTERNAL'] } },
      orderBy: { title: 'asc' },
      select: { id: true, title: true },
    }),
    db.opportunity.count({ where: queueWhere }),
    db.opportunity.count({ where: { ...queueWhere, aiEvaluations: { none: {} } } }),
    db.opportunity.findMany({
      where: { id: { in: ranked.map((r) => r.id) } },
      include: {
        contact: { select: { name: true, headline: true, location: true } },
        posting: { select: { title: true } },
        stage: true,
        aiEvaluations: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }),
  ]);
  const byId = new Map(queue.map((o) => [o.id, o]));
  const rejectReason =
    archiveReasons.find((r) => r.countsAsRejection) ?? archiveReasons[0] ?? null;
  const rows = ranked
    .map((r) => byId.get(r.id))
    .filter((o): o is NonNullable<typeof o> => Boolean(o))
    .map((o) => {
      const ev = o.aiEvaluations[0] ?? null;
      const next = stages.find((s) => s.order > o.stage.order) ?? null;
      return {
        id: o.id,
        name: o.contact.name,
        headline: o.contact.headline,
        location: o.contact.location,
        postingTitle: o.posting?.title ?? null,
        stageName: o.stage.name,
        nextStageId: next?.id ?? null,
        nextStageName: next?.name ?? null,
        // Advancing into another lead/applicant stage keeps them in this queue.
        advanceLeavesQueue: !next || !['LEAD', 'APPLICANT'].includes(next.type),
        evaluation: ev
          ? {
              recommendation: ev.recommendation,
              matchScore: ev.matchScore,
              summary: ev.summary,
              strengths: ev.strengths,
              concerns: ev.concerns,
            }
          : null,
      };
    });
  return {
    postingFilter,
    aiEnabled: aiConfigured(),
    postings,
    rejectReasonId: rejectReason?.id ?? null,
    unevaluated,
    queueLength,
    rows,
  };
}

export async function loadReferralsPage() {
  const ctx = await requireSession();
  const [referrals, postings] = await Promise.all([
    listReferrals(ctx),
    db.posting.findMany({
      where: { orgId: ctx.orgId, state: { in: ['PUBLISHED', 'INTERNAL'] } },
      orderBy: { title: 'asc' },
      select: { id: true, title: true },
    }),
  ]);
  return {
    postings,
    referrals: referrals.map((r) => ({
      id: r.id,
      opportunityId: r.opportunity.id,
      opportunityStatus: r.opportunity.status,
      stageName: r.opportunity.stage.name,
      contactName: r.contact.name,
      headline: r.contact.headline,
      email: r.contact.emails[0] ?? null,
      postingTitle: r.posting?.title ?? null,
      referrerName: r.referringUser.name,
      relationship: r.relationship,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function loadPostingsPage(input: { status?: string; state?: string; q?: string; client?: string }) {
  const ctx = await requireSession();
  const archived = input.status === 'archived';
  const stateFilter = input.state ?? '';
  const q = (input.q ?? '').slice(0, 120);
  const client = (input.client ?? '').slice(0, 100);
  const [postings, org, requisitions] = await Promise.all([
    listPostings(ctx),
    db.organization.findUnique({
      where: { id: ctx.orgId },
      select: { kind: true, slug: true, logoFileId: true, name: true, requirePostingApproval: true },
    }),
    db.requisition.findMany({
      where: { orgId: ctx.orgId },
      orderBy: [{ state: 'asc' }, { createdAt: 'desc' }],
      include: { _count: { select: { postings: true } } },
    }),
  ]);
  const isAgency = org?.kind === 'AGENCY';
  const needle = q.trim().toLowerCase();
  const rows = postings.filter((p) => {
    if (archived ? p.state !== 'CLOSED' : p.state === 'CLOSED') return false;
    if (!archived && stateFilter === 'active' && p.state !== 'INTERNAL' && p.state !== 'PUBLISHED') return false;
    if (!archived && stateFilter && stateFilter !== 'active' && p.state !== stateFilter) return false;
    if (client && p.clientCompany?.id !== client) return false;
    if (!needle) return true;
    return [p.title, p.clientCompany?.name, p.department?.name, p.location]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(needle));
  });
  return {
    archived,
    stateFilter,
    client,
    clientOptions: Array.from(new Map(postings.flatMap(({ clientCompany }) => clientCompany ? [[clientCompany.id, clientCompany.name] as const] : [])))
      .sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')),
    q,
    isAgency,
    canEditPostings: canManageRecruiting(ctx),
    canViewClients: isAgency && ['SUPER_ADMIN', 'ADMIN', 'TEAM_MEMBER'].includes(ctx.accessRole),
    isAdmin: ctx.accessRole === 'SUPER_ADMIN' || ctx.accessRole === 'ADMIN',
    org: org
      ? {
          kind: org.kind,
          slug: org.slug,
          logoFileId: org.logoFileId,
          name: org.name,
          requirePostingApproval: org.requirePostingApproval,
        }
      : null,
    drafts: postings
      .filter((p) => p.state === 'DRAFT' || p.state === 'PENDING_APPROVAL')
      .map((p) => ({ id: p.id, title: p.title })),
    rows: rows.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      state: p.state,
      workplaceType: p.workplaceType,
      commitment: p.commitment,
      location: p.location,
      logoFileId: p.logoFileId,
      requisitionId: p.requisitionId,
      orgLabel: (isAgency ? p.clientCompany?.name : p.department?.name) ?? org?.name ?? '—',
    })),
    openReqs: requisitions
      .filter((r) => r.state !== 'CLOSED')
      .map((r) => ({ id: r.id, code: r.code })),
    requisitions: requisitions.map((r) => ({
      id: r.id,
      code: r.code,
      title: r.title,
      state: r.state,
      openings: r.openings,
      filled: r.filled,
      backfill: r.backfill,
      postingCount: r._count.postings,
    })),
  };
}
