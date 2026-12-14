'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { reviewAction } from '@/app/(app)/review-actions';
import type { nextReview, ReviewChoice } from '@/server/quick-review';
import { btnPrimary, btnSecondary } from './form-controls';

type Row = NonNullable<Awaited<ReturnType<typeof nextReview>>>;
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function Resume({ row, terms }: { row: Row; terms: string[] }) {
  const [pdf, setPdf] = useState(!row.text && !!row.pdf);
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!pdf || !row.pdf) return;
    let object = '';
    const controller = new AbortController();
    fetch('/api/files/' + encodeURIComponent(row.pdf) + '?stream', { signal: controller.signal, cache: 'no-store', redirect: 'error' })
      .then(async response => {
        const blob = await response.blob();
        if (!response.ok || blob.type !== 'application/pdf') throw new Error();
        if (!controller.signal.aborted) setUrl(object = URL.createObjectURL(blob));
      }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (object) URL.revokeObjectURL(object); };
  }, [pdf, row.pdf]);
  const keywords = new Set(fold(terms.join(' ')).split(/[^a-z0-9]+/).filter(t => t.length > 2 && !['para','com','dos','das','uma'].includes(t)));
  return <div className="min-h-0 overflow-auto p-4 sm:p-6">
    {row.pdf && row.text && <button className="mb-3 underline" onClick={() => { setUrl(''); setPdf(!pdf); }}>{pdf ? 'Ver texto destacado' : 'Ver PDF'}</button>}
    {pdf ? failed ? 'PDF indisponível.' : url ? <iframe title="Currículo" className="h-[90%] w-full" src={url} /> : 'Abrindo PDF…'
      : <div className="whitespace-pre-wrap text-sm leading-7 break-words">{row.text?.split(/(\p{L}[\p{L}\d]*)/gu).map((word,i) =>
        keywords.has(fold(word)) ? <mark key={i} className="rounded bg-amber-100 text-amber-950">{word}</mark> : word) || 'Currículo sem texto disponível.'}</div>}
  </div>;
}

export function QuickReview({ postingId, terms, reasons }: { postingId: string; terms: string[]; reasons: {id: string; name: string}[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const router = useRouter();
  const [row,setRow] = useState<Row | null>(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [reject,setReject] = useState(false);
  const [skip,setSkip] = useState<string[]>([]);
  useEffect(() => { if (!busy && dialog.current?.open) dialog.current.focus(); }, [busy, reject]);
  async function load(choice?: ReviewChoice | 'skip', reasonId = '') {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    const ignored = choice === 'skip' && row ? [...skip,row.id] : choice ? skip : [];
    try {
      const res = await reviewAction(postingId, ignored, choice && choice !== 'skip' && row
        ? { choice, reasonId, stageId: row.stageId, id: row.id } : undefined);
      if ('error' in res) { setMessage(res.error ?? 'Confira a participação.'); return; }
      setMessage(choice === 'approve' ? 'Convite DISC enviado.' : choice === 'bank' ? 'Mantido no banco de talentos.' : choice === 'reject' ? 'Reprovação registrada.' : '');
      setSkip(ignored);
      setReject(false);
      setRow(res.row);
    } catch { setMessage('Falha ao atualizar a fila. Feche e reabra para conferir.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <>
    <button className={btnSecondary} onClick={() => { setRow(null); setReject(false); dialog.current?.showModal(); void load(); }}>Triagem relâmpago</button>
    <dialog ref={dialog} aria-label="Triagem relâmpago" onClose={() => router.refresh()} onCancel={e => { if (busy) e.preventDefault(); }}
      onKeyDown={e => {
        if (!row || busy || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing || reject) return;
        const key = e.key.toLowerCase();
        if (!['a','b','r'].includes(key)) return;
        e.preventDefault();
        if (key === 'r') setReject(true);
        else void load(key === 'a' ? 'approve' : 'bank');
      }}
      className="m-auto h-[94dvh] max-h-none w-[96vw] max-w-6xl rounded-card bg-surface text-ink backdrop:bg-black/40">
      <div className="grid h-full grid-rows-[minmax(0,1fr)_auto] md:grid-cols-[1fr_19rem] md:grid-rows-1">
        {row ? <Resume key={row.id} row={row} terms={terms} /> : <p className="m-auto p-6">{busy ? 'Buscando currículo…' : 'Fim da fila de triagem.'}</p>}
        <aside className="flex max-h-[52dvh] flex-col gap-3 overflow-y-auto border-line p-4 max-md:border-t md:max-h-none md:border-l">
          <button className="self-end text-sm underline" disabled={busy} onClick={() => dialog.current?.close()}>Fechar</button>
          <div role="status" className="text-sm">{busy ? 'Aguarde…' : message}</div>
          {row && <><div><h2 className="text-lg font-semibold">{row.name}</h2><p className="text-sm">{row.headline}</p></div>
            <fieldset disabled={busy} className="grid gap-2">
              {reject ? <><strong>Motivo da reprovação</strong>
                {reasons.map(r => <button key={r.id} className={btnSecondary} onClick={() => load('reject',r.id)}>{r.name}</button>)}
                {!reasons.length && <p>Cadastre um motivo de reprovação nas configurações.</p>}
                <button onClick={() => setReject(false)}>Voltar</button></> :
                <><button className={btnPrimary} onClick={() => load('approve')}>A · Aprovar e enviar DISC</button>
                <button className={btnSecondary} onClick={() => load('bank')}>B · Banco de talentos</button>
                <button className={btnSecondary} onClick={() => setReject(true)}>R · Reprovar com motivo</button>
                <button className="py-2 text-sm underline" onClick={() => load('skip')}>Pular por enquanto</button></>}
            </fieldset></>}
        </aside>
      </div>
    </dialog>
  </>;
}
