import Link from 'next/link';
import { requireSession } from '@/lib/session';
import { canViewClientCompanies } from '@/server/client-companies';
import { billingLabels, billingMoney, loadBilling } from '@/server/admission-billing';
import { AdmissionBillingControls } from '@/components/admission-billing-controls';
import { btnPrimary, inputClass, surface } from '@/components/form-controls';

export async function FinanceView({ input }: { input: { status?: string; periodo?: string; pagina?: string } }) {
  const ctx = await requireSession();
  if (!(await canViewClientCompanies(ctx))) return <p className="m-6">Financeiro indisponível para este perfil.</p>;
  const data = await loadBilling(ctx, input);
  const href = (page: number) => '/tasks?' + new URLSearchParams({ aba: 'financeiro', periodo: data.period, status: data.status, pagina: String(page) });
  return <section className="m-4 grid gap-4 sm:m-6">
    <h2 className="text-xl font-semibold">Financeiro · Admissões</h2>
    <form method="get" action="/tasks" className={surface + ' flex flex-wrap items-end gap-3 p-4'}>
      <input type="hidden" name="aba" value="financeiro"/>
      <label className="grid gap-1 text-sm">Período<input className={inputClass} name="periodo" type="month" defaultValue={data.month}/></label>
      <label className="grid gap-1 text-sm">Status<select className={inputClass} name="status" defaultValue={data.status}><option value="">Todos</option>{Object.entries(billingLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <button className={btnPrimary}>Filtrar mês</button><Link className="text-sm underline" href="/tasks?aba=financeiro&periodo=todos">Todos os períodos</Link>
    </form>
    <p className="text-xs text-ink-2">Período: {data.period === 'todos' ? 'todos os períodos; recebidos no mês atual (' + data.month + ')' : data.period}. Status atual, filtrado pela data de admissão, start, NF ou pagamento correspondente. Valores sem definição não compõem a soma.</p>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {data.summaries.map(card => <div key={card.status} className={surface + ' p-4'}><p className="text-sm font-medium">{card.status === 'PAID' ? 'Recebido no mês' : billingLabels[card.status]}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{billingMoney(card.cents)}</p><p className="text-xs text-ink-2">{card.count} registro(s){card.undefinedCount ? ' · ' + card.undefinedCount + ' sem valor' : ''}</p></div>)}
    </div>
    <div className={surface + ' overflow-x-auto'}>
      <table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b border-line"><th scope="col" className="p-3">Cliente / vaga / candidato</th><th scope="col" className="p-3">Admissão</th><th scope="col" className="p-3">Faturamento e ações</th></tr></thead><tbody>
      {data.rows.map(row => <tr className="border-b border-line align-top" key={row.id}><td className="p-3"><strong>{row.client}</strong><p>{row.posting}</p><Link className="underline" href={'/candidates/' + row.opportunityId}>{row.candidate}</Link></td><td className="p-3">{row.admittedAt.split('-').reverse().join('/')}</td><td className="p-3"><AdmissionBillingControls key={row.id + ':' + row.status + ':' + row.amount} row={row}/></td></tr>)}
      {!data.rows.length && <tr><td className="p-4" colSpan={3}>Nenhuma admissão neste filtro.</td></tr>}
      </tbody></table>
    </div>
    <div className="flex gap-4 text-sm">{data.page > 1 && <Link href={href(data.page - 1)}>Anterior</Link>}{data.more && <Link href={href(data.page + 1)}>Próxima</Link>}</div>
  </section>;
}
