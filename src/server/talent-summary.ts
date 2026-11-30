import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';

export const summaryConsent = (orgId: string) => ({
  orgId, isAnonymized: false, retentionHold: false,
  opportunities: { none: { orgId, confidential: true } },
  consents: { some: { orgId, purpose: 'PROFILE_STORAGE' as const, withdrawnAt: null } },
});

export async function getTalentSummary(ctx: SessionContext, contactId: string) {
  requireRecruitingAccess(ctx);
  return db.talentSummary.findFirst({
    where: { contactId, orgId: ctx.orgId, contact: summaryConsent(ctx.orgId),
      OR: [{ headline: { not: null } }, { reviewedText: { not: null } }] },
    select: { headline: true, reviewedText: true },
  });
}

export async function getTalentCvText(ctx: SessionContext, contactId: string) {
  requireRecruitingAccess(ctx);
  const row = await db.talentCvText.findFirst({ where: { orgId: ctx.orgId, contactId, contact: summaryConsent(ctx.orgId) },
    select: { text: true } });
  return row?.text ?? null;
}
