import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { pickTalentFilters, type TalentFilters } from '@/lib/talent-search';
import { parseSalary, phoneDigits } from '@/lib/talent-profile';
import { likePattern } from '@/server/lists/pipeline';
import { TalentProfileError } from '@/server/talent-profile';

const ARCHIVE = 'PROFILE_STORAGE';
const limit = 30;

const hasResume = Prisma.sql`EXISTS (SELECT 1 FROM "StoredFile" f
  WHERE f."orgId" = c."orgId" AND f."deletePendingAt" IS NULL
    AND (f.id = c."resumeFileId" OR (f."contactId" = c.id AND f."resumeVersion")))`;
const hasHistory = Prisma.sql`EXISTS (SELECT 1 FROM "Opportunity" o WHERE o."orgId" = c."orgId" AND o."contactId" = c.id)`;
const hasActive = Prisma.sql`EXISTS (SELECT 1 FROM "Opportunity" o
  WHERE o."orgId" = c."orgId" AND o."contactId" = c.id AND o.status = 'ACTIVE' AND o."postingId" IS NOT NULL)`;
const hasConsent = Prisma.sql`EXISTS (SELECT 1 FROM "ConsentRecord" g
  WHERE g."orgId" = c."orgId" AND g."contactId" = c.id AND g.purpose::text = ${ARCHIVE})`;
const eligible = Prisma.sql`(NOT c."retentionHold" AND EXISTS (
  SELECT 1 FROM "ConsentRecord" g WHERE g."orgId" = c."orgId" AND g."contactId" = c.id
    AND g.purpose::text = ${ARCHIVE} AND g."withdrawnAt" IS NULL
))`;

function textMatch(expression: Prisma.Sql, value: string) {
  return Prisma.sql`public.rga_fold(${expression}) LIKE public.rga_fold(${likePattern(value)}) ESCAPE '\\'`;
}

const nameKey = Prisma.sql`trim(regexp_replace(public.rga_fold(c.name), '[^[:alnum:]]+', ' ', 'g'))`;
export function identityRank(query: string) {
  const words = query.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (!words.length) return Prisma.sql`0`;
  const normalized = words.join(' ');
  const digits = phoneDigits(query);
  const phone = /^[0-9+().\s-]+$/.test(query) && digits.length >= 5
    ? Prisma.sql`WHEN EXISTS (SELECT 1 FROM unnest(c.phones || ARRAY[coalesce(c."careerProfile"->>'whatsapp','')]) p
      WHERE regexp_replace(p, '[^0-9]', '', 'g') LIKE ${'%' + digits + '%'}) THEN 3` : Prisma.empty;
  const matches = words.map(word => Prisma.sql`strpos(${nameKey}, ${word}) > 0`);
  return Prisma.sql`CASE WHEN ${nameKey} = ${normalized} THEN 4
    WHEN lower(trim(${query})) = ANY(SELECT lower(e) FROM unnest(c.emails) e) THEN 4
    ${phone}
    WHEN starts_with(${nameKey}, ${normalized}) THEN 3
    WHEN ${Prisma.join(matches, ' AND ')} THEN 2 ELSE 0 END`;
}
const readableCv = Prisma.sql`${eligible} AND NOT EXISTS (SELECT 1 FROM "Opportunity" o
  WHERE o."orgId" = c."orgId" AND o."contactId" = c.id AND o.confidential)`;

export const sourceDates = Prisma.sql`LEFT JOIN LATERAL (
        SELECT bool_or(r.created) AS imported, min(public.rga_source_timestamp(r.snapshot->'origemPlanilha'->>'dataOrigem')) AS original
        FROM "ImportRef" r WHERE r."orgId" = c."orgId" AND r.kind = 'contact' AND r."internalId" = c.id
      ) source ON true`;
export const registeredAt = Prisma.sql`CASE WHEN source.imported THEN source.original ELSE coalesce(source.original, c."createdAt") END`;

// Each branch uses its own GIN index. Keep CV permissions outside the
// document lookup so PostgreSQL can find matching files once per query.
export function professionalMatch(orgId: string, query: string, forReuse: boolean) {
  const terms = Prisma.sql`plainto_tsquery('pg_catalog.portuguese', public.rga_pt(${query}))`;
  const pattern = Prisma.sql`public.rga_fold(${likePattern(query)})`;
  const profile = Prisma.sql`public.rga_professional(c.name,c.headline,c.location,c.tags,c."careerProfile")`;
  const text = Prisma.sql`public.rga_talent_text(c.name,c.headline,c.location,c.emails,c.phones,c.tags,c."careerProfile")`;
  const similar = /^[\p{L}]{6,}$/u.test(query) ? Prisma.sql`OR ${text} %>> public.rga_fold(${query})` : Prisma.empty;
  return Prisma.sql`c.id IN (
    WITH hits AS MATERIALIZED (
      SELECT c.id, false AS restricted FROM "Contact" c
      WHERE c."orgId" = ${orgId} AND NOT c."isAnonymized"
        AND (public.rga_vector(${profile}) @@ ${terms} OR ${text} LIKE ${pattern} ${similar})
      UNION ALL
      SELECT c.id, ${forReuse} FROM "Contact" c
      WHERE c."orgId" = ${orgId} AND NOT c."isAnonymized" AND c."resumeText" IS NOT NULL
        AND (public.rga_vector(c."resumeText") @@ ${terms} OR public.rga_fold(c."resumeText") LIKE ${pattern})
      UNION ALL
      SELECT f."contactId", ${forReuse} FROM "StoredFile" f
      WHERE f."orgId" = ${orgId} AND f."resumeVersion" AND f."deletePendingAt" IS NULL AND f."resumeContent" IS NOT NULL
        AND (public.rga_vector(f."resumeContent") @@ ${terms} OR public.rga_fold(f."resumeContent") LIKE ${pattern})
      UNION ALL
      SELECT cv."contactId", true FROM "TalentCvText" cv WHERE cv."orgId" = ${orgId}
        AND (public.rga_vector(cv.text) @@ ${terms} OR public.rga_fold(cv.text) LIKE ${pattern})
      UNION ALL
      SELECT t."contactId", true FROM "TalentSummary" t WHERE t."orgId" = ${orgId}
        AND public.rga_fold(t."searchText") LIKE ${pattern}
    )
    SELECT hits.id FROM hits JOIN "Contact" c ON c.id = hits.id AND c."orgId" = ${orgId}
    WHERE NOT hits.restricted OR (${readableCv})
  )`;
}

export function normalizedTerms(q: string) {
  return q.trim().replace(/\s+/g, ' ').replace(/\b([a-z]{3,}ar)es\b/gi, '$1');
}

function predicate(orgId: string, f: TalentFilters, forReuse = false) {
  const parts: Prisma.Sql[] = [];
  if (f.q && /^[\p{L}\d ]+$/u.test(f.q.trim()) && /\p{L}/u.test(f.q)) {
    parts.push(professionalMatch(orgId, normalizedTerms(f.q), forReuse));
  } else if (f.q) {
    const pattern = likePattern(f.q.trim().replace(/\s+/g, ' '));
    const canSearchDocument = forReuse ? readableCv : Prisma.sql`true`;
    const digits = phoneDigits(f.q);
    const matchPhone = /^[0-9+().\s-]+$/.test(f.q) && digits.length >= 5
      ? Prisma.sql`OR EXISTS (SELECT 1 FROM unnest(c.phones || ARRAY[coalesce(c."careerProfile"->>'whatsapp','')]) p
        WHERE regexp_replace(p, '[^0-9]', '', 'g') LIKE ${`%${digits}%`})`
      : Prisma.empty;
    parts.push(Prisma.sql`(
      ${identityRank(f.q)} > 0 OR
      (${readableCv} AND EXISTS (SELECT 1 FROM "TalentCvText" cv WHERE cv."orgId" = c."orgId" AND cv."contactId" = c.id
        AND ${textMatch(Prisma.sql`cv.text`, f.q)}))
      OR public.rga_talent_text(c.name, c.headline, c.location, c.emails, c.phones, c.tags, c."careerProfile")
        LIKE public.rga_fold(${pattern}) ESCAPE '\\'
      OR (${canSearchDocument} AND c."resumeText" IS NOT NULL AND ${textMatch(Prisma.sql`c."resumeText"`, f.q)})
      OR (${canSearchDocument} AND EXISTS (SELECT 1 FROM "StoredFile" f WHERE f."contactId" = c.id AND f."orgId" = c."orgId"
       AND f."resumeVersion" AND f."deletePendingAt" IS NULL AND f."resumeContent" IS NOT NULL
       AND public.rga_fold(f."resumeContent") LIKE public.rga_fold(${pattern}) ESCAPE '\\'))
      OR (${eligible} AND NOT EXISTS (SELECT 1 FROM "Opportunity" o WHERE o."orgId" = c."orgId" AND o."contactId" = c.id AND o.confidential) AND EXISTS (SELECT 1 FROM "TalentSummary" t WHERE t."contactId" = c.id AND t."orgId" = c."orgId"
        AND ${textMatch(Prisma.sql`t."searchText"`, f.q)}))
      ${matchPhone}
    )`);
  }
  if (f.city) parts.push(textMatch(Prisma.sql`c.location`, f.city));
  if (f.state) parts.push(Prisma.sql`c."careerProfile"->>'state' = ${f.state}`);
  if (f.area) parts.push(textMatch(Prisma.sql`c.headline`, f.area));
  if (f.skill) parts.push(textMatch(Prisma.sql`c."careerProfile"->>'skills'`, f.skill));
  if (f.salary === 'UNKNOWN' || f.salary === 'Não informado') parts.push(Prisma.sql`c."salaryExpectation" IS NULL`);
  else if (f.salary) {
    try { parts.push(Prisma.sql`c."salaryExpectation" <= ${parseSalary(f.salary)}`); }
    catch { throw new TalentProfileError('Informe o limite salarial em reais. Ex.: 3.500,00.'); }
  }
  if (f.availability === 'UNKNOWN') parts.push(Prisma.sql`coalesce(c."careerProfile"->>'availability','') = ''`);
  else if (f.availability) parts.push(Prisma.sql`c."careerProfile"->>'availability' = ${f.availability}`);
  if (f.tag) parts.push(Prisma.sql`EXISTS (SELECT 1 FROM unnest(c.tags) t WHERE public.rga_fold(t) = public.rga_fold(${f.tag}))`);
  if (f.resume === 'YES' || f.resume === 'NO') parts.push(f.resume === 'YES' ? hasResume : Prisma.sql`NOT ${hasResume}`);
  if (f.history === 'YES' || f.history === 'NO') parts.push(f.history === 'YES' ? hasHistory : Prisma.sql`NOT ${hasHistory}`);
  if (f.active === 'YES' || f.active === 'NO') parts.push(f.active === 'YES' ? hasActive : Prisma.sql`NOT ${hasActive}`);
  if (f.updated === '30' || f.updated === '90') parts.push(Prisma.sql`c."updatedAt" >= ${new Date(Date.now() - Number(f.updated) * 86_400_000)}`);
  if (f.eligibility === 'YES') parts.push(eligible);
  if (f.eligibility === 'NO') parts.push(Prisma.sql`NOT ${eligible} AND (${hasConsent} OR c."retentionHold")`);
  if (f.eligibility === 'UNKNOWN') parts.push(Prisma.sql`NOT ${hasConsent} AND NOT c."retentionHold"`);
  return parts;
}

export async function talentScope(ctx: SessionContext, filters: TalentFilters, poolId?: string, forReuse = false) {
  const where = [Prisma.sql`c."orgId" = ${ctx.orgId} AND NOT c."isAnonymized"`, ...predicate(ctx.orgId, filters, forReuse)];
  let pool = null;
  if (poolId) {
    pool = await db.talentPool.findFirst({ where: { id: poolId, orgId: ctx.orgId } });
    if (!pool) throw new TalentProfileError('Grupo indisponível.');
    if (pool.kind === 'STATIC') where.push(Prisma.sql`EXISTS (SELECT 1 FROM "_PoolMembers" m WHERE m."A" = c.id AND m."B" = ${pool.id})`);
    else if (pool.rules && typeof pool.rules === 'object' && !Array.isArray(pool.rules)) {
      where.push(...predicate(ctx.orgId, pickTalentFilters(pool.rules), forReuse));
      if (typeof pool.rules.origin === 'string') where.push(Prisma.sql`EXISTS (
        SELECT 1 FROM "Opportunity" o WHERE o."contactId" = c.id AND o."orgId" = c."orgId" AND o.origin::text = ${pool.rules.origin}
      )`);
    }
  }
  return { where, pool };
}

export async function searchTalents(ctx: SessionContext, filters: TalentFilters, { poolId, after, suggestedIds, forReuse }: { forReuse?: boolean; poolId?: string; after?: string; suggestedIds?: string[] } = {}) {
  requireRecruitingAccess(ctx);
  const { where, pool } = await talentScope(ctx, filters, poolId, forReuse);
  if (suggestedIds) where.push(Prisma.sql`c.id = ANY(${suggestedIds}::text[]) AND ${readableCv}`);
  const normalized = filters.q && normalizedTerms(filters.q);
  const rank = suggestedIds ? Prisma.sql`-array_position(${suggestedIds}::text[], c.id)` : normalized ? identityRank(normalized) : Prisma.sql`0`;
  const rows = await db.$queryRaw<{ id: string; eligible: boolean; hasResume: boolean; maskedEmail: string | null; excerpt: string | null; registeredAt: Date | null }[]>`
    WITH ranked AS (
      SELECT c.id, ${rank} AS rank, ${eligible} AS eligible, ${hasResume} AS "hasResume",
        ${registeredAt} AS "registeredAt"
      FROM "Contact" c
      ${sourceDates} WHERE ${Prisma.join(where, ' AND ')}
    ), page AS (
      SELECT * FROM ranked r
      ${after ? Prisma.sql`WHERE (r.rank, coalesce(r."registeredAt", '-infinity'), r.id) <
        (SELECT rank, coalesce("registeredAt", '-infinity'), id FROM ranked WHERE id = ${after})` : Prisma.empty}
      ORDER BY rank DESC, "registeredAt" DESC NULLS LAST, id DESC LIMIT ${limit + 1}
    )
    SELECT page.*, left(c.emails[1], 1) || '•••@' || split_part(c.emails[1], '@', 2) AS "maskedEmail", CASE WHEN ${readableCv} THEN (
      SELECT string_agg(left(line, 230), E'\n' ORDER BY pos) FROM (
        SELECT trim(part) AS line, pos FROM regexp_split_to_table(coalesce(nullif(cv.text,''), c."resumeText", (
          SELECT f."resumeContent" FROM "StoredFile" f WHERE f."orgId"=c."orgId" AND f."contactId"=c.id AND f."resumeVersion"
            AND f."deletePendingAt" IS NULL AND f."resumeContent" IS NOT NULL
          ORDER BY (f.id = c."resumeFileId") DESC NULLS LAST, f."createdAt" DESC, f.id DESC LIMIT 1
        )), '[[:cntrl:]]+|[.!?][[:space:]]+') WITH ORDINALITY fragments(part,pos)
        WHERE public.rga_fold(part) ~ '(experiencia|trabalh|atuacao|atuei|formacao|curso|competencia|habilidade|desenvolv|responsavel|graduacao|tecnic|certifica|atividade|objetivo|interesse)'
          AND part !~ '[@]|[[:digit:]]{6,}'
        ORDER BY pos LIMIT 4
      ) snippets
    ) END AS excerpt
    FROM page JOIN "Contact" c ON c.id = page.id
    LEFT JOIN "TalentCvText" cv ON cv."contactId" = c.id AND cv."orgId" = c."orgId"
    ORDER BY page.rank DESC, page."registeredAt" DESC NULLS LAST, page.id DESC
  `;
  const selected = rows.slice(0, limit);
  const people = new Map((await db.contact.findMany({
    where: { orgId: ctx.orgId, isAnonymized: false, id: { in: selected.map(({ id }) => id) } },
    select: { id: true, name: true, headline: true, location: true, careerProfile: true, salaryExpectation: true, tags: true, resumeFileId: true, updatedAt: true, talentSummary: { select: { headline: true, reviewedText: true } }, _count: { select: { opportunities: { where: { orgId: ctx.orgId, confidential: true } } } } },
  })).map((person) => [person.id, person]));
  return {
    pool,
    rows: selected.flatMap((row) => {
      const person = people.get(row.id);
      if (!person) return [];
      const { talentSummary, _count, ...profile } = person;
      return [{ ...profile, maskedEmail: row.maskedEmail, registeredAt: row.registeredAt, excerpt: row.excerpt, eligible: row.eligible && !_count.opportunities, hasResume: row.hasResume,
        summaryPreview: row.eligible && !_count.opportunities ? (talentSummary?.reviewedText ?? talentSummary?.headline)?.slice(0, 200) : undefined }];
    }),
    next: rows.length > limit ? selected.at(-1)?.id : undefined,
  };
}

export async function talentIndicators(ctx: SessionContext) {
  requireRecruitingAccess(ctx);
  const scope = { orgId: ctx.orgId, isAnonymized: false };
  const [counts, areas, cities] = await Promise.all([
    db.$queryRaw<{ total: number; resumes: number; recent: number; active: number }[]>`
      SELECT count(*)::int AS total, count(*) FILTER (WHERE ${hasResume})::int AS resumes,
        count(*) FILTER (WHERE c."updatedAt" >= now() - interval '30 days')::int AS recent,
        count(*) FILTER (WHERE ${hasActive})::int AS active
      FROM "Contact" c WHERE c."orgId" = ${ctx.orgId} AND NOT c."isAnonymized"
    `,
    db.contact.groupBy({ by: ['headline'], where: { ...scope, headline: { not: null } }, _count: { headline: true },
      orderBy: [{ _count: { headline: 'desc' } }, { headline: 'asc' }], take: 6 }),
    db.contact.groupBy({ by: ['location'], where: { ...scope, location: { not: null } }, _count: { location: true },
      orderBy: [{ _count: { location: 'desc' } }, { location: 'asc' }], take: 6 }),
  ]);
  return { counts: counts[0], areas, cities };
}
