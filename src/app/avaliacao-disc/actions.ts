'use server';

import { candidateDisc, type CandidateDiscChange } from '@/server/native-disc';

export async function candidateDiscAction(token: string, change?: CandidateDiscChange) {
  try { return await candidateDisc(token, change); }
  catch { return { error: 'Não foi possível acessar a avaliação. Tente novamente.' }; }
}
