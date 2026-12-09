'use client';

import { useState, useTransition } from 'react';
import { editDiscAction, emailDiscAction, issueDiscAction, manageDiscAction, recordDiscWhatsappAction, savePilotPrivacyAction } from '@/app/(app)/disc/actions';
import type { localDiscInterpretation } from '@/lib/native-disc';
import { buttonClass } from '@/components/ui/button';

export function DiscPilotPrivacyForm({ notice }: { notice: { contact: string; retention: string } | null }) {
  const [busy, start] = useTransition();
  const [feedback, setFeedback] = useState('');
  const [failed, setFailed] = useState(false);
  return <details open={!notice}>
    <summary className="cursor-pointer font-medium">{notice ? 'Revisar configuração de privacidade' : 'Configurar privacidade para gerar links'}</summary>
    <form className="grid gap-2 pt-2" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      start(async () => {
        try {
          const result = await savePilotPrivacyAction(form);
          setFailed(!!result.error);
          setFeedback(result.error ?? result.message ?? '');
        } catch {
          setFailed(true);
          setFeedback('Não foi possível confirmar a configuração. Atualize a Central DISC.');
        }
      });
    }}>
      <p className="text-sm">Informe os valores institucionais aprovados. Alterações do termo podem exigir novo convite para quem já aceitou a versão anterior.</p>
      <label className="grid gap-1 text-sm">E-mail institucional para direitos de privacidade<input name="contact" type="email" required maxLength={254} defaultValue={notice?.contact ?? ''} className="rounded-field border border-line p-2" /></label>
      <label className="grid gap-1 text-sm">Regra aprovada de guarda e descarte<textarea name="retention" required maxLength={1000} rows={3} defaultValue={notice?.retention ?? ''} className="rounded-field border border-line p-2" /></label>
      <label className="flex gap-2 text-sm"><input type="checkbox" name="approved" required /> Confirmo que estes dados e a regra de guarda foram aprovados pela RGA.</label>
      <button type="submit" className={buttonClass({ variant: 'primary' })} disabled={busy}>{busy ? 'Salvando…' : 'Salvar configuração'}</button>
      {feedback && <p role={failed ? 'alert' : 'status'}>{feedback}</p>}
    </form>
  </details>;
}

export function DiscInvite({ opportunityId, test, pilot = false, hasActiveInvite = false }: { opportunityId: string; test: boolean; pilot?: boolean; hasActiveInvite?: boolean }) {
  const [notice, setNotice] = useState('');
  const [issueError, setIssueError] = useState('');
  const [days, setDays] = useState(7);
  const [result, setResult] = useState<Awaited<ReturnType<typeof issueDiscAction>>>();
  const [busy, start] = useTransition();
  const [draft, setDraft] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  return <div className="grid gap-3">
    <label className="text-sm">Prazo em dias <input className="w-20 rounded-field border border-line p-1" type="number" min={1} max={30} value={days} onChange={e => setDays(+e.target.value)} /></label>
    <button className={buttonClass({ variant: 'primary' })} disabled={busy} onClick={() => start(async () => {
      if ((result?.url || hasActiveInvite) && !window.confirm('Gerar novo link invalida o convite anterior. Continuar?')) return;
      setIssueError('');
      try {
        const invite = await issueDiscAction(opportunityId, days, test, pilot);
        if (invite.error) { setIssueError(invite.error); return; }
        setResult(invite);
        setDraft(invite.message ?? '');
        setConfirmed(false);
        setNotice('');
      } catch {
        setResult(undefined);
        setIssueError('Não foi possível confirmar a emissão do link. Atualize a página e confira se já existe um convite ativo.');
      }
    })}>
      {busy ? 'Gerando convite…' : (result?.url || hasActiveInvite) ? 'Renovar link DISC' : test ? 'Gerar link DISC fictício' : pilot ? 'Gerar link DISC · Piloto' : 'Gerar link DISC'}
    </button>
    {hasActiveInvite && !result?.url && <p className="text-xs text-ink-2">Já existe um convite ativo. Por segurança, o link anterior não pode ser recuperado; renovar invalida o anterior.</p>}
    {issueError && <p role="alert">{issueError}</p>}
    {result?.url && <div className="grid gap-2">
      <label className="text-sm">Link individual <input readOnly value={result.url} className="block w-full rounded-field border border-line p-2" onFocus={event => event.target.select()} /></label>
      {!test && <label className="text-sm">Prévia da mensagem DISC <textarea value={draft} maxLength={3000} rows={4}
        onChange={event => { setDraft(event.target.value); setConfirmed(false); }} className="block w-full rounded-field border border-line p-2" /></label>}
      <button className="justify-self-start underline" onClick={async () => {
        try { await navigator.clipboard.writeText(result.url!); setNotice('Link copiado.'); }
        catch { setNotice('Selecione e copie o link no campo acima.'); }
      }}>Copiar link</button>
      {!test && !pilot && <button className="justify-self-start underline" disabled={busy} onClick={() => start(async () => {
        const sent = await emailDiscAction(new URL(result.url!).hash.slice(1));
        setNotice(sent.message ?? sent.error ?? '');
      })}>Enviar ao e-mail cadastrado</button>}
      {notice && <p role="status">{notice}</p>}
      {!test && <>
        <p className="text-sm">Destinatário do WhatsApp: {result.phone ? '+' + result.phone : 'Sem telefone válido'}</p>
        <label className="text-sm"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /> Revisei a mensagem e o destinatário.</label>
        <div className="flex flex-wrap items-center gap-3">
          <button className="underline" disabled={!confirmed || !draft.includes(result.url)} onClick={async () => {
            try { await navigator.clipboard.writeText(draft); setNotice('Mensagem copiada.'); }
            catch { setNotice('Selecione e copie a mensagem manualmente.'); }
          }}>Copiar mensagem</button>
          {confirmed && draft.includes(result.url) && result.phone && <a className={buttonClass({ variant: 'primary' })} href={'https://wa.me/' + result.phone + '?text=' + encodeURIComponent(draft)} target="_blank" rel="noreferrer">Enviar pelo WhatsApp</a>}
          {!pilot && <button className="underline" disabled={!confirmed || !draft.includes(result.url) || busy} onClick={() => {
            if (!window.confirm('Confirma que você enviou o convite DISC por WhatsApp?')) return;
            start(async () => {
              const response = await recordDiscWhatsappAction(new URL(result.url!).hash.slice(1));
              setNotice(response.message ?? response.error ?? '');
              setConfirmed(false);
            });
          }}>Registrar envio por WhatsApp</button>}
        </div>
        {!draft.includes(result.url) && <p className="text-sm">Inclua o link individual na mensagem.</p>}
      </>}
    </div>}
  </div>;
}

export function DiscManage({ id, action, label }: { id: string; label?: string; action: 'cancel' | 'prepare' | 'review' | 'recalculate' }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState('');
  return <div>
    <button className="underline" disabled={busy} onClick={() => start(async () => {
      if (action === 'recalculate' && !window.confirm('Gerar uma avaliação separada com a nova metodologia aprovada, preservando a anterior?')) return;
      setError('');
      try {
        const result = await manageDiscAction(id, action);
        setError(result.error ?? '');
      } catch {
        setError('Não foi possível confirmar a operação. Atualize a página e confira a situação da avaliação.');
      }
    })}>{busy ? 'Aguarde…' : label ?? (action === 'cancel' ? 'Cancelar link' : action === 'prepare' ? 'Enriquecer interpretação (IA, se habilitada)' : action === 'recalculate' ? 'Recalcular com nova chave aprovada' : 'Concluir revisão')}</button>
    {error && <p role="alert">{error}</p>}
  </div>;
}

export function DiscInterpretationEditor({ id, revision, analysis }: { id: string; revision: number; analysis: ReturnType<typeof localDiscInterpretation> }) {
  const [busy, start] = useTransition();
  const [message, setMessage] = useState('');
  const fields = [
    ['expected', 'Comportamento esperado', 400], ['detail', 'Avaliação detalhada', 2500],
    ['attention', 'Pontos de atenção', 1200], ['environment', 'Ambiente de trabalho', 1200],
    ['interview', 'Aspectos a explorar na entrevista', 1200],
  ] as const;
  return <details className="rounded-lg border border-line p-3">
    <summary className="cursor-pointer font-medium">Editar interpretação antes de concluir</summary>
    <form key={revision} className="mt-3 grid gap-3" action={form => start(async () => {
      const input = { ...Object.fromEntries(fields.map(([key]) => [key, String(form.get(key) ?? '')])),
        strengths: [0, 1, 2].map(i => String(form.get('strength' + i) ?? '')) };
      const result = await editDiscAction(id, revision, input);
      setMessage(result.message ?? result.error ?? '');
    })}>
      {fields.map(([key, label, max]) => <label className="grid gap-1 text-sm" key={key}>{label}
        <textarea name={key} required maxLength={max} rows={3} defaultValue={analysis[key]} className="rounded-field border border-line p-2" />
      </label>)}
      {[0, 1, 2].map(i => <label className="grid gap-1 text-sm" key={i}>Possível força {i + 1}
        <input name={'strength' + i} required maxLength={250} defaultValue={analysis.strengths[i]} className="rounded-field border border-line p-2" />
      </label>)}
      <button className={buttonClass({ variant: 'secondary' })} disabled={busy}>Salvar interpretação</button>
      <p role="status">{message}</p>
    </form>
  </details>;
}
