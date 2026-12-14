'use client';

import { useActionState } from 'react';
import { acceptOpinionAction } from '@/app/share/accept';

export function AcceptOpinion({ id, version }: { id: string; version: number }) {
  const [state, accept, pending] = useActionState(acceptOpinionAction.bind(null, id, version), '');
  return (
    <form action={accept} className="my-3 text-sm">
      {state !== 'ok' && (
        <button disabled={pending} className="rounded-lg border px-3 py-2">
          Aceitar parecer · versão {version}
        </button>
      )}
      <p role="status">
        {state === 'ok'
          ? 'Parecer aceito.'
          : state || 'O aceite registra o recebimento do parecer e não autoriza contratação.'}
      </p>
    </form>
  );
}
