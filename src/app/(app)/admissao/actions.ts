'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { PerformanceInviteRole } from '@prisma/client';
import { emailPublicOrigin } from '@/lib/base-url';
import { issuePerformanceInvite, revokePerformanceInvite } from '@/server/performance-invitations';
import { requireSession } from '@/lib/session';
import { confirmAdmission, openAdmission, receiveAdmissionDocument, recordPerformance, registerAdmissionChecklist,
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
  revalidatePath('/comercial/[id]', 'page');
  redirect('/admissao?' + new URLSearchParams({ ficha: id, aviso: message }) + (id ? '#ficha' : ''));
}


export async function managePerformanceInvite(reviewId: string, role: PerformanceInviteRole, days?: number) {
  const ctx = await requireSession();
  try {
    if (days === undefined) {
      await revokePerformanceInvite(ctx, reviewId, role);
      revalidatePath('/admissao');
      return { message: 'Convite revogado.' };
    }
    const origin = emailPublicOrigin();
    if (!origin) return { error: 'O endereço público do ATS precisa ser configurado.' };
    const token = await issuePerformanceInvite(ctx, reviewId, role, days);
    revalidatePath('/admissao');
    return { url: origin + '/avaliacao-desempenho#' + token };
  } catch {
    return { error: 'Confira a permissão, a avaliação e o prazo do convite.' };
  }
}
