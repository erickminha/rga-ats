'use client';
import { useState, useTransition } from 'react';
import { correctHireAction } from '@/app/(app)/operational-stage-actions';
import { btnTonal, inputClass, textareaClass } from '@/components/form-controls';

export function CorrectHireForm({ id, stages }: { id: string; stages: { id: string; name: string }[] }) {
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  return <form className="mt-3 grid gap-2" action={form => start(async () => {
    setError('');
    try {
      const result = await correctHireAction(id, form);
      if (result.href) window.location.assign(result.href);
      else setError(result.error ?? 'Não foi possível confirmar a correção.');
    } catch { setError('Não foi possível confirmar a correção. Atualize e confira o histórico antes de repetir.'); }
  })}>
    <label className="grid gap-1">Etapa de retorno <select className={inputClass} name="stage" required disabled={pending}>
      <option value="">Selecionar etapa</option>{stages.map(stage => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
    </select></label>
    <label className="grid gap-1">Justificativa <textarea className={textareaClass} name="note" maxLength={2000} required disabled={pending}/></label>
    <button className={btnTonal} disabled={pending}>{pending ? 'Registrando correção…' : 'Reabrir seleção e registrar correção'}</button>
    {error && <p role="alert" className="text-sm">{error}</p>}
  </form>;
}
