'use client';

import { useState, useTransition } from 'react';
import { syncTalentsAction } from '@/app/(app)/settings/import/sincronizar/actions';
import { buttonClass } from '@/components/ui/button';
import { cvReviewReasons } from '@/lib/rga-sheet-cv';
import { RgaImportReport } from './rga-import-report';

export function RgaSync({ configured, dailyEnabled }: { configured: boolean; dailyEnabled: boolean }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof syncTalentsAction>>['result']>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(false);
  const [busy, start] = useTransition();
  function run(mode: 'confirm' | 'preview') {
    start(async () => {
      setError('');
      try {
        const response = await syncTalentsAction(mode, result?.ticket ?? null, retry);
        setResult(response.result);
        if (response.error) setError(response.error);
      } catch { setError('A conexão foi interrompida. Consulte o histórico e gere outra prévia.'); setResult(undefined); }
    });
  }
  return <section id="sincronizacao-talentos" className="rga-card grid gap-3 p-5" aria-labelledby="titulo-sync">
    <h2 id="titulo-sync" className="text-lg font-semibold">Sincronização do Banco de Talentos</h2>
    <p className="text-sm">Confira os cadastros novos e os textos integrais a atualizar. Só confirme os lotes depois de aprovar a prévia e confirmar o backup.</p>
    <p className="text-sm">{configured ? 'Leitura manual configurada.' : 'A planilha ainda precisa ser conectada em homologação.'}
      {' '}{dailyEnabled ? 'A rotina diária está habilitada no ATS.' : 'A rotina diária está desativada no ATS.'}</p>
    <label className="text-sm"><input type="checkbox" checked={retry} disabled={busy || !configured} onChange={e => {
      setRetry(e.target.checked); setResult(undefined);
    }} /> Reprocessar também os registros com erro</label>
    <button type="button" className={buttonClass({ variant: 'secondary' })} disabled={busy || !configured} onClick={() => run('preview')}>Ver prévia da sincronização</button>
    {busy && <p role="status">Processando…</p>}
    {error && <p role="alert">{error}</p>}
    {result && <div className="grid gap-3" aria-live="polite">
      <p>{result.changed} cadastros a processar · {result.cvPending} textos CV ainda a atualizar</p>
      {'cvImported' in result && <p>{result.cvImported} textos CV gravados neste lote.</p>}
      {result.issues.length > 0 && <details>
        <summary>Linhas para revisão ({result.issues.length})</summary>
        <ul className="mt-2 max-h-80 overflow-y-auto pl-5">
          {result.issues.map(({ row, reason }) => <li key={row + ':' + reason}>Linha {row} · {cvReviewReasons[reason] ?? reason}</li>)}
        </ul>
      </details>}
      {result.report && <RgaImportReport report={result.report} />}
      {result.ticket && <button type="button" disabled={busy} className={buttonClass({ variant: 'primary' })} onClick={() => run('confirm')}>Confirmar este lote</button>}
      {!result.ticket && result.count > 0 && <p>Lote registrado no histórico de importações.</p>}
    </div>}
  </section>;
}
