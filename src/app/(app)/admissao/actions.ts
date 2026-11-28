'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/session';
import { confirmAdmission, finishGuarantee, openAdmission, receiveAdmissionDocument, recordPerformance, registerAdmissionChecklist,
  savePerformanceTemplate, schedulePerformance, verifyAdmissionDocument } from '@/server/admission';

export async function admissionAction(form: FormData) {
  const ctx = await requireSession();
  const action = String(form.get('action') ?? '');
  let id = String(form.get('id') ?? '').slice(0, 100);
  let message = 'Registro atualizado.';
  try {
    switch (action) {
      case 'open': id = await openAdmission(ctx, form); break;
      case 'confirm': await confirmAdmission(ctx, id, form); break;
      case 'checklist': await registerAdmissionChecklist(ctx, id, form); break;
      case 'receive': await receiveAdmissionDocument(ctx, id, form); break;
      case 'verify': await verifyAdmissionDocument(ctx, id, form); break;
      case 'close': await finishGuarantee(ctx, id, form, false); break;
      case 'replace': await finishGuarantee(ctx, id, form, true); break;
      case 'template': await savePerformanceTemplate(ctx, form); break;
      case 'schedule': await schedulePerformance(ctx, id, form); break;
      case 'manager':
      case 'self': await recordPerformance(ctx, id, form, action); break;
      default: message = 'Operação indisponível.';
    }
  } catch {
    message = 'Confira os dados, o acesso e a situação do registro.';
  }
  revalidatePath('/admissao');
  revalidatePath('/postings');
  redirect('/admissao?' + new URLSearchParams({ ficha: id, aviso: message }) + (id ? '#ficha' : ''));
}
