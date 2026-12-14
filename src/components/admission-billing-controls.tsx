'use client';
import { useActionState, useState } from 'react';
import type { BillingRow } from '@/server/admission-billing';
import { saveAdmissionBilling, type BillingActionState } from '@/app/(app)/tasks/billing-actions';
import { btnPrimary, btnTonal, inputClass, textareaClass } from '@/components/form-controls';

const labels: Record<string, string> = {
  DRAFT: 'Aguardando start', READY_TO_INVOICE: 'Pronto para NF', INVOICED: 'NF emitida · A receber',
  PAID: 'Recebido', EXEMPT: 'Reposição isenta', CANCELLED: 'Cancelado',
};
const money = (v: number | null) => v === null ? 'A definir' : (v / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function AdmissionBillingControls({ row }: { row: BillingRow }) {
  const [state, action, pending] = useActionState<BillingActionState, FormData>(saveAdmissionBilling.bind(null, row.id), {});
  const [copyStatus, setCopyStatus] = useState('');
  const expected = <><input type="hidden" name="expectedStatus" value={row.status}/><input type="hidden" name="expectedAmount" value={row.amount ?? ''}/></>;
  const editable = row.status === 'DRAFT' || row.status === 'READY_TO_INVOICE';
  const showNF = row.status === 'READY_TO_INVOICE' || row.status === 'INVOICED' || row.status === 'PAID';
  const nfData = [
    'Razão social: ' + (row.legalName || 'A confirmar (' + row.client + ')'),
    'CNPJ: ' + (row.cnpj || 'A confirmar'),
    'Endereço: ' + (row.address || 'A confirmar'),
    (row.emailIsFinancial ? 'E-mail financeiro: ' : 'E-mail cadastrado (confirmar financeiro): ') + (row.email || 'A confirmar'),
    'Descrição sugerida: Serviços de recrutamento e seleção — ' + row.posting + ' · contratação de ' + row.candidate,
    'Valor: ' + money(row.amount),
  ].join('\n');
  return <div className="grid gap-2 rounded-lg border border-line p-3 text-sm">
    <p><strong>{labels[row.status] ?? 'Estado desconhecido'}</strong> · {money(row.amount)}</p>
    {row.billedAt && <p>Start: {row.billedAt.split('-').reverse().join('/')}</p>}
    {row.invoiceNumber && <p>NF {row.invoiceNumber} {row.invoicedAt && ' · ' + row.invoicedAt.split('-').reverse().join('/')}</p>}
    {row.paidAt && <p>Recebido em {row.paidAt.split('-').reverse().join('/')}</p>}
    {editable && <form action={action} className="grid gap-2">{expected}
      <label className="grid gap-1">Valor cobrado (R$)<input key={String(row.amount)} className={inputClass} name="amount" type="number" min="0.01" max="21474836.47" step="0.01" required defaultValue={row.amount === null ? '' : (row.amount / 100).toFixed(2)} disabled={pending}/></label>
      <label className="grid gap-1">Observações de faturamento (opcional)<textarea className={textareaClass} name="notes" maxLength={2000} defaultValue={row.notes ?? ''} disabled={pending}/></label>
      <div className="flex flex-wrap gap-2"><button name="operation" value="save" className={btnTonal} disabled={pending}>Salvar valor</button>
      {row.status === 'DRAFT' && <button name="operation" value="release" className={btnPrimary} disabled={pending}>Liberar faturamento / NF</button>}</div>
    </form>}
    {showNF && <details className="rounded-lg border border-line p-2">
      <summary className="cursor-pointer font-medium">Dados para NF</summary>
      <p className="mt-2 text-xs text-ink-2">Confira os dados no emissor externo. Este painel não emite nota fiscal.</p>
      <textarea className={textareaClass + ' mt-2 w-full'} aria-label="Dados para nota fiscal" rows={7} readOnly value={nfData}/>
      <button type="button" className={btnTonal} onClick={async () => { try { await navigator.clipboard.writeText(nfData); setCopyStatus('Dados copiados.'); } catch { setCopyStatus('Selecione e copie os dados manualmente.'); } }}>Copiar dados</button>
      {copyStatus && <p role="status">{copyStatus}</p>}
      {(!row.legalName || !row.cnpj || !row.address || !row.email) && <p className="mt-2 text-xs">Cadastro incompleto: confirme os campos faltantes com o cliente antes da emissão.</p>}
    </details>}
    {row.status === 'READY_TO_INVOICE' && <form action={action} className="grid gap-2">{expected}
      <input type="hidden" name="operation" value="invoice"/>
      <label className="grid gap-1">Número da NF já emitida<input name="invoiceNumber" className={inputClass} maxLength={100} required disabled={pending}/></label>
      <label className="grid gap-1">Data da emissão (opcional, hoje se vazia)<input name="date" type="date" min={row.billedAt ?? undefined} className={inputClass} disabled={pending}/></label>
      <button className={btnPrimary} disabled={pending}>Registrar NF</button>
    </form>}
    {row.status === 'INVOICED' && <form action={action} className="grid gap-2">{expected}
      <input type="hidden" name="operation" value="pay"/>
      <label className="grid gap-1">Data do pagamento (opcional, hoje se vazia)<input name="date" type="date" min={row.invoicedAt ?? undefined} className={inputClass} disabled={pending}/></label>
      <button className={btnPrimary} disabled={pending}>Confirmar recebimento</button>
    </form>}
    {!editable && row.notes && <p>Observações: {row.notes}</p>}
    {pending && <p role="status">Salvando…</p>}
    {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
    {state.message && <p role="status">{state.message}</p>}
  </div>;
}
