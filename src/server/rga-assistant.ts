import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { actorOf, emitEvent } from '@/server/events';
import { reserveRequest } from '@/server/request-limit';
import { assistantChat, assistantFailureCode, assistantFailureMessage, assistantLimits, assistantMiningLimit, assistantProvider, classifyProfessionalEvidence } from '@/server/assistant-provider';
import type { CorpusAnswer } from '@/server/ai';

import {
  cleanMiningRequirements, containsProfessionalTerms, hasProtectedCriterion, miningPageSize,
  miningPatterns, parseMiningQuestion, providerEvidence, type MiningCriteria,
} from '@/lib/assistant-search';
import { likePattern } from '@/server/lists/pipeline';
async function reserve(orgId: string) {
  const {daily,monthly} = assistantLimits();
  const day = new Date().toISOString().slice(0,10);
  if (!daily || !monthly) return false;
  return await reserveRequest('rga-assistant-global-day',[day],daily,86400000)
    && await reserveRequest('rga-assistant-global-month',[day.slice(0,7)],monthly,31*86400000)
    && await reserveRequest('rga-assistant-org-day',[orgId,day],daily,86400000);
}
async function log(ctx: SessionContext, success: boolean, tokens: number | null, count: number, test = false, failure: string | null = null, execution?: 'local', latencyMs?: number, localMs?: number) {
  const config = execution === 'local' ? null : assistantProvider();
  await db.$transaction(async tx => {
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: test ? 'assistant.tested' : 'assistant.queried',
      subjectType: 'organization', subjectId: ctx.orgId,
      payload: { success, provider: config?.provider ?? 'local', model: config?.model ?? null, tokens, count, failure, latencyMs: latencyMs ?? null, localMs: localMs ?? null } });
  });
}
// Operational queries never leave the ATS or reserve provider credits.
export function operationalIntent(question: string): 'open_list' | 'open_count' | 'contacts_count' | null {
  const text = question.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[?!.,:]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(?:me mostre|mostre|liste|listar|quais sao|quais|exiba|ver) (?:as )?(?:nossas )?vagas (?:abertas|ativas|em andamento)(?: (?:atualmente|hoje))?$/.test(text) ||
      /^vagas (?:abertas|ativas|em andamento)$/.test(text)) return 'open_list';
  if (/^(?:quantas vagas (?:abertas|ativas|em andamento)(?: temos| existem)?|quantas vagas temos (?:abertas|ativas|em andamento)|quantidade de vagas (?:abertas|ativas|em andamento))(?: (?:atualmente|hoje))?$/.test(text)) return 'open_count';
  if (/^(?:quantos (?:candidatos|profissionais|talentos)(?: cadastrados)? (?:temos|existem|estao cadastrados)|quantos (?:candidatos|profissionais|talentos) temos cadastrados|quantidade de (?:candidatos|profissionais|talentos) cadastrados)$/.test(text)) return 'contacts_count';
  return null;
}

export async function askOperationalQuestion(ctx: SessionContext, question: string): Promise<CorpusAnswer | null> {
  requireRecruitingAccess(ctx);
  const intent = operationalIntent(question);
  if (!intent) return null;
  if (intent === 'contacts_count') {
    const count = await db.contact.count({ where: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false,
      opportunities: { none: { orgId: ctx.orgId, confidential: true } } } });
    return { answer: 'Total de profissionais cadastrados (sem anonimização, bloqueio de retenção ou participação confidencial): ' + count.toLocaleString('pt-BR') + '.', sources: [] };
  }
  const where: Prisma.PostingWhereInput = { orgId: ctx.orgId, state: { in: ['PUBLISHED', 'INTERNAL'] } };
  if (intent === 'open_count') {
    const count = await db.posting.count({ where });
    return { answer: count.toLocaleString('pt-BR') + ' vaga(s) aberta(s), publicadas ou internas. Rascunhos, aguardando aprovação e encerradas não estão incluídas.', sources: [] };
  }
  const [count, rows] = await db.$transaction([
    db.posting.count({ where }),
    db.posting.findMany({ where, orderBy: [{ title: 'asc' }, { id: 'asc' }], take: 100, select: { title: true, location: true, state: true } }),
  ]);
  const lines = rows.map((row, i) => (i + 1) + '. ' + row.title + (row.location ? ' — ' + row.location : '') + (row.state === 'INTERNAL' ? ' (interna)' : ' (publicada)'));
  return { answer: count ? count.toLocaleString('pt-BR') + ' vaga(s) aberta(s).\n\n' + lines.join('\n') + (count > rows.length ? '\n\nExibindo as primeiras 100; consulte a página de vagas para todas.' : '') : 'Nenhuma vaga publicada ou interna está aberta no momento.', sources: [] };
}

type EvidenceStatus = 'found' | 'mention' | 'negative' | 'missing';

export type MiningEvidence = {
  requirement: string;
  status: EvidenceStatus;
  snippet?: string;
  source?: string;
  groqContext?: 'practice' | 'mention' | 'unclear';
};
type MiningProfile = {
  id: string; name: string; city: string | null; state: string | null;
  headline: string | null; resumeFileId: string | null; experience: string | null;
  skills: string | null; education: string | null; cv: string | null;
};
export type MiningResult = {
  criteria: MiningCriteria;
  candidates: (Pick<MiningProfile, 'id' | 'name' | 'city' | 'state' | 'headline' | 'resumeFileId'> & { evidence: MiningEvidence[] })[];
  mode: 'local' | 'groq';
  message: string | null;
  page: number;
  next: boolean;
};

const retrievalLimit = 180;
const practice = /\b(?:experiencia|atuacao|atuei|trabalhei|responsavel|realizei|executava|realizava|atividades|possuo|conclui|formado|certificado|certificacao|formacao)\b/;
const interest = /\b(?:objetivo|pretendo|interesse|busco|procuro|desejo|almejo|aprender)\b/;
const negation = /\b(?:sem (?:experiencia|cnh|habilitacao)|nao (?:tenho|possuo|trabalhei|atuei|realizei|exerci)(?!\s+(?:dificuldade|problema|restricao)))\b/;
const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function findEvidence(profile: MiningProfile, requirements: string[]) {
  const fields = [
    ...profile.cv?.split(/\r?\n|\r|\f|[;.!?](?=\s|$)|\s+mas\s+/i).flatMap(line => line.match(/.{1,400}(?:\s|$)|.{1,400}/gu) ?? [])?.map(line => ({
      source: 'Texto CV', line: line.trim(), type: 'cv',
    })) ?? [],
    { source: 'Experiência no cadastro', line: profile.experience, type: 'professional' },
    { source: 'Competências no cadastro', line: profile.skills, type: 'professional' },
    { source: 'Formação no cadastro', line: profile.education, type: 'professional' },
    { source: 'Cargo de interesse no cadastro', line: profile.headline, type: 'interest' },
  ];
  return requirements.map((requirement): MiningEvidence => {
    const patterns = miningPatterns(requirement);
    let best: MiningEvidence = { requirement, status: 'missing' };
    for (const { source, line, type } of fields) {
      if (!line) continue;
      const normalized = fold(line);
      const denial = normalized.match(negation);
      const exactNegation = denial?.index !== undefined && patterns.some(words => containsProfessionalTerms(normalized.slice(denial.index!), words));
      const generalNoLicense = /\b(?:cnh|carteira nacional de habilitacao)\b/.test(fold(requirement)) &&
        /\b(?:sem|nao (?:tenho|possuo))\s+(?:a\s+)?(?:cnh|habilitacao|carteira nacional de habilitacao)\b(?!\s*(?:categoria\s*)?[a-e]\b)/.test(normalized);
      if (!generalNoLicense && !patterns.some(words => containsProfessionalTerms(normalized, words))) continue;
      const status = exactNegation || generalNoLicense ? 'negative' : type === 'interest' || interest.test(normalized) ? 'mention' :
        type === 'professional' || (practice.test(normalized) && !/\b(?:curso|treinamento)\b/.test(normalized) || /\b(?:conclui|certificad[oa]|formado)\b/.test(normalized)) ? 'found' : 'mention';
      const evidence = { requirement, status, snippet: line.slice(0, 400), source } as const;
      if (status === 'negative') return evidence;
      if (status === 'found' || best.status === 'missing') best = evidence;
    }
    return best;
  });
}

export async function mineProfessionalProfiles(ctx: SessionContext, input: MiningCriteria, page = 1, useGroq = false): Promise<MiningResult> {
  requireRecruitingAccess(ctx);
  const criteria = {
    requirements: cleanMiningRequirements(input.requirements),
    city: input.city.trim().slice(0, 100),
    states: [...new Set(input.states.filter(state => /^(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/.test(state)))],
  };
  const result: MiningResult = { criteria, candidates: [], mode: 'local', message: null, page: Math.max(1, Math.min(15, Math.trunc(page) || 1)), next: false };
  if (input.requirements.some(hasProtectedCriterion) || hasProtectedCriterion(input.city)) {
    return { ...result, message: 'Use apenas requisitos profissionais e a localidade da vaga. Revise os critérios informados.' };
  }
  if (!criteria.requirements.length && !criteria.city && !criteria.states.length) {
    return { ...result, message: 'Informe pelo menos um requisito profissional, cidade ou UF.' };
  }

  const start = performance.now();
  const words = [...new Set(criteria.requirements.flatMap(requirement => miningPatterns(requirement).flat()).filter(word => word.length >= 3))];
  const query = words.map(word => word + ':*').join(' | ');
  const hasLexicalQuery = words.length > 0;
  const rows = await db.$queryRaw<MiningProfile[]>`
    WITH query AS (SELECT to_tsquery('simple'::regconfig, ${query || 'rga_empty_query'}) AS terms),
    cv_matches AS MATERIALIZED (
      SELECT cv."contactId" AS id, ts_rank(to_tsvector('simple'::regconfig, public.rga_fold(cv.text)), query.terms) AS rank
      FROM "TalentCvText" cv CROSS JOIN query
      WHERE cv."orgId" = ${ctx.orgId} AND ${hasLexicalQuery}
        AND to_tsvector('simple'::regconfig, public.rga_fold(cv.text)) @@ query.terms
    ),
    sample AS MATERIALIZED (
      SELECT c.id, c.name, c.location AS city, c.headline, c."resumeFileId", c."createdAt",
        c."careerProfile"->>'state' AS state, c."careerProfile"->>'experience' AS experience,
        c."careerProfile"->>'skills' AS skills, c."careerProfile"->>'education' AS education, c."resumeText"
      FROM "Contact" c
      LEFT JOIN cv_matches m ON m.id = c.id
      CROSS JOIN query
      WHERE c."orgId" = ${ctx.orgId} AND NOT c."isAnonymized" AND NOT c."retentionHold"
        AND EXISTS (SELECT 1 FROM "ConsentRecord" g WHERE g."orgId" = c."orgId" AND g."contactId" = c.id AND g.purpose = 'PROFILE_STORAGE' AND g."withdrawnAt" IS NULL)
        AND NOT EXISTS (SELECT 1 FROM "Opportunity" o WHERE o."orgId" = c."orgId" AND o."contactId" = c.id AND o.confidential)
        ${criteria.city ? Prisma.sql`AND public.rga_fold(c.location) LIKE public.rga_fold(${likePattern(criteria.city)}) ESCAPE '\\'` : Prisma.empty}
        ${criteria.states.length ? Prisma.sql`AND c."careerProfile"->>'state' = ANY(${criteria.states}::text[])` : Prisma.empty}
        AND (NOT ${hasLexicalQuery} OR m.id IS NOT NULL OR
          to_tsvector('simple'::regconfig, public.rga_fold(concat_ws(' ', c.headline, c."careerProfile"->>'experience',
            c."careerProfile"->>'skills', c."careerProfile"->>'education', c."resumeText"))) @@ query.terms)
      ORDER BY coalesce(m.rank, 0) DESC, c."createdAt" DESC, c.id
      LIMIT ${retrievalLimit}
    )
    SELECT sample.id, sample.name, sample.city, sample.state, sample.headline, sample."resumeFileId",
      sample.experience, sample.skills, sample.education, coalesce(cv.text, sample."resumeText") AS cv FROM sample
    LEFT JOIN "TalentCvText" cv ON cv."contactId" = sample.id AND cv."orgId" = ${ctx.orgId}
    ORDER BY sample."createdAt" DESC, sample.id
  `;
  const ranked = rows.map(row => {
    const { id, name, city, state, headline, resumeFileId } = row;
    return { id, name, city, state, headline, resumeFileId, evidence: findEvidence(row, criteria.requirements) };
  }).filter(row => !hasLexicalQuery || row.evidence.some(e => e.status !== 'missing'));
  const found = (candidate: typeof ranked[number]) => candidate.evidence.filter(e => e.status === 'found').length;
  ranked.sort((a, b) => found(b) - found(a));
  const first = (result.page - 1) * miningPageSize;
  result.candidates = ranked.slice(first, first + miningPageSize);
  result.next = ranked.length > first + miningPageSize;
  const localMs = Math.round(performance.now() - start);
  const config = assistantProvider();
  if (!useGroq || config?.provider !== 'groq' || !result.candidates.length) {
    if (useGroq && config?.provider !== 'groq') result.message = 'Groq indisponível ou ainda sem configuração. Exibindo a pré-seleção local.';
    await log(ctx, true, null, result.candidates.length, false, null, 'local', localMs, localMs);
    return result;
  }
  const budget = assistantMiningLimit();
  const excerpts = result.candidates.slice(0, budget).flatMap((candidate, i) => candidate.evidence.flatMap((e, j) => {
    if (!e.snippet || e.status === 'negative') return [];
    const skill = providerEvidence(e.requirement, candidate.name);
    const excerpt = providerEvidence(e.snippet, candidate.name);
    return skill && excerpt ? [{ candidate: i + 1, requirement: j + 1, skill, excerpt }] : [];
  })).slice(0, 24);
  try {
    if (!excerpts.length) {
      result.message = 'A pré-seleção local está disponível. Nenhum trecho profissional foi encaminhado ao Groq.';
      await log(ctx, true, null, result.candidates.length, false, null, 'local', localMs, localMs);
      return result;
    }
    if (!await reserve(ctx.orgId)) {
      result.message = 'Cota do Assistente RGA atingida. Exibindo a pré-seleção local.';
      await log(ctx, false, null, result.candidates.length, false, 'limit', 'local', localMs, localMs);
      return result;
    }
    const { labels, tokens } = await classifyProfessionalEvidence(excerpts);
    for (const label of labels) result.candidates[label.candidate - 1].evidence[label.requirement - 1].groqContext = label.context;
    result.mode = 'groq';
    await log(ctx, true, tokens, new Set(excerpts.map(e => e.candidate)).size, false, null, undefined, Math.round(performance.now() - start), localMs);
  } catch (error) {
    const code = assistantFailureCode(error);
    result.message = assistantFailureMessage(code) + ' Exibindo a pré-seleção local.';
    await log(ctx, false, null, new Set(excerpts.map(e => e.candidate)).size, false, code, undefined, Math.round(performance.now() - start), localMs).catch(() => {});
  }
  return result;
}

export async function askProfessionalProfiles(ctx: SessionContext, question: string): Promise<CorpusAnswer> {
  requireRecruitingAccess(ctx);
  if (hasProtectedCriterion(question)) return { answer: 'Use apenas critérios profissionais e a localidade da vaga.', sources: [] };
  const result = await mineProfessionalProfiles(ctx, parseMiningQuestion(question), 1, true);
  return {
    answer: [result.candidates.length ? 'Confira os trechos e o contexto de cada requisito.' : 'Nenhum perfil autorizado encontrado.', result.message].filter(Boolean).join(' '),
    mining: result,
    sources: result.candidates.map(candidate => ({
      kind: 'profile',
      contactId: candidate.id,
      contactName: candidate.name,
      opportunityId: null,
      title: [candidate.headline, candidate.city, candidate.state].filter(Boolean).join(' · ') || 'Perfil profissional',
      snippet: candidate.evidence.flatMap(e => e.snippet ? [e.source + ': ' + e.snippet] : []).join(' · '),
    })),
  };
}

export async function testAssistant(ctx: SessionContext) {
  if (!isAdmin(ctx)) return {ok:false, code:'not_configured'};
  if (!assistantProvider()) return {ok:false, code:'not_configured'};
  if (!await reserveRequest('rga-assistant-test',[ctx.orgId],3,3600000) || !await reserve(ctx.orgId)) return {ok:false, code:'limit'};
  try {
    const result = assistantProvider()?.provider === 'groq'
      ? await classifyProfessionalEvidence([{ candidate: 1, requirement: 1, skill: 'estoque', excerpt: 'atuei controle estoque' }])
      : await assistantChat('Qual perfil informou interesse em auxiliar administrativo?', [{ n: 1, professional: 'Cargo informado: auxiliar administrativo. UF: AM.' }]);
    await log(ctx,true,result.tokens,1,true); return {ok:true, code:null};
  } catch (error) { const code = assistantFailureCode(error); await log(ctx,false,null,1,true,code).catch(() => {}); console.warn('[assistant] test failure:',code); return {ok:false,code}; }
}
