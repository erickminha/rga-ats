import { createHash, randomBytes } from 'node:crypto';
import type { PerformanceInviteRole } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, type SessionContext } from '@/lib/session';
import { admissionScope } from './admission';
import { lockIdentifiableContact } from './contact-lock';
import { reserveRequest } from './request-limit';
import { actorOf, emitEvent } from './events';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const dayMs = 86_400_000;

export async function issuePerformanceInvite(ctx: SessionContext, reviewId: string, role: PerformanceInviteRole, days: number) {
  if (!ctx.userId || !isAdmin(ctx) || !['MANAGER', 'SELF'].includes(role) || !Number.isSafeInteger(days) || days < 1 || days > 30) {
    throw new Error('Confira a permissão e o prazo.');
  }
  const scope = { id: reviewId, admission: admissionScope(ctx.orgId) };
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + days * dayMs);
  await db.$transaction(async tx => {
    const owner = await tx.performanceReview.findFirst({ where: scope,
      select: { admission: { select: { opportunity: { select: { contactId: true } } } } } });
    if (!owner || !await lockIdentifiableContact(tx, ctx.orgId, owner.admission.opportunity.contactId)) throw new Error('Avaliação indisponível.');
    const review = await tx.performanceReview.findFirst({ where: scope,
      select: { managerAt: true, selfAt: true, admission: { select: { startedOn: true, opportunityId: true } } } });
    if (!review?.admission.startedOn || (role === 'MANAGER' ? review.managerAt : review.selfAt)) throw new Error('Avaliação indisponível.');
    await tx.performanceInvite.updateMany({ where: { reviewId, role, revokedAt: null, submittedAt: null }, data: { revokedAt: new Date() } });
    await tx.performanceInvite.create({ data: { reviewId, role, createdById: ctx.userId!, expiresAt, tokenHash: hash(token) } });
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'performance.invited', subjectType: 'opportunity',
      subjectId: review.admission.opportunityId, payload: { reviewId, role, expiresAt: expiresAt.toISOString() } });
  });
  return token;
}

export async function revokePerformanceInvite(ctx: SessionContext, reviewId: string, role: PerformanceInviteRole) {
  if (!ctx.userId || !isAdmin(ctx) || !['MANAGER', 'SELF'].includes(role)) throw new Error('Acesso restrito.');
  return db.$transaction(async tx => {
    const scope = { id: reviewId, admission: admissionScope(ctx.orgId) };
    const review = await tx.performanceReview.findFirst({ where: scope,
      select: { admission: { select: { opportunityId: true, opportunity: { select: { contactId: true } } } } } });
    if (!review || !await lockIdentifiableContact(tx, ctx.orgId, review.admission.opportunity.contactId)) throw new Error('Avaliação indisponível.');
    const revoked = await tx.performanceInvite.updateMany({ where: { review: scope, reviewId, role, revokedAt: null, submittedAt: null },
      data: { revokedAt: new Date() } });
    if (revoked.count) await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'performance.invite_revoked',
      subjectType: 'opportunity', subjectId: review.admission.opportunityId, payload: { reviewId, role } });
  });
}

export async function publicPerformance(token: string, values?: unknown) {
  if (typeof token !== 'string' || !tokenPattern.test(token)) return null;
  const tokenHash = hash(token);
  const invite = await db.performanceInvite.findUnique({ where: { tokenHash }, select: {
    id: true, role: true, expiresAt: true, revokedAt: true, submittedAt: true, reviewId: true,
    review: { select: { cycleDays: true, questions: true, managerAt: true, selfAt: true,
      admission: { select: { orgId: true, opportunityId: true, opportunity: { select: { contactId: true } } } },
    } },
  } });
  if (!invite || invite.revokedAt || +invite.expiresAt <= Date.now()) return null;
  const { review, reviewId, role } = invite;
  const { orgId, opportunityId, opportunity: { contactId } } = review.admission;
  const scope = { id: reviewId, admission: admissionScope(orgId) };
  if (!await db.performanceReview.findFirst({ where: scope, select: { id: true } }) ||
      !await reserveRequest('performance-invite', [tokenHash], 30, 3600000)) return null;
  const manager = role === 'MANAGER';
  if (invite.submittedAt || (manager ? review.managerAt : review.selfAt)) return { done: true } as const;
  if (values === undefined) return { role, cycleDays: review.cycleDays, questions: review.questions };
  if (!Array.isArray(values) || values.length !== review.questions.length ||
      Array.from(values).some(value => typeof value !== 'string' || !value.trim() || value.length > 1600)) return { error: 'Responda todas as perguntas.' };
  const answers = values.map((value: string) => value.trim());
  const saved = await db.$transaction(async tx => {
    if (!await lockIdentifiableContact(tx, orgId, contactId)) return false;
    const now = new Date();
    const claimed = await tx.performanceInvite.updateMany({ where: { id: invite.id, review: scope, revokedAt: null,
      submittedAt: null, expiresAt: { gt: now } }, data: { submittedAt: now } });
    if (!claimed.count) return false;
    const applied = await tx.performanceReview.updateMany({
      where: { ...scope, ...(manager ? { managerAt: null } : { selfAt: null }) },
      data: manager ? { managerAnswers: answers, managerAt: now } : { selfAnswers: answers, selfAt: now },
    });
    if (!applied.count) throw new Error('A avaliação já foi registrada.');
    await emitEvent(tx, { orgId, actorType: manager ? 'system' : 'candidate',
      verb: 'performance.' + (manager ? 'manager' : 'self') + '_submitted', subjectType: 'opportunity', subjectId: opportunityId,
      payload: { reviewId, role } });
    return true;
  });
  return saved ? { done: true } as const : null;
}
