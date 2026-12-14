'use server';

import { cookies } from 'next/headers';
import { acceptSharedOpinion } from '@/server/share-links';

export async function acceptOpinionAction(id: string, version: number, _state: string) {
  const token = (await cookies()).get('rga-share-access')?.value;
  return token && (await acceptSharedOpinion(token, id, version))
    ? 'ok'
    : 'Parecer indisponível. Atualize a apresentação.';
}
