'use server';

import { db } from '@/lib/db';
import { requireSession, requireRecruitingAccess } from '@/lib/session';
import { cleanCriteria } from '@/lib/match-criteria';
import { publicPostingText } from '@/lib/public-careers';
import { interpretMiningCriteria } from '@/server/rga-assistant';

export async function refineMiningAction(postingId: string, request: string) {
  const ctx = await requireSession();
  requireRecruitingAccess(ctx);
  if (typeof request !== 'string' || request.trim().length > 300) return { error: 'Informe até 300 caracteres de critérios profissionais.' };
  const posting = await db.posting.findFirst({ where: { id: postingId, orgId: ctx.orgId, state: { not: 'CLOSED' } }, select: { title: true, matchCriteria: true, content: true } });
  if (!posting) return { error: 'Vaga indisponível.' };
  const context = [posting.title, ...cleanCriteria(posting.matchCriteria).map(c => c.label), ...publicPostingText(posting.content).requirements].join(' ');
  return interpretMiningCriteria(ctx, request.trim(), context);
}
