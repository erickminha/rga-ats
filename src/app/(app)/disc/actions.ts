'use server';

import { revalidatePath } from 'next/cache';
import { requireSession } from '@/lib/session';
import { emailPublicOrigin } from '@/lib/base-url';
import { messageFor, readWhatsappTemplates, whatsappPhone } from '@/lib/rga-productivity';
import { readCareerProfile } from '@/lib/talent-profile';
import { cancelDisc, createDiscInvite, createIndependentDiscInvite, discMessage, editDiscInterpretation, emailDisc, prepareDisc, recalculateDisc, recordDiscWhatsapp, reviewDisc } from '@/server/native-disc';

export async function issueDiscAction(opportunityId: string, days: number, simulation: boolean) {
  return issueInvite({ opportunityId }, days, simulation);
}

export async function issueIndependentDiscAction(contactId: string, days: number, simulation: boolean, authorization: string) {
  return issueInvite({ contactId, authorization }, days, simulation);
}

async function issueInvite(subject: { opportunityId: string } | { contactId: string; authorization: string }, days: number, simulation: boolean) {
  const ctx = await requireSession();
  const origin = emailPublicOrigin();
  if (!origin) return { error: 'O endereço público do ATS precisa ser configurado.' };
  try {
    const { token, name, title, organization, phones, careerProfile } = 'contactId' in subject
      ? await createIndependentDiscInvite(ctx, subject.contactId, days, simulation === true, subject.authorization)
      : await createDiscInvite(ctx, subject.opportunityId, days, simulation === true);
    const url = origin + '/avaliacao-disc#' + token;
    const template = readWhatsappTemplates(organization.whatsappTemplates).disc;
    const message = !simulation && template && title
      ? messageFor('disc', { name, job: title, brand: organization.name, discUrl: url }, template)
      : discMessage(name, title, url);
    const phone = simulation ? null : [readCareerProfile(careerProfile).whatsapp ?? '', ...phones].map(whatsappPhone).find(Boolean);
    revalidatePath('/disc');
    return { url, message, phone };
  } catch { return { error: 'Não foi possível gerar o convite. Confira o cadastro, o prazo e a autorização da avaliação.' }; }
}

export async function manageDiscAction(id: string, action: 'cancel' | 'prepare' | 'review' | 'recalculate') {
  const ctx = await requireSession();
  try {
    if (action === 'cancel') await cancelDisc(ctx, id);
    else if (action === 'prepare') await prepareDisc(ctx, id);
    else if (action === 'review') await reviewDisc(ctx, id);
    else if (action === 'recalculate') await recalculateDisc(ctx, id);
    else return { error: 'Operação inválida.' };
    revalidatePath('/disc');
    return { ok: true };
  } catch { return { error: 'A operação não pôde ser realizada. Confira a permissão e o histórico DISC na ficha.' }; }
}

export async function emailDiscAction(token: string) {
  const ctx = await requireSession();
  const origin = emailPublicOrigin();
  if (!origin) return { error: 'O endereço público não está configurado.' };
  try {
    await emailDisc(ctx, token, origin);
    revalidatePath('/disc');
    return { message: 'Convite enviado por e-mail.' };
  } catch { return { error: 'Não foi possível enviar o convite. Confira o endereço cadastrado e a integração de e-mail.' }; }
}

export async function editDiscAction(id: string, revision: number, input: unknown) {
  const ctx = await requireSession();
  try {
    await editDiscInterpretation(ctx, id, revision, input);
    revalidatePath('/disc');
    return { message: 'Interpretação salva. Confira antes de concluir a revisão.' };
  } catch { return { error: 'Não foi possível salvar. Atualize a página e confira os campos.' }; }
}

export async function recordDiscWhatsappAction(token: string) {
  const ctx = await requireSession();
  try {
    await recordDiscWhatsapp(ctx, token);
    revalidatePath('/candidates/[id]', 'page');
    revalidatePath('/disc');
    return { message: 'Envio informado registrado no histórico.' };
  } catch {
    return { error: 'Não foi possível registrar o envio. Confira se o convite ainda está vigente.' };
  }
}
