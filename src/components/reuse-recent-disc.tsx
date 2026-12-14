'use client';

import { useState, useTransition } from 'react';
import { reuseRecentAction } from '@/app/(app)/review-actions';
import { btnSecondary } from './form-controls';

export function ReuseRecentDisc({ id, source, label }: { id: string; source: string; label: string }) {
  const [pending, start] = useTransition();
  const [status, setStatus] = useState('');
  return <div className="grid gap-2 text-sm">
    <p>{label} · Ao reaproveitar, confirmo a validade e a autorização para esta seleção.</p>
    <button className={btnSecondary} type="button" disabled={pending} onClick={() => start(async () => {
      const data = new FormData();
      data.set('reuseConfirmed', 'on');
      setStatus(await reuseRecentAction(id, source, data).catch(() => 'Confira a ficha antes de repetir.'));
    })}>Reaproveitar DISC anterior</button>
    <span role="status">{status}</span>
  </div>;
}
