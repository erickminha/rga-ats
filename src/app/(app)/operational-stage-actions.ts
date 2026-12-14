'use server';
import { boardDisc } from '@/server/disc-operations';

import { revalidatePath } from 'next/cache';
import { moveStage } from '@/server/opportunities';
import { requireSession } from '@/lib/session';
import { setPostingStageExclusions, setStageAvailability } from '@/server/stages';

export async function setStageAvailabilityAction(id: string, enabled: boolean) {
  try {
    await setStageAvailability(await requireSession(), id, enabled);
    revalidatePath('/settings');
    revalidatePath('/pipeline');
    return {};
  } catch {
    return { error: 'Não foi possível alterar a etapa. Mantenha uma etapa inicial e uma etapa de candidatura ativas.' };
  }
}

export async function setPostingStagesAction(id: string, form: FormData) {
  await setPostingStageExclusions(await requireSession(), id, form.getAll('excluded').map(String));
  revalidatePath('/postings/' + id);
  revalidatePath('/pipeline');
}

export async function correctHireAction(id: string, form: FormData) {
  const ctx = await requireSession();
  const stage = String(form.get('stage') ?? '');
  try {
    const updated = await moveStage(ctx, id, stage, { correctHire: true, note: String(form.get('note') ?? '') });
    if (updated.status !== 'ACTIVE' || updated.stageId !== stage || updated.hiredAt !== null) {
      return { error: 'A participação não retornou à etapa solicitada. Confira o histórico.' };
    }
    revalidatePath('/candidates/' + id);
    revalidatePath('/pipeline');
    revalidatePath('/postings/[id]', 'page');
    return { href: '/pipeline?' + new URLSearchParams({ view: 'kanban', ...(updated.postingId ? { posting: updated.postingId } : {}) }) };
  } catch {
    return { error: 'Não foi possível reabrir a seleção. Confira a permissão administrativa, a etapa e a justificativa.' };
  }
}

export async function refreshBoardDisc(ids: string[]) {
  const { orgId } = await requireSession();
  if (!Array.isArray(ids) || ids.length > 500 || ids.some(id => typeof id !== 'string' || id.length > 128)) throw new Error('Seleção inválida.');
  return boardDisc(orgId, ids);
}
