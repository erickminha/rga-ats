'use client';

import { useEffect, useState, useTransition } from 'react';
import { candidateDiscAction } from '@/app/avaliacao-disc/actions';
import { groups, inconclusiveDiscMessage, instructions, validGroup } from '@/lib/native-disc';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { SourceLockup } from '@/components/powered-by';

type Draft = Extract<Awaited<ReturnType<typeof candidateDiscAction>>, { answers: number[][] }>;

export function CandidateDiscForm() {
  const [token, setToken] = useState('');
  const [draft, setDraft] = useState<Draft>();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [inconclusive, setInconclusive] = useState(false);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    let request = 0;
    const load = () => {
      const key = location.hash.slice(1);
      const current = ++request;
      setToken(key);
      setDraft(undefined);
      setChecked(false);
      setDone(false);
      setInconclusive(false);
      setError('');
      candidateDiscAction(key).then(result => {
        if (current !== request) return;
        if (result?.answers) {
          setDraft(result);
          setStep(Math.max(0, result.answers.findIndex(group => !validGroup(group))));
        } else if (result?.inconclusive) setInconclusive(true);
        else if (result?.done) setDone(true);
        else setError(result?.error ?? 'Link inválido, expirado ou cancelado.');
      }).catch(() => {
        if (current === request) setError('Não foi possível abrir a avaliação. Recarregue a página.');
      });
    };
    load();
    window.addEventListener('hashchange', load);
    return () => { request++; window.removeEventListener('hashchange', load); };
  }, []);
  const completed = draft?.answers.filter(validGroup).length ?? 0;
  function move(target: number, submit = false) {
    if (!draft) return;
    start(async () => {
      setError('');
      try {
        const result = await candidateDiscAction(token, { answers: draft.answers, revision: draft.revision, submit });
        if (location.hash.slice(1) !== token) return;
        if (result?.inconclusive) setInconclusive(true);
        else if (result?.done) setDone(true);
        else if (typeof result?.saved === 'number') {
          setDraft({ ...draft, revision: result.saved });
          setStep(target);
        } else setError(result?.error ?? 'O link expirou ou o limite temporário foi atingido.');
      } catch { if (location.hash.slice(1) === token) setError('Falha de conexão. Tente salvar novamente.'); }
    });
  }
  function accept() {
    const consent = draft?.consent;
    if (!draft || !consent || !checked) return;
    start(async () => {
      setError('');
      try {
        const result = await candidateDiscAction(token, { acceptNotice: consent.notice.digest });
        if (location.hash.slice(1) !== token) return;
        if (result?.accepted) setDraft({ ...draft, consent: { ...consent, accepted: true } });
        else setError(result?.error ?? 'O link expirou. Consulte a equipe da RGA.');
      } catch { if (location.hash.slice(1) === token) setError('Falha de conexão. Tente registrar o aceite novamente.'); }
    });
  }
  return <section className="rga-card rga-disc-card grid gap-5 p-5 sm:p-7">
    <div className="rga-disc-brand flex items-center justify-between gap-4">
      {draft?.organization.logoFileId ? <img className="rga-disc-org-logo h-10 w-auto max-w-[11rem] object-contain" alt={draft.organization.name} src={'/api/logo/' + draft.organization.logoFileId} /> : <SourceLockup />}
      <span className="rga-disc-secure-label flex items-center gap-1.5 text-xs text-ink-2"><ShieldCheck aria-hidden size={15} /> Resposta segura</span>
    </div>
    <div>
      <p className="rga-disc-kicker text-xs font-semibold uppercase tracking-[0.14em] text-[#6C336E]">Questionário de perfil</p>
      <h1 className="mt-1 text-2xl font-semibold">Avaliação DISC</h1>
    </div>
    {error && <p className="rga-disc-feedback rga-disc-feedback--error" role="alert">{error}</p>}
    {inconclusive ? <div role="status" className="rga-disc-feedback rga-disc-feedback--notice grid gap-2"><p>{inconclusiveDiscMessage}</p><p>Peça um novo link à equipe de recrutamento para fazer outra tentativa.</p></div> : done ? <p role="status" className="rga-disc-feedback rga-disc-feedback--success flex items-start gap-2"><CheckCircle2 aria-hidden size={19} />Respostas enviadas. Obrigado por participar!</p> : draft ? <>
      <div className="rga-disc-context rounded-card bg-muted p-3"><p className="font-medium">{draft.name}</p><p className="text-sm text-ink-2">{draft.title}</p></div>
      {draft.consent && !draft.consent.accepted ? <div className="rga-disc-feedback rga-disc-feedback--notice grid gap-2">
        <h2 className="font-semibold">Participação voluntária</h2>
        <p>{draft.consent.notice.purpose}</p>
        <p>Guarda dos dados: {draft.consent.notice.retention}</p>
        <p>Para solicitar acesso, correção, exclusão ou retirada, {draft.consent.notice.contact ? <>escreva para <a className="underline" href={'mailto:' + draft.consent.notice.contact}>{draft.consent.notice.contact}</a>.</> : 'procure a RGA pelo canal institucional que enviou o convite.'}</p>
        <p className="text-xs">Termo {draft.consent.notice.version}</p>
        <label className="flex items-start gap-2"><input type="checkbox" checked={checked} onChange={event => setChecked(event.target.checked)} /> Aceito participar voluntariamente.</label>
        <button type="button" className="rga-disc-button rga-disc-button--primary" disabled={!checked || busy} onClick={accept}>
          {busy ? 'Registrando aceite…' : 'Registrar aceite e continuar'}
        </button>
      </div> : <>
      <p className="rga-disc-instructions text-sm">{instructions}</p>
      <details className="rga-disc-example text-sm"><summary>Ver exemplo sem pontuação</summary>
        <p className="mt-2">Num grupo ilustrativo, use 4 para a característica que mais combina com você, 1 para a que menos combina, e 3 e 2 para as demais. Escolha cada valor uma vez.</p>
      </details>
      <label className="rga-disc-progress grid gap-2 text-sm"><span className="flex items-center justify-between gap-3"><span>Progresso</span><strong>{completed} de 10 grupos concluídos</strong></span>
        <progress className="w-full accent-[#1581C9]" value={completed} max={10} aria-label={`${completed} de 10 grupos concluídos`} />
      </label>
      <fieldset disabled={busy} className="rga-disc-group grid gap-3">
        <legend className="mb-1 font-semibold">Grupo {step + 1} de 10</legend>
        {groups[step].map((label, col) => <label key={label} className="rga-disc-option flex items-center justify-between gap-3 rounded-field border border-line p-3">
          <span className="min-w-0 pr-2">{label}</span>
          <select aria-label={`Escolha para ${label}`} value={draft.answers[step][col]} className="rga-disc-select rounded-field border border-line p-2" onChange={event => {
            const rank = Number(event.target.value);
            const answers = draft.answers.map((group, row) => row !== step ? group :
              group.map((old, index) => index === col ? rank : rank && old === rank ? 0 : old));
            setDraft({ ...draft, answers });
          }}>
            <option value={0}>Selecione</option>
            {[4, 3, 2, 1].map(rank => <option key={rank} value={rank}>{rank}</option>)}
          </select>
        </label>)}
      </fieldset>
      <p className="rga-disc-hint text-sm">Use cada valor uma vez. Ao reutilizar um valor, a escolha anterior fica em branco.</p>
      <div className="rga-disc-actions flex flex-wrap gap-3">
        <button className="rga-disc-button rga-disc-button--quiet" disabled={busy || step === 0} onClick={() => move(step - 1)}><ArrowLeft aria-hidden size={16} />Voltar</button>
        <button className="rga-disc-button rga-disc-button--quiet" disabled={busy} onClick={() => move(step)}>Salvar rascunho</button>
        {step < 9 ? <button className="rga-disc-button rga-disc-button--primary" disabled={busy || !validGroup(draft.answers[step])} onClick={() => move(step + 1)}>Próximo<ArrowRight aria-hidden size={16} /></button> :
          <button className="rga-disc-button rga-disc-button--primary" disabled={busy || completed !== 10} onClick={() => move(step, true)}><CheckCircle2 aria-hidden size={16} />Concluir avaliação</button>}
      </div>
      </>}
    </> : !error && <p role="status">Carregando avaliação…</p>}
  </section>;
}
