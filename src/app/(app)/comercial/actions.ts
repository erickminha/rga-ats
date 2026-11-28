'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireSession } from '@/lib/session';
import { changeCommercialProposal, linkCommercialPosting, recordCommercialFinance,
  saveCommercialPlan, saveCommercialProposal } from '@/server/commercial';

export async function commercialAction(form: FormData) {
  const ctx = await requireSession();
  const action = String(form.get('action') ?? '');
  let notice = 'Operação registrada.';
  let anchor = 'propostas';
  try {
    switch (action) {
      case 'plan': anchor = 'condicoes'; await saveCommercialPlan(ctx, form); break;
      case 'proposal': await saveCommercialProposal(ctx, form); break;
      case 'issue':
      case 'revise':
      case 'accept':
      case 'cancel': await changeCommercialProposal(ctx, form, action); break;
      case 'link': anchor = 'contratos'; await linkCommercialPosting(ctx, form); break;
      case 'payment':
      case 'invoice':
      case 'charge': anchor = 'contratos'; await recordCommercialFinance(ctx, form, action); break;
      default: notice = 'Operação indisponível.';
    }
  } catch {
    notice = 'Confira os campos, as datas, os valores e a situação do registro.';
  }
  revalidatePath('/comercial');
  redirect('/comercial?' + new URLSearchParams({ aviso: notice }) + '#' + anchor);
}
