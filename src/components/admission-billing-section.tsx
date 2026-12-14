import Link from 'next/link';
import { requireSession } from '@/lib/session';
import { canViewClientCompanies } from '@/server/client-companies';
import { billingRows } from '@/server/admission-billing';
import { AdmissionBillingControls } from '@/components/admission-billing-controls';
import { surface } from '@/components/form-controls';

export async function AdmissionBillingSection({ opportunityId, postingId }: { opportunityId?: string; postingId?: string }) {
  const ctx = await requireSession();
  if ((!opportunityId && !postingId) || !(await canViewClientCompanies(ctx))) return null;
  const rows = await billingRows(ctx, { opportunityId, postingId });
  if (!rows.length) return null;
  return <section id="faturamento-admissao" className={surface + ' my-4 grid gap-3 p-4'}>
    <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">Faturamento das admissões</h2><Link href="/tasks?aba=financeiro&periodo=todos" className="text-sm underline">Abrir financeiro</Link></div>
    {rows.map(row => <article key={row.id} className="grid gap-2"><p className="text-sm font-medium">{row.candidate} · {row.client}</p>
      <AdmissionBillingControls key={row.id + ':' + row.status + ':' + row.amount} row={row}/></article>)}
  </section>;
}
