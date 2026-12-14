'use server';
import { revalidatePath } from 'next/cache';
import { requireSession } from '@/lib/session';
import { BillingError, changeAdmissionBilling } from '@/server/admission-billing';

export type BillingActionState = { error?: string; message?: string };
export async function saveAdmissionBilling(id: string, _previous: BillingActionState, form: FormData): Promise<BillingActionState> {
  const ctx = await requireSession();
  try {
    const result = await changeAdmissionBilling(ctx, id, {
      operation: String(form.get('operation') ?? ''), amount: String(form.get('amount') ?? ''),
      invoiceNumber: String(form.get('invoiceNumber') ?? ''), date: String(form.get('date') ?? ''),
      notes: form.has('notes') ? String(form.get('notes') ?? '') : undefined,
      expectedStatus: String(form.get('expectedStatus') ?? ''), expectedAmount: String(form.get('expectedAmount') ?? ''),
    });
    revalidatePath('/tasks');
    revalidatePath('/candidates/' + result.opportunityId);
    if (result.postingId) revalidatePath('/postings/' + result.postingId);
    return { message: 'Faturamento atualizado.' };
  } catch (error) {
    return { error: error instanceof BillingError ? error.message : 'Não foi possível salvar. Atualize a página e confira o estado antes de repetir.' };
  }
}
