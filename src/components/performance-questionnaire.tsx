'use client';

import { useEffect, useState, useTransition } from 'react';
import { performanceAnswerAction } from '@/app/avaliacao-desempenho/actions';
import { btnPrimary, surface, textareaClass } from '@/components/form-controls';

type Questionnaire = Extract<Awaited<ReturnType<typeof performanceAnswerAction>>, { questions: string[] }>;

export function PerformanceQuestionnaire() {
  const [token, setToken] = useState('');
  const [questionnaire, setQuestionnaire] = useState<Questionnaire>();
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  useEffect(() => {
    let generation = 0;
    const load = () => {
      const key = location.hash.slice(1);
      const request = ++generation;
      setToken(key);
      setQuestionnaire(undefined);
      setDone(false);
      setError('');
      performanceAnswerAction(key).then(result => {
        if (request !== generation) return;
        if (result?.questions) setQuestionnaire(result);
        else if (result?.done) setDone(true);
        else setError(result?.error ?? 'Link inválido, expirado ou revogado.');
      }).catch(() => { if (request === generation) setError('Não foi possível carregar a avaliação.'); });
    };
    load();
    window.addEventListener('hashchange', load);
    return () => { generation++; window.removeEventListener('hashchange', load); };
  }, []);
  return <section className={surface + ' grid gap-4 p-5'}>
    <h1 className="text-xl font-semibold">Avaliação de desempenho</h1>
    {error && <p role="alert">{error}</p>}
    {done ? <p role="status">Avaliação registrada. Obrigado por participar.</p> : questionnaire ?
      <form key={token} className="grid gap-3" action={form => start(async () => {
        const answers = questionnaire.questions.map((_, index) => form.get('answer-' + index));
        setError('');
        try {
          const result = await performanceAnswerAction(token, answers);
          if (location.hash.slice(1) !== token) return;
          if (result?.done) setDone(true);
          else setError(result?.error ?? 'O convite não está mais disponível.');
        } catch { if (location.hash.slice(1) === token) setError('Tente enviar novamente.'); }
      })}>
        <p>{questionnaire.role === 'MANAGER' ? 'Avaliação do gestor' : 'Autoavaliação'} · Ciclo de {questionnaire.cycleDays} dias</p>
        {questionnaire.questions.map((question, index) => <label className="grid gap-1 text-sm" key={index}>{question}
          <textarea className={textareaClass} rows={4} name={'answer-' + index} required maxLength={1600} />
        </label>)}
        <button className={btnPrimary + ' justify-self-start'} disabled={pending}>Enviar avaliação</button>
      </form> : !error && <p role="status">Carregando avaliação…</p>}
  </section>;
}
