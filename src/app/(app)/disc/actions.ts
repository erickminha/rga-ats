'use server';

import { revalidatePath } from 'next/cache';
import { requireSession } from '@/lib/session';
import { discPublicOrigin } from '@/lib/base-url';
import { messageFor, readWhatsappTemplates, whatsappPhone } from '@/lib/rga-productivity';
import { readCareerProfile } from '@/lib/talent-profile';
import { DiscInviteError, cancelDisc, createStandardDiscInvite, discMessage, editDiscInterpretation, emailDisc, prepareDisc, recalculateDisc, recordDiscWhatsapp, reviewDisc, savePilotPrivacy } from '@/server/native-disc';

export async function savePilotPrivacyAction(form: FormData) {
  const ctx = await requireSession();
  try {
    await savePilotPrivacy(ctx, form);
    revalidatePath('/disc');
    return { message: 'Configuração de privacidade salva.' };
  } catch (error) {
    return { error: error instanceof DiscInviteError ? error.message : 'Não foi possível salvar a configuração. Tente novamente.' };
  }
}

export async function issueDiscAction(opportunityId: string, days: number) {
  const ctx = await requireSession();
  const origin = await discPublicOrigin();
  if (!origin) return { error: 'O endereço público do ATS precisa ser configurado.' };
  try {
    const { token, name, title, organization, phones, careerProfile, simulation, pilot } = await createStandardDiscInvite(ctx, opportunityId, days);
    const url = origin + '/avaliacao-disc#' + token;
    const template = readWhatsappTemplates(organization.whatsappTemplates).disc;
    const message = pilot ? 'Olá, ' + name + '! A RGA convida você a responder voluntariamente ao questionário DISC. Participar ou recusar não interfere na sua candidatura. As somas experimentais serão usadas somente para conferir o método, nunca na seleção. ' + url : !simulation && template
      ? messageFor('disc', { name, job: title, brand: organization.name, discUrl: url }, template)
      : discMessage(name, title, url);
    const phone = simulation ? null : [readCareerProfile(careerProfile).whatsapp ?? '', ...phones].map(whatsappPhone).find(Boolean);
    revalidatePath('/disc');
    revalidatePath('/candidates/[id]', 'page');
    return { url, message, phone, simulation, pilot };
  } catch (error) { return { error: error instanceof DiscInviteError ? error.message : 'Não foi possível gerar o convite agora. Atualize a Central DISC e tente novamente.' }; }
}

export async function manageDiscAction(id: string, action: 'cancel' | 'prepare' | 'review' | 'recalculate') {
  const ctx = await requireSession();
  try {
    if (action === 'cancel') await cancelDisc(ctx, id);
    else if (action === 'prepare') await prepareDisc(ctx, id);
    else if (action === 'review') {
      await reviewDisc(ctx, id);
      revalidatePath('/candidates/[id]', 'page');
    }
    else if (action === 'recalculate') await recalculateDisc(ctx, id);
    else return { error: 'Operação inválida.' };
    revalidatePath('/disc');
    return { ok: true };
  } catch { return { error: 'A operação não pôde ser realizada. Confira a permissão e o histórico DISC na ficha.' }; }
}

export async function emailDiscAction(token: string) {
  const ctx = await requireSession();
  const origin = await discPublicOrigin();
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
    revalidatePath('/disc');
    revalidatePath('/candidates/[id]', 'page');
    return { message: 'Envio informado registrado no histórico.' };
  } catch {
    return { error: 'Não foi possível registrar o envio. Confira se o convite ainda está vigente.' };
  }
}
