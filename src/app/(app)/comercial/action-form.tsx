'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent, type ReactNode } from 'react';
import { btnPrimary, btnSecondary } from '@/components/form-controls';
import { runCommercial, type CommercialCommand, type CommercialState } from './actions';

export function ActionForm({ command, label, children, fields, compact = false }: {
  command: CommercialCommand;
  label: string;
  children?: ReactNode;
  fields?: Record<string, string>;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<CommercialState>({});
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    start(async () => {
      try {
        const result = await runCommercial(command, data);
        setState(result);
        if (result.navigate) router.push(result.navigate);
        if (!result.error && !result.url) form.reset();
      } catch {
        setState({ error: 'A operação não foi confirmada. Confira o histórico antes de repetir.' });
      }
    });
  }
  return <form onSubmit={submit} className={compact ? 'grid justify-items-start gap-2' : 'grid min-w-0 gap-3 sm:grid-cols-2'}>
    {Object.entries(fields ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
    {children}
    <div className="flex flex-wrap items-center gap-2 sm:col-span-full">
      <button type="submit" disabled={pending} className={compact ? btnSecondary : btnPrimary}>{pending ? 'Salvando…' : label}</button>
      {state.error ? <p role="alert" className="text-sm text-critical">{state.error}</p> : null}
      {state.message ? <p role="status" className="text-sm text-ink-2">{state.message}</p> : null}
      {state.url ? <a href={state.url} target="_blank" rel="noreferrer" className={btnSecondary}>Abrir conversa no WhatsApp</a> : null}
    </div>
  </form>;
}
