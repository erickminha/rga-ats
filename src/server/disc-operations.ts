import { operationalConditions, operationalLabels } from './operational-pipeline';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { authorizedDiscKey } from '@/lib/native-disc';
import { assistantProvider, directChat } from './assistant-provider';
import { realDiscAvailable } from './native-disc';
import { actorOf, emitEvent } from './events';
import { mailReady } from './quick-review';
import { reserveRequest } from './request-limit';
import { sendPrivateEmail } from './email';
import type { CorpusAnswer } from './ai';

const intents = ['disc_pending', 'disc_done', 'interviewToday', 'interviewFuture', 'interviewed', 'opinion', 'references', 'stale', 'other'] as const;
type Intent = Exclude<typeof intents[number], 'other'>;
const isIntent = (value: unknown): value is Intent => value !== 'other' && intents.some(i => i === value);
const schema = { type: 'object', additionalProperties: false, required: ['intent','posting'],
  properties: { intent: { type: 'string', enum: intents }, posting: { type: 'string' } } };
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();

async function route(question: string, reserve: () => Promise<boolean>): Promise<{ intent: Intent; title: string } | null> {
  const text = fold(question);
  const config = assistantProvider();
  if (config?.provider === 'groq' && await reserve()) {
    try {
      const { value } = await directChat(config, {
        model: config.model, max_completion_tokens: 512,
        response_format: { type: 'json_schema', json_schema: { name: 'operacao', strict: true, schema } },
        messages: [
          { role: 'system', content: 'Classifique a pergunta sem executar ações. disc_pending = convites DISC aguardando resposta. disc_done = DISC respondido. interviewToday = entrevistas de hoje, interviewFuture = a partir de amanhã, interviewed = já entrevistados, opinion = parecer pendente, references = referências pendentes, stale = sem movimentação há sete dias. Copie em posting somente o título literal da vaga ou vazio se nenhuma. Para restrições adicionais ou dúvida use other.' },
          { role: 'user', content: question },
        ],
      });
      if (value && typeof value === 'object' && 'intent' in value && value.intent === 'other') return null;
      if (value && typeof value === 'object' && 'intent' in value && 'posting' in value &&
          Object.keys(value).length === 2 && typeof value.posting === 'string' && text.includes(fold(value.posting)) &&
          isIntent(value.intent) &&
          (value.posting.trim() || !/\b(vaga|cargo|funcao)\b/.test(text))) {
        return { intent: value.intent, title: fold(value.posting) };
      }
    } catch { /* Local classification remains available during provider outages. */ }
  }
  const pending = /pendente|falta|aguard|sem resposta|nao (?:responde|conclu|finaliz)|cobrar/.test(text);
  const title = text.match(/\b(?:vaga|cargo|funcao)\s+(?:de\s+|para\s+)?(.+?)\s*[?.!]*$/)?.[1] ?? '';
  if (!title && /\b(vaga|cargo|funcao)\b/.test(text)) return null;
  if (/\bdisc\b/.test(text)) {
    if (pending) return { intent: 'disc_pending', title };
    if (/respondeu|responderam|conclui|finaliz|respondido/.test(text)) return { intent: 'disc_done', title };
  }
  if (/entrevista/.test(text)) {
    if (/hoje/.test(text)) return { intent: 'interviewToday', title };
    if (/futura|proxima/.test(text)) return { intent: 'interviewFuture', title };
    if (/entrevistad|realizada/.test(text)) return { intent: 'interviewed', title };
  }
  if (pending && /parecer/.test(text)) return { intent: 'opinion', title };
  if (pending && /referencia/.test(text)) return { intent: 'references', title };
  if (/sem movimentacao.*(7|sete) dias/.test(text)) return { intent: 'stale', title };
  return null;
}

function discScope(orgId: string, pending: boolean, postingId?: string): Prisma.NativeDiscWhereInput {
  return { simulation: false, cancelledAt: null,
    ...(pending ? { submittedAt: null, expiresAt: { gt: new Date() } } : { submittedAt: { not: null } }),
    opportunity: { orgId, postingId, status: 'ACTIVE', confidential: false,
      contact: { orgId, isAnonymized: false, retentionHold: false },
      posting: { orgId, state: { not: 'CLOSED' } } } };
}

export async function workflowAnswer(ctx: SessionContext, question: string, reserve: () => Promise<boolean>): Promise<CorpusAnswer> {
  requireRecruitingAccess(ctx);
  const result = await route(question, reserve);
  if (!result) return { answer: 'Especifique a situação e o título da vaga. Exemplo: quem falta responder o DISC na vaga de Mecânico?', sources: [] };
  const { intent, title } = result;
  let postingId: string | undefined;
  if (title) {
    const jobs = await db.$queryRaw<{id:string}[]>`
      SELECT id FROM "Posting" WHERE "orgId" = ${ctx.orgId} AND state <> 'CLOSED'
      AND public.rga_fold(trim(title)) = ${title} LIMIT 2`;
    if (jobs.length !== 1) return { answer: jobs.length ? 'Há vagas com o mesmo título. Confira o funil de cada vaga.' : 'Não encontrei uma vaga ativa com esse título.', sources: [] };
    postingId = jobs[0].id;
  }
  if (intent !== 'disc_pending' && intent !== 'disc_done') {
    const { orgId } = ctx;
    const filter = operationalConditions(orgId, new Date(), [], [], [])[intent];
    const rows = await db.opportunity.findMany({
      where: { orgId, postingId, status: 'ACTIVE', confidential: false, ...filter,
        contact: { orgId, isAnonymized: false, retentionHold: false }, posting: { orgId, state: { not: 'CLOSED' } } },
      orderBy: { id: 'asc' },
      select: { id: true, contact: { select: { name: true } }, posting: { select: { title: true } } },
    });
    const label = operationalLabels[intent];
    return { answer: label + ' · ' + rows.length, sources: rows.map(row => ({
      kind: 'profile', contactName: row.contact.name, opportunityId: row.id, title: row.posting!.title, snippet: label,
    })) };
  }
  const pending = intent === 'disc_pending';
  const rows = await db.nativeDisc.findMany({ where: discScope(ctx.orgId, pending, postingId),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], distinct: ['opportunityId'],
    select: { id: true, opportunityId: true, opportunity: { select: {
      contact: { select: { name: true } }, posting: { select: { title: true } } } } } });
  const state = pending ? 'aguardando resposta' : 'respondido';
  return { answer: rows.length + ' participação(ões) com DISC ' + state + '.',
    sources: rows.map(r => ({ opportunityId: r.opportunityId, contactName: r.opportunity.contact.name,
      title: r.opportunity.posting!.title, kind: 'profile', snippet: 'DISC ' + state })),
    ...(pending && rows.length ? { reminders: rows.map(r => r.id) } : {}) };
}

// Only hashes of invitation tokens are stored. Keep the original link and
// any saved answers valid, without ever exposing a token to the assistant.
export async function remindPending(ctx: SessionContext, ids: string[]) {
  requireRecruitingAccess(ctx);
  if (!Array.isArray(ids) || !ids.length || ids.length > 25 || ids.some(id => typeof id !== 'string' || !id)) throw new Error('Lote inválido.');
  if (!mailReady() || !realDiscAvailable(ctx.orgId)) throw new Error('Confira a configuração de envio e do DISC oficial.');
  let sent = 0;
  for (const id of new Set(ids)) {
    const row = await db.nativeDisc.findFirst({ where: { id, ...discScope(ctx.orgId, true) },
      select: { scoringKey: true, opportunityId: true, opportunity: { select: { posting: { select: { title: true } },
        contact: { select: { emails: true, emailOptOutAt: true } } } } } });
    const toEmail = row?.opportunity.contact.emails[0];
    if (!row || !authorizedDiscKey(row.scoringKey) || row.opportunity.contact.emailOptOutAt || !toEmail ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) || /\.invalid$/i.test(toEmail) ||
        !await reserveRequest('disc-reminder', [ctx.orgId,id], 1, 86400000)) continue;
    try {
      await sendPrivateEmail({ toEmail, subject: 'Lembrete da avaliação DISC · RGA',
        body: 'Sua avaliação DISC para a vaga de ' + row.opportunity.posting!.title + ' aguarda resposta. Acesse o link do convite individual que enviamos para continuar.' });
      sent++;
    } catch { /* Report individual failures without resending successful messages. */
      await db.$transaction(tx => emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.reminder_failed',
        subjectType: 'opportunity', subjectId: row.opportunityId, payload: { assessmentId: id } }));
      continue;
    }
    await db.$transaction(tx => emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.reminded',
      subjectType: 'opportunity', subjectId: row.opportunityId, payload: { assessmentId: id } }));
  }
  return sent;
}
