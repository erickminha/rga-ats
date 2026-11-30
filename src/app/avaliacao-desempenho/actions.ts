'use server';

import { publicPerformance } from '@/server/performance-invitations';

export async function performanceAnswerAction(token: string, answers?: unknown) {
  try { return await publicPerformance(token, answers); }
  catch { return { error: 'Não foi possível acessar ou salvar a avaliação.' }; }
}
