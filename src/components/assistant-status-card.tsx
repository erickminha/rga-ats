'use client';
import { useState,useTransition } from 'react';
import { buttonClass } from '@/components/ui/button';
import { testAssistantAction } from '@/app/(app)/settings/ia/actions';
import type { assistantStatus } from '@/server/assistant-provider';
export function AssistantStatusCard({ config }: { config: ReturnType<typeof assistantStatus> }) {
  const [busy,start] = useTransition();
  const [message,setMessage] = useState('');
  return <section className="rga-card grid gap-3 p-4">
    <h2 className="font-semibold">Assistente — consultas e busca de profissionais</h2>
    <p>{config.mode === 'direct' ? 'Provedor configurado: ' + config.provider + ' · ' + config.model : 'Refinamento externo indisponível. Consultas e busca local disponíveis.'}</p>
    <p className="text-sm">A busca usa os registros autorizados no ATS. O refinamento externo recebe somente termos profissionais permitidos. Limites globais: {config.daily} chamadas/dia e {config.monthly}/mês. Nenhum fallback pago automático.</p>
    {config.mode === 'direct' && <button className={buttonClass({variant:'secondary'})} disabled={busy} onClick={() => start(async () => {
      try { setMessage((await testAssistantAction()).message); }
      catch { setMessage('Não foi possível testar a conexão agora. Tente novamente.'); }
    })}>{busy ? 'Testando conexão…' : 'Testar conexão com dados fictícios'}</button>}
    <p role="status">{message}</p>
  </section>;
}
