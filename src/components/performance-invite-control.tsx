'use client';

import { useState, useTransition } from 'react';
import type { PerformanceInviteRole } from '@prisma/client';
import { managePerformanceInvite } from '@/app/(app)/admissao/actions';
import { btnTonal, inputClass } from '@/components/form-controls';

export function PerformanceInviteControl({ reviewId, role, expiry }: { reviewId: string; role: PerformanceInviteRole; expiry: string | null }) {
  const [days, setDays] = useState(7);
  const [url, setUrl] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, start] = useTransition();
  return <div className="grid gap-2 rounded-field border border-line p-2 text-sm">
    {expiry && <p>Convite vigente até {new Date(expiry).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.</p>}
    <label className="grid gap-1">Validade do convite em dias
      <input className={inputClass + ' w-24'} type="number" min={1} max={30} value={days} onChange={e => setDays(Number(e.target.value))} />
    </label>
    <div className="flex flex-wrap gap-2">
      <button className={btnTonal} disabled={pending} onClick={() => start(async () => {
        const result = await managePerformanceInvite(reviewId, role, days);
        setUrl(result.url ?? '');
        setNotice(result.error ?? '');
      })}>{expiry ? 'Renovar convite' : 'Gerar convite'}</button>
      {expiry && <button className={btnTonal} disabled={pending} onClick={() => start(async () => {
        const result = await managePerformanceInvite(reviewId, role);
        if (!result.error) setUrl('');
        setNotice(result.message ?? result.error ?? '');
      })}>Revogar convite</button>}
    </div>
    {url && <>
      <label className="grid gap-1">Link individual<input className={inputClass} readOnly value={url} onFocus={event => event.target.select()} /></label>
      <button className={btnTonal + ' justify-self-start'} onClick={async () => {
        try { await navigator.clipboard.writeText(url); setNotice('Link copiado.'); }
        catch { setNotice('Selecione e copie o endereço no campo acima.'); }
      }}>Copiar endereço</button>
    </>}
    {notice && <p role="status">{notice}</p>}
  </div>;
}
