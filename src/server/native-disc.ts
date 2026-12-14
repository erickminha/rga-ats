import { createHash, randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { positionalDiscKey, dimensions, isPilotDiscKey, pilotDiscVersion, pilotDiscConsentVersion, pilotDiscPurpose, authorizedDiscKey, discInterpretationVersion, discQualityPattern, isFlaggedDisc, isInconclusiveDisc, localDiscInterpretation, provisionalKey, questionnaireVersion, scoreDisc, simulationDiscInstrument, validDraft, validGroup, validatedDiscInterpretation, type Scores, type ScoringKey } from '@/lib/native-disc';
import { requestLimitActive, reserveRequest } from './request-limit';
import { discAiConfiguration, reserveDiscAi } from './disc-ai-settings';
import { lockIdentifiableContact } from './contact-lock';
import { sendDiscEmail } from './email';
import { discChat } from './ai-client';
import { actorOf, emitEvent } from './events';

const fingerprint = (token: string) => createHash('sha256').update(token).digest('hex');
export class DiscInviteError extends Error {}

function validatedPilotPrivacy(contact: unknown, retention: unknown) {
  if (typeof contact !== 'string' || typeof retention !== 'string') return null;
  contact = contact.trim();
  retention = retention.trim();
  if (typeof contact !== 'string' || typeof retention !== 'string' || !contact || contact.length > 254 ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact) || !retention || retention.length > 1000) return null;
  return { contact, retention };
}

export async function pilotConsentNotice(orgId: string) {
  if (!pilotDiscAvailable(orgId)) return null;
  const org = await db.organization.findUnique({ where: { id: orgId }, select: { discPilotPrivacy: true } });
  if (!org) return null;
  const saved = org.discPilotPrivacy;
  const settings = saved && typeof saved === 'object' && !Array.isArray(saved)
    ? validatedPilotPrivacy(saved.contact, saved.retention)
    : validatedPilotPrivacy(process.env.RGA_PRIVACY_CONTACT, process.env.RGA_DISC_PILOT_RETENTION_NOTICE);
  const notice = { version: pilotDiscConsentVersion, purpose: pilotDiscPurpose,
    contact: settings?.contact ?? '',
    retention: settings?.retention ?? 'Consulte a equipe da RGA pelo canal institucional que enviou o convite para informações sobre a guarda, descarte ou retirada das respostas.',
    };
  return { ...notice, configured: !!settings, digest: fingerprint(JSON.stringify(notice)) };
}

export async function savePilotPrivacy(ctx: SessionContext, form: FormData) {
  requireRecruitingAccess(ctx);
  if (!ctx.userId || !isAdmin(ctx) || !pilotDiscAvailable(ctx.orgId)) throw new DiscInviteError('Configuração restrita à administração da organização autorizada.');
  if (form.get('approved') !== 'on') throw new DiscInviteError('Confirme que o canal e o prazo de guarda foram aprovados pela RGA.');
  const settings = validatedPilotPrivacy(form.get('contact'), form.get('retention'));
  if (!settings) throw new DiscInviteError('Informe e-mail institucional válido e a regra de guarda aprovada (até 1.000 caracteres).');
  await db.$transaction(async tx => {
    await tx.organization.update({ where: { id: ctx.orgId }, data: { discPilotPrivacy: settings } });
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.pilot_privacy_configured', subjectType: 'organization', subjectId: ctx.orgId, payload: { version: pilotDiscConsentVersion } });
  });
}

export function testDiscOrganization(orgId: string) {
  return !!orgId && orgId === process.env.RGA_DISC_TEST_ORG_ID?.trim();
}

export function fictionalDiscContact(emails: string[]) {
  return emails.length > 0 && emails.every(email => email.toLowerCase().endsWith('.invalid'));
}

export function discInviteBlock({ active, closed, origin, mode }: {
  active: boolean; closed: boolean; origin?: boolean;
  mode: 'simulation' | 'pilot' | 'authorized' | null;
}) {
  if (!active) return 'Convite indisponível: a participação não está ativa.';
  if (closed) return 'Convite indisponível: a vaga está encerrada.';
  if (origin === false) return 'A administração precisa configurar a origem pública HTTPS do ATS (AUTH_URL).';
  if (!mode) return 'A organização precisa estar autorizada para emissão de convites DISC.';
  return null;
}

const available = (orgId:string) => ({ confidential: false, contact: { orgId, isAnonymized: false, retentionHold: false } } satisfies Prisma.OpportunityWhereInput);

function scoringKey(orgId: string, simulation: boolean) {
  if (simulation) return provisionalKey;
  const workspace = process.env.RGA_WORKSPACE_ID?.trim();
  if (!orgId || (workspace && orgId !== workspace)) throw new DiscInviteError('DISC oficial indisponível nesta organização.');
  const raw = process.env.RGA_DISC_APPROVED_KEY;
  if (!raw?.trim()) return positionalDiscKey;
  let input: unknown;
  try { input = JSON.parse(raw); } catch { throw new DiscInviteError('A configuração da metodologia autorizada tem formato inválido.'); }
  const key = authorizedDiscKey(input);
  if (key && key.mapping.some(group => group.some((dimension, index) => dimension !== dimensions[index]))) {
    throw new DiscInviteError('A chave oficial deve seguir D/I/S/C nos dez grupos.');
  }
  if (!key) throw new DiscInviteError('A metodologia requer instrumento, licença, evidências, chave por item e aprovação para recrutamento remoto.');
  return key;
}

export function realDiscAvailable(orgId: string) {
  try {
    scoringKey(orgId, false);
    return true;
  } catch {
    return false;
  }
}

async function checkImmutableKey(tx: Prisma.TransactionClient, orgId: string, key: ScoringKey) {
  const snapshot = authorizedDiscKey(key);
  if (!snapshot) return;
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${orgId}), hashtext(${key.version}))`;
  const previous = await tx.nativeDisc.findFirst({
    where: { simulation: false, opportunity: { orgId }, scoringKey: { path: ['version'], equals: key.version } },
    select: { scoringKey: true },
  });
  if (previous && JSON.stringify(authorizedDiscKey(previous.scoringKey)) !== JSON.stringify(snapshot)) {
    throw new DiscInviteError('A versão da metodologia já foi usada com outra configuração. Publique uma nova versão aprovada.');
  }
}

export function pilotDiscAvailable(orgId: string) {
  return !!orgId && (orgId === process.env.RGA_WORKSPACE_ID?.trim() || testDiscOrganization(orgId));
}

export async function pilotDiscUsage(orgId: string) {
  const [issued, completed] = await Promise.all([
    db.event.count({ where: { orgId, verb: 'disc.pilot_invited' } }),
    db.event.count({ where: { orgId, verb: 'disc.pilot_submitted' } }),
  ]);
  return { issued, completed };
}

/** Single staff-facing entry point: the server selects the appropriate stored key. */
export async function createStandardDiscInvite(ctx: SessionContext, opportunityId: string, days: number) {
  requireRecruitingAccess(ctx);
  const candidate = await db.opportunity.findFirst({
    where: { id: opportunityId, orgId: ctx.orgId, ...available(ctx.orgId) },
    select: { contact: { select: { emails: true } } },
  });
  if (!candidate) throw new DiscInviteError('Participação indisponível.');
  const simulation = testDiscOrganization(ctx.orgId) && fictionalDiscContact(candidate.contact.emails);
  const invite = await createDiscInvite(ctx, opportunityId, days, simulation);
  return { ...invite, simulation, pilot:false };
}

export async function createDiscInvite(ctx: SessionContext, opportunityId: string, days: number, simulation: boolean, pilot = false, expected?: { postingId: string; stageId: string }) {
  requireRecruitingAccess(ctx);
  if (!ctx.userId || !Number.isInteger(days) || days < 1 || days > 30) throw new DiscInviteError('Informe um prazo entre 1 e 30 dias.');
  if (pilot && !pilotDiscAvailable(ctx.orgId)) throw new DiscInviteError('A validação experimental está indisponível nesta organização.');
  if (pilot) simulation = true;
  const opportunity = await db.opportunity.findFirst({
    where: { id: opportunityId, orgId: ctx.orgId, ...available(ctx.orgId), posting: { orgId: ctx.orgId } },
    select: { contactId: true, status: true, posting: { select: { title: true, state: true } }, org: { select: { name: true, whatsappTemplates: true } },
      contact: { select: { name: true, emails: true, phones: true, careerProfile: true } } },
  });
  if (!opportunity?.posting) throw new DiscInviteError('Participação indisponível.');
  const block = discInviteBlock({ active: opportunity.status === 'ACTIVE', closed: opportunity.posting.state === 'CLOSED',
    mode: pilot ? 'pilot' : simulation ? 'simulation' : 'authorized' });
  if (block) throw new DiscInviteError(block);
  if (simulation && !pilot && (!testDiscOrganization(ctx.orgId) || !fictionalDiscContact(opportunity.contact.emails))) {
    throw new DiscInviteError('A chave provisória está restrita à organização de teste e a e-mails fictícios .invalid.');
  }
  const key = pilot ? { version: pilotDiscVersion } : scoringKey(ctx.orgId, simulation);
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + days * 86400000);
  const inviteId = await db.$transaction(async tx => {
    if (!await lockIdentifiableContact(tx, ctx.orgId, opportunity.contactId) ||
        !await tx.opportunity.findFirst({ where: { id: opportunityId, orgId: ctx.orgId, status: 'ACTIVE', ...available(ctx.orgId), posting: { orgId: ctx.orgId, state: { not: 'CLOSED' } } }, select: { id: true } })) {
      throw new DiscInviteError('A participação mudou ou a vaga foi encerrada. Atualize a Central DISC.');
    }
    if (expected && !await tx.opportunity.count({ where: {
      id: opportunityId, orgId: ctx.orgId, ...expected, contactId: opportunity.contactId,
      nativeDiscs: { none: { cancelledAt: null, OR: [{ submittedAt: { not: null } }, { expiresAt: { gt: new Date() } }] } },
      NOT: { recruitingAssessment: { disc: { path: ['complete'], equals: true } } },
    } })) throw new DiscInviteError('A participação mudou ou já possui DISC. Confira o perfil.');
    if (!simulation && 'mapping' in key) await checkImmutableKey(tx, ctx.orgId, key);
    await tx.nativeDisc.updateMany({ where: { opportunityId, opportunity: { orgId: ctx.orgId }, submittedAt: null, cancelledAt: null, ...(pilot ? { simulation: true, scoringKey: { path: ['version'], equals: pilotDiscVersion } } : { OR: [{ simulation: false }, { simulation: true, NOT: { scoringKey: { path: ['version'], equals: pilotDiscVersion } } }] }) }, data: { cancelledAt: new Date(), reminderDueAt: null } });
    const invite = await tx.nativeDisc.create({ data: {
      opportunityId, createdById: ctx.userId!, tokenHash: fingerprint(token), expiresAt,
      questionnaireVersion, scoringKey: key, simulation,
    }, select: { id: true } });
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: pilot ? 'disc.pilot_invited' : 'disc.invited', subjectType: 'opportunity',
      subjectId: opportunityId, payload: { assessmentId: invite.id, simulation, ...(pilot ? { pilot: true } : {}), expiresAt: expiresAt.toISOString() } });
    return invite.id;
  });
  return { inviteId, token, name: opportunity.contact.name, title: opportunity.posting.title,
    organization: opportunity.org, phones: opportunity.contact.phones, careerProfile: opportunity.contact.careerProfile };
}

export function discMessage(name: string, title: string, url: string) {
  return 'Olá, ' + name + '! Como parte do processo seletivo para a vaga de ' + title +
    ', solicitamos o preenchimento da avaliação comportamental DISC. Acesse o link e responda de acordo com seu comportamento habitual. ' + url + ' — RGA Consultoria de RH.';
}

export function discQuestionnaireMessage(name: string, title: string, url: string) {
  return 'Olá, ' + name + '! A RGA convida você a responder voluntariamente ao questionário DISC referente à vaga de ' + title +
    '. Participar ou recusar não interfere na sua candidatura. Acesse ' + url;
}

export async function emailDisc(ctx: SessionContext, token: string, origin: string, stageId?: string) {
  requireRecruitingAccess(ctx);
  if (!ctx.userId || typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error('Convite inválido.');
  const row = await db.nativeDisc.findFirst({ where: {
    tokenHash: fingerprint(token), cancelledAt: null, submittedAt: null, expiresAt: { gt: new Date() },
    opportunity: { orgId: ctx.orgId, stageId, ...available(ctx.orgId), status: 'ACTIVE', posting: { orgId: ctx.orgId, state: { not: 'CLOSED' } } },
  }, select: { id: true, simulation: true, scoringKey: true, opportunityId: true, opportunity: { select: {
    posting: { select: { title: true } }, contact: { select: { name: true, emailOptOutAt: true, emails: true } },
  } } } });
  const recipient = row?.opportunity.contact.emails[0];
  const pilot = !!row?.simulation && isPilotDiscKey(row.scoringKey) && pilotDiscAvailable(ctx.orgId);
  if (!row || (!pilot && (row.simulation || !authorizedDiscKey(row.scoringKey) || !realDiscAvailable(ctx.orgId))) || !row.opportunity.posting || row.opportunity.contact.emailOptOutAt || !recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient) || recipient.toLowerCase().endsWith('.invalid') ||
    !await reserveRequest('disc-email', [row.id], 3, 3600000)) throw new Error('Envio indisponível.');
  await sendDiscEmail(ctx, row.opportunityId, { toEmail: recipient, subject: 'Convite para avaliação DISC · RGA ATS',
    body: (pilot ? discQuestionnaireMessage : discMessage)(row.opportunity.contact.name, row.opportunity.posting.title, origin + '/avaliacao-disc#' + token) });
  await db.$transaction(async tx => {
    await tx.nativeDisc.updateMany({ where: { id: row.id, opportunity:{orgId:ctx.orgId} }, data: { emailedAt: new Date(), reminderDueAt: row.simulation ? null : new Date(Date.now() + 48 * 3600000) } });
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: pilot ? 'disc.pilot_emailed' : 'disc.emailed', subjectType: 'opportunity',
      subjectId: row.opportunityId, payload: { assessmentId: row.id } });
  });
}

export async function cancelDisc(ctx: SessionContext, id: string) {
  requireRecruitingAccess(ctx);
  await db.$transaction(async tx => {
    const row = await tx.nativeDisc.findFirst({ where: { id, opportunity: { orgId: ctx.orgId } }, select: { opportunityId: true, simulation: true, scoringKey: true } });
    if (!row) return;
    const updated = await tx.nativeDisc.updateMany({ where: { id, opportunity:{orgId:ctx.orgId}, submittedAt: null, cancelledAt: null }, data: { cancelledAt: new Date(), reminderDueAt: null } });
    if (updated.count) await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: row.simulation && isPilotDiscKey(row.scoringKey) ? 'disc.pilot_cancelled' : 'disc.cancelled', subjectType: 'opportunity',
      subjectId: row.opportunityId, payload: { assessmentId: id } });
  });
}

export type CandidateDiscChange = { acceptNotice: string } | { answers: unknown; revision: number; submit: boolean };

export async function candidateDisc(token: string, change?: CandidateDiscChange) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const tokenHash = fingerprint(token);
  // Random invalid tokens never create rate-limit rows.
  const row = await db.nativeDisc.findUnique({ where: { tokenHash }, select: {
    id: true, opportunityId: true, scoringKey: true, pilotConsent: true, answers: true, revision: true, submittedAt: true, results: true,
    expiresAt: true, cancelledAt: true, questionnaireVersion: true, simulation: true,
    opportunity: { select: { orgId: true, contactId: true, confidential: true, contact: { select: { orgId: true, name: true, isAnonymized: true, retentionHold: true, emails: true } },
      status: true, posting: { select: { orgId: true, title: true, state: true } }, org: { select: { name: true, logoFileId: true } } } },
  } });
  const contact = row?.opportunity.contact;
  const pilot = !!row?.simulation && isPilotDiscKey(row.scoringKey);
  if (!row || !contact || row.opportunity.confidential || contact.isAnonymized || contact.retentionHold || row.cancelledAt ||
      contact.orgId !== row.opportunity.orgId || row.opportunity.posting?.orgId !== row.opportunity.orgId ||
      row.opportunity.status !== 'ACTIVE' || row.opportunity.posting.state === 'CLOSED' ||
      (pilot && !pilotDiscAvailable(row.opportunity.orgId)) || (!row.simulation && !realDiscAvailable(row.opportunity.orgId)) ||
      (row.simulation && !pilot && (!testDiscOrganization(row.opportunity.orgId) || !fictionalDiscContact(contact.emails))) ||
      +row.expiresAt <= Date.now() || row.questionnaireVersion !== questionnaireVersion) return null;
  if (!await reserveRequest('native-disc', [tokenHash], 100, 3600000)) return null;
  if (row.submittedAt) return isInconclusiveDisc(row.results) ? { inconclusive: true as const } : { done: true as const };
  const key = row.simulation ? row.scoringKey as unknown as ScoringKey : authorizedDiscKey(row.scoringKey);
  if (!key) return null;
  const notice = pilot ? await pilotConsentNotice(row.opportunity.orgId) : null;
  if (pilot && !notice) return { error: 'A RGA precisa concluir a configuração de privacidade desta validação. Consulte a equipe responsável.' };
  const accepted = !!notice && !!row.pilotConsent && typeof row.pilotConsent === 'object' && !Array.isArray(row.pilotConsent)
    && row.pilotConsent.digest === notice.digest && typeof row.pilotConsent.acceptedAt === 'string';
  if (pilot && row.pilotConsent && !accepted) return { error: 'O termo mudou desde o aceite. Solicite orientação à RGA.' };
  const { orgId, contactId } = row.opportunity;
  const eligible = { id: row.id, submittedAt: null, cancelledAt: null, expiresAt: { gt: new Date() },
    opportunity: { ...available(orgId), orgId, contactId, status: 'ACTIVE' as const, posting: { orgId, state: { not: 'CLOSED' as const } } } };
  if (change && typeof change !== 'object') return { error: 'Operação inválida.' };
  if (change && 'acceptNotice' in change) {
    if (!notice || change.acceptNotice !== notice.digest || (row.pilotConsent && !accepted)) {
      return { error: 'O termo não está mais disponível nesta versão. Solicite orientação à RGA.' };
    }
    if (accepted) return { accepted: true as const };
    const updated = await db.$transaction(async tx => {
      if (!await lockIdentifiableContact(tx, orgId, contactId)) return false;
      const result = await tx.nativeDisc.updateMany({ where: { ...eligible, pilotConsent: { equals: Prisma.DbNull } },
        data: { pilotConsent: { ...notice, acceptedAt: new Date().toISOString() } } });
      return result.count === 1;
    });
    return updated ? { accepted: true as const } : { error: 'O link mudou ou expirou. Recarregue para conferir.' };
  }
  if (change) {
    const { answers, revision, submit } = change;
    if (pilot && !accepted) return { error: 'Registre sua adesão voluntária antes de responder.' };
    if (!validDraft(answers) || !Number.isSafeInteger(revision) || (submit && !answers.every(validGroup))) return { error: 'Confira os valores de 1 a 4 em cada grupo.' };
    const repeated = submit && discQualityPattern(answers);
    const inconclusive = repeated && row.simulation && !pilot;
    const scores = submit && !inconclusive && !pilot ? scoreDisc(answers, key) : null;
    const results = pilot && submit ? { pilot: true, consentVersion: pilotDiscConsentVersion,
      ...(repeated ? { experimentalQuality: 'repeated' } : { experimentalScores: scoreDisc(answers, provisionalKey), experimentalKey: provisionalKey.version }) } : inconclusive ? { quality: 'inconclusive' } : scores ?
      { ...scores, analysis: localDiscInterpretation(scores), provider: 'local', model: discInterpretationVersion, tokens: null,
        aiPending: !row.simulation && !repeated, ...(repeated ? { quality: 'attention' } : {}) } : undefined;
    const updated = await db.$transaction(async tx => {
      if (!await lockIdentifiableContact(tx, orgId, contactId)) return false;
      const update = await tx.nativeDisc.updateMany({
        where: { ...eligible, revision },
        data: { answers, revision: { increment: 1 }, ...(results ? { submittedAt: new Date(), results, reminderDueAt: null } : {}) },
      });
      if (update.count && submit) await emitEvent(tx, { orgId, actorType: 'candidate', actorId: contactId,
        verb: pilot ? 'disc.pilot_submitted' : 'disc.submitted', subjectType: 'opportunity', subjectId: row.opportunityId, payload: { assessmentId: row.id, ...(pilot ? { pilot: true, consentVersion: pilotDiscConsentVersion } : {}), ...(!pilot && repeated ? { quality: inconclusive ? 'inconclusive' : 'attention' } : {}) } });
      return update.count === 1;
    });
    if (!updated) return { error: 'O preenchimento mudou em outra aba ou o link venceu. Recarregue para conferir.' };
    if (submit) return inconclusive ? { inconclusive: true as const } : { done: true as const };
    return { saved: revision + 1 };
  }
  return { name: contact.name, title: row.opportunity.posting?.title, organization: row.opportunity.org, pilot, consent: notice ? { notice, accepted } : null,
    answers: validDraft(row.answers) ? row.answers : Array.from({ length: 10 }, () => [0, 0, 0, 0]), revision: row.revision };
}

async function emitAiAttempt(ctx: SessionContext, provider: string, model: string, tokens: number | null, success: boolean) {
  await db.$transaction(async tx => {
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.ai_attempt', subjectType: 'organization',
      subjectId: ctx.orgId, payload: { provider, model, tokens, success } });
  });
}

async function interpret(ctx: SessionContext, scores: Scores, methodology: string, simulation: boolean) {
  const orgId = ctx.orgId;
  const local = localDiscInterpretation(scores);
  if (!simulation) {
    const config = await discAiConfiguration(orgId);
    for (const { provider, model } of config.providers) {
      const cacheKey = fingerprint(JSON.stringify(['disc-interpretation-1', methodology, scores, provider, model]));
      const previous = await db.nativeDisc.findFirst({
        where: { simulation: false, opportunity: { orgId, ...available(orgId) }, results: { path: ['cacheKey'], equals: cacheKey } },
        orderBy: { createdAt: 'desc' }, select: { results: true },
      });
      const saved = previous?.results as Record<string, unknown> | null;
      const cached = validatedDiscInterpretation(saved?.analysis);
      if (cached && saved?.provider === provider && saved.model === model) {
        return { analysis: { ...cached, profile: local.profile }, provider, model, tokens: 0, cacheKey, cached: true };
      }
      if (await requestLimitActive('disc-ai-circuit', [orgId, provider, model])) continue;
      if (!await reserveDiscAi(orgId, config.daily, config.monthly)) break;
      try {
        const result = await discChat(provider, { scores, methodology, profile: local.profile }, model);
        const analysis = validatedDiscInterpretation(result.value);
        await emitAiAttempt(ctx, provider, model, result.tokens, !!analysis);
        if (analysis) return { analysis: { ...analysis, profile: local.profile }, provider, model: result.model, tokens: result.tokens, cacheKey, cached: false };
      } catch { await emitAiAttempt(ctx, provider, model, null, false); }
      await reserveRequest('disc-ai-circuit', [orgId, provider, model], 1, 60000);
    }
  }
  return { analysis: local, provider: 'local', model: 'rga-local-1', tokens: null };
}

export async function prepareDisc(ctx: SessionContext, id: string) {
  requireRecruitingAccess(ctx);
  const pending = await db.nativeDisc.findFirst({ where: { id, submittedAt: { not: null }, reviewedAt: null, opportunity: { orgId: ctx.orgId, ...available(ctx.orgId) } },
    include: { opportunity: { select: { contactId: true } } } });
  if (!pending?.results || isPilotDiscKey(pending.scoringKey) || isInconclusiveDisc(pending.results) || isFlaggedDisc(pending.results) ||
      (!pending.simulation && !authorizedDiscKey(pending.scoringKey))) throw new Error('Avaliação indisponível.');
  const current = pending.results as Record<string, unknown>;
  if (current.analysis && current.aiPending !== true) return;
  if (!await reserveRequest('disc-interpretation', [id], 1, 60000)) throw new Error('A interpretação já está em processamento.');
  const key = pending.scoringKey as unknown as ScoringKey;
  const scores = scoreDisc(pending.answers, key);
  const interpretation = await interpret(ctx, scores, key.version, pending.simulation);
  await db.$transaction(async tx => {
    if (!await lockIdentifiableContact(tx, ctx.orgId, pending.opportunity.contactId)) return;
    const changed = await tx.nativeDisc.updateMany({ where: { id, revision: pending.revision, reviewedAt: null, opportunity: { orgId: ctx.orgId, ...available(ctx.orgId) } },
      data: { results: { ...scores, ...interpretation, aiPending: false }, revision: { increment: 1 } } });
    if (!changed.count) throw new Error('A avaliação mudou durante a interpretação. Atualize a página.');
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.interpreted', subjectType: 'opportunity',
      subjectId: pending.opportunityId, payload: { assessmentId: id, provider: interpretation.provider, model: interpretation.model, tokens: interpretation.tokens, cached: 'cached' in interpretation && interpretation.cached === true } });
  });
}

/** Edit text only; scores and the profile always come from the stored instrument. */
export async function editDiscInterpretation(ctx: SessionContext, id: string, revision: number, input: unknown) {
  requireRecruitingAccess(ctx);
  if (!ctx.userId || !Number.isSafeInteger(revision)) throw new Error('Revisão inválida.');
  const analysis = validatedDiscInterpretation(input);
  if (!analysis) throw new Error('Confira os campos e os limites da interpretação.');
  await db.$transaction(async tx => {
    const row = await tx.nativeDisc.findFirst({ where: { id, submittedAt: { not: null }, reviewedAt: null, opportunity: { orgId: ctx.orgId, ...available(ctx.orgId) } },
      include: { opportunity: { select: { contactId: true } } } });
    if (!row || isPilotDiscKey(row.scoringKey) || isInconclusiveDisc(row.results) || (!row.simulation && !authorizedDiscKey(row.scoringKey)) || !await lockIdentifiableContact(tx, ctx.orgId, row.opportunity.contactId)) throw new Error('Avaliação indisponível.');
    const scores = scoreDisc(row.answers, row.scoringKey as unknown as ScoringKey);
    const changed = await tx.nativeDisc.updateMany({ where: { id, revision, reviewedAt: null, opportunity: { orgId: ctx.orgId, ...available(ctx.orgId) } },
      data: { revision: { increment: 1 }, results: { ...scores, analysis: { ...analysis, profile: localDiscInterpretation(scores).profile },
        provider: 'manual', model: 'revisao-humana', tokens: null, aiPending: false,
        ...(isFlaggedDisc(row.results) ? { quality: 'attention' } : {}),
        ...((row.results as Record<string, unknown> | null)?.sourceAssessmentId ? { sourceAssessmentId: String((row.results as Record<string, unknown>).sourceAssessmentId) } : {}) } } });
    if (!changed.count) throw new Error('A avaliação mudou. Atualize a página antes de editar.');
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.interpretation_edited', subjectType: 'opportunity',
      subjectId: row.opportunityId, payload: { assessmentId: id, previousRevision: revision } });
  });
}

export async function reviewDisc(ctx: SessionContext, id: string) {
  requireRecruitingAccess(ctx);
  await db.$transaction(async tx => {
    const row = await tx.nativeDisc.findFirst({ where: { id, submittedAt: { not: null }, cancelledAt: null, opportunity: { orgId: ctx.orgId, ...available(ctx.orgId) } },
      include: { opportunity: { select: { contactId: true } } } });
    if (!row?.results || isPilotDiscKey(row.scoringKey) || !await lockIdentifiableContact(tx, ctx.orgId, row.opportunity.contactId) ||
      !await tx.opportunity.findFirst({ where: { id: row.opportunityId, orgId: ctx.orgId, ...available(ctx.orgId) }, select: { id: true } })) {
      throw new Error('Avaliação DISC indisponível para revisão.');
    }
    if (row.reviewedAt) return;
    if (isInconclusiveDisc(row.results)) {
      if ((row.results as Record<string, unknown>).qualityReviewed === true) return;
      const changed = await tx.nativeDisc.updateMany({
        where: { id, revision: row.revision, reviewedAt: null, cancelledAt: null, opportunity:{orgId:ctx.orgId} },
        data: { results: { quality: 'inconclusive', qualityReviewed: true }, revision: { increment: 1 } },
      });
      if (!changed.count) throw new Error('A avaliação mudou. Revise novamente.');
      await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.reviewed_inconclusive', subjectType: 'opportunity',
        subjectId: row.opportunityId, payload: { assessmentId: id } });
      return;
    }
    const reviewedKey = row.simulation ? row.scoringKey as unknown as ScoringKey : authorizedDiscKey(row.scoringKey);
    if (!reviewedKey) throw new Error('Avaliação histórica sem procedência comprovada para novo parecer.');
    const scores = scoreDisc(row.answers, reviewedKey);
    const prepared = row.results as Record<string, unknown>;
    const validated = validatedDiscInterpretation(prepared.analysis);
    if (!validated) throw new Error('Prepare a interpretação antes de concluir a revisão.');
    const analysis = { ...validated, profile: localDiscInterpretation(scores).profile };
    const changed = await tx.nativeDisc.updateMany({ where: { id, revision: row.revision, reviewedAt: null, cancelledAt: null, opportunity: { orgId: ctx.orgId, ...available(ctx.orgId) } }, data: { reviewedAt: new Date(), revision: { increment: 1 } } });
    if (!changed.count) throw new Error('A avaliação mudou. Revise novamente.');
    if (!row.simulation) {
      const disc = { D: String(scores.D), I: String(scores.I), S: String(scores.S), C: String(scores.C), scaleMin: '10', scaleMax: '40',
        instrument: 'DISC RGA', instrumentVersion: reviewedKey.version, interpretationVersion: discInterpretationVersion, date: row.submittedAt!.toISOString().slice(0, 10), profile: analysis.profile, traits: [analysis.expected, analysis.detail].filter(Boolean).join('\n'),
        strengths: analysis.strengths.join('\n'), development: analysis.attention, complete: true };
      const assessment = await tx.recruitingAssessment.findUnique({ where: { opportunityId: row.opportunityId, opportunity:{orgId:ctx.orgId} }, select: { disc: true, discFileId: true } });
      const historical = assessment?.disc;
      const replacedSimulation = historical && typeof historical === 'object' && !Array.isArray(historical) && historical.instrument === simulationDiscInstrument;
      if ((!historical || replacedSimulation) && !assessment?.discFileId) await tx.recruitingAssessment.upsert({ where: { opportunityId: row.opportunityId, opportunity:{orgId:ctx.orgId} }, create: { opportunityId: row.opportunityId, disc }, update: { disc } });
    }
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.reviewed', subjectType: 'opportunity',
      subjectId: row.opportunityId, payload: { assessmentId: id, ...(isFlaggedDisc(row.results) ? { qualityReviewed: true } : {}) } });
  });
}

/** Recalculate into a separate immutable-source record, only against a newly approved key. */
export async function recalculateDisc(ctx: SessionContext, id: string) {
  if (!isAdmin(ctx) || !ctx.userId) throw new Error('Acesso restrito.');
  const key = scoringKey(ctx.orgId, false);
  await db.$transaction(async tx => {
    const row = await tx.nativeDisc.findFirst({ where: { id, simulation: false, questionnaireVersion, submittedAt: { not: null }, reviewedAt: { not: null },
      opportunity: { orgId: ctx.orgId, ...available(ctx.orgId) } }, include: { opportunity: { select: { contactId: true } } } });
    if (!row || isInconclusiveDisc(row.results) || !await lockIdentifiableContact(tx, ctx.orgId, row.opportunity.contactId) ||
        !await tx.opportunity.findFirst({ where: { id: row.opportunityId, orgId: ctx.orgId, ...available(ctx.orgId) }, select: { id: true } })) throw new Error('Avaliação indisponível.');
    const previousKey = row.scoringKey as unknown as ScoringKey;
    if (previousKey.version === key.version) throw new Error('Não existe uma nova versão aprovada da metodologia.');
    const existing = await tx.nativeDisc.findFirst({ where: { opportunityId: row.opportunityId, opportunity:{orgId:ctx.orgId},
      AND: [{ results: { path: ['sourceAssessmentId'], equals: id } }, { scoringKey: { path: ['version'], equals: key.version } }] }, select: { id: true } });
    if (existing) throw new Error('A avaliação já foi recalculada nesta versão.');
    await checkImmutableKey(tx, ctx.orgId, key);
    const scores = scoreDisc(row.answers, key);
    const created = await tx.nativeDisc.create({ data: { opportunityId: row.opportunityId, createdById: ctx.userId!,
      tokenHash: fingerprint(randomBytes(32).toString('base64url')), expiresAt: new Date(), submittedAt: row.submittedAt,
      questionnaireVersion: row.questionnaireVersion, scoringKey: key, simulation: false,
      answers: row.answers as Prisma.InputJsonValue, results: { ...scores, analysis: localDiscInterpretation(scores),
        provider: 'local', model: discInterpretationVersion, tokens: null, aiPending: false, sourceAssessmentId: id,
        ...(discQualityPattern(row.answers as number[][]) ? { quality: 'attention' } : {}) } }, select: { id: true } });
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'disc.recalculated', subjectType: 'opportunity',
      subjectId: row.opportunityId, payload: { assessmentId: created.id, sourceAssessmentId: id, previousVersion: previousKey.version, newVersion: key.version } });
  });
}

export async function recordDiscWhatsapp(ctx: SessionContext, token: string) {
  requireRecruitingAccess(ctx);
  if (!ctx.userId || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error('Convite inválido.');
  await db.$transaction(async tx => {
    const where = {
      tokenHash: fingerprint(token), cancelledAt: null, expiresAt: { gt: new Date() },
      opportunity: { orgId: ctx.orgId, ...available(ctx.orgId), status: 'ACTIVE' as const, posting: { orgId: ctx.orgId, state: { not: 'CLOSED' as const } } },
    };
    const row = await tx.nativeDisc.findFirst({ where, select: { id: true, simulation: true, scoringKey: true, opportunityId: true, opportunity: { select: { contactId: true } } } });
    const pilot = !!row?.simulation && isPilotDiscKey(row.scoringKey) && pilotDiscAvailable(ctx.orgId);
    if (!row || (!pilot && (row.simulation || !authorizedDiscKey(row.scoringKey) || !realDiscAvailable(ctx.orgId))) || !await lockIdentifiableContact(tx, ctx.orgId, row.opportunity.contactId)
      || !await tx.nativeDisc.findFirst({ where, select: { id: true } })) throw new Error('Convite indisponível.');
    const event = { orgId: ctx.orgId, verb: pilot ? 'disc.pilot_whatsapp_confirmed' : 'disc.whatsapp_confirmed', subjectType: 'opportunity', subjectId: row.opportunityId } as const;
    if (await tx.event.findFirst({ where: { ...event, payload: { path: ['assessmentId'], equals: row.id } }, select: { id: true } })) return;
    await emitEvent(tx, { ...event, ...actorOf(ctx), payload: { assessmentId: row.id } });
  });
}
