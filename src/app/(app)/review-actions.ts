'use server';

import { requireSession } from '@/lib/session';
import { discPublicOrigin } from '@/lib/base-url';
import { DiscInviteError } from '@/server/native-disc';
import { decideReview, nextReview, type ReviewChoice } from '@/server/quick-review';

export async function reviewAction(postingId: string, skip: string[],
  decision?: { id: string; stageId: string; choice: ReviewChoice; reasonId: string }) {
  const ctx = await requireSession();
  if (decision) {
    try {
      await decideReview(ctx, postingId, decision.id, decision.stageId, decision.choice, decision.reasonId, await discPublicOrigin());
    } catch (e) {
      return { error: e instanceof DiscInviteError ? e.message : 'Não foi possível confirmar a ação. Confira a participação.' };
    }
  }
  return { row: await nextReview(ctx, postingId, skip) };
}

export async function reuseRecentAction(id: string, source: string, form: FormData) {
  const ctx = await requireSession();
  const { saveRecruitingAssessment } = await import('@/server/recruiting-assessment');
  const { revalidatePath } = await import('next/cache');
  const data = new FormData();
  data.set('reuseId', source);
  data.set('reuseConfirmed', String(form.get('reuseConfirmed') ?? ''));
  data.set('reusePurpose', 'Avaliação da candidatura atual');
  data.set('recentOnly', 'on');
  try {
    await saveRecruitingAssessment(ctx, id, 'disc', data);
    revalidatePath('/candidates/' + id);
    return 'DISC reaproveitado.';
  } catch { return 'Não foi possível reaproveitar. Confira a validade e a ficha atual.'; }
}

export async function remindAction(ids: string[]) {
  const ctx = await requireSession();
  const { remindPending } = await import('@/server/disc-operations');
  return remindPending(ctx, ids);
}
