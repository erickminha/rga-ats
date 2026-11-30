'use client';
import { useState,useTransition } from 'react';
import { buttonClass } from '@/components/ui/button';
import { testAssistantAction } from '@/app/(app)/settings/ia/actions';
import type { assistantStatus } from '@/server/assistant-provider';
export function AssistantStatusCard({ config }: { config: ReturnType<typeof assistantStatus> }) {
  const [busy,start] = useTransition();
  const [message,setMessage] = useState('');
  return <section className="rga-card grid gap-3 p-4">
    <h2 className="font-semibold">Assistente RGA</h2>
    <p>{config.provider === 'groq' ? 'Groq configurado · ' + config.model :
      'Busca local disponível. Configure o Groq no Cloud Run para interpretar trechos da pré-seleção.'}</p>
    <p className="text-sm">Até {config.miningCandidates} perfis pré-selecionados por chamada,
      com limites de {config.daily} chamadas por dia e {config.monthly} por mês. O provedor recebe trechos reduzidos a vocabulário profissional.</p>
    {config.mode === 'direct' && <button className={buttonClass({variant:'secondary'})} disabled={busy} onClick={() => start(async () => setMessage((await testAssistantAction()).message))}>Testar conexão com dados fictícios</button>}
    <p role="status">{message}</p>
  </section>;
}
