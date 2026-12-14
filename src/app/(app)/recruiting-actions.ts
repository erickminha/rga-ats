'use server';

import { after } from 'next/server';
import { processGoogleMirror } from '@/server/google-mirror';
import { generateOpinion } from '@/server/opinion-generation';
import { publicationTarget, publishOpinion } from '@/server/opinion-publication';
import { revalidatePath } from 'next/cache';
import { assistOpinionSection, saveCustomerFeedback, saveOpinionTemplate } from "@/server/professional-opinion";
import { saveCompetencyInterview, saveCompetencyTemplate, savePostingCompetencies } from "@/server/competency-assessment";
import { requireSession } from '@/lib/session';
import { saveRecruitingAssessment, type AssessmentPart } from '@/server/recruiting-assessment';
import { createShortlistShare, recordShortlistSend, revokeRecruitingShares } from '@/server/share-links';
import { emailPublicOrigin } from '@/lib/base-url';
import { capabilityPath } from '@/lib/capability-links';

export async function saveAssessmentAction(id: string, part: AssessmentPart, form: FormData) {
  const ctx = await requireSession();
  await saveRecruitingAssessment(ctx, id, part, form);
  revalidatePath(`/candidates/${id}`);
  revalidatePath('/postings/[id]', 'page');
}

export async function presentFinalistsAction(id: string, form: FormData) {
  const ctx = await requireSession();
  if (form.get('confirmed') !== 'on') throw new Error('Confirme a autorização para apresentar os dados selecionados.');
  const origin = emailPublicOrigin();
  if (!origin) throw new Error('Origem pública indisponível.');
  const selected = form.getAll('candidates').map(String);
  const reviewed = new Map(selected.map((id) => [id, String(form.get('review-' + id) ?? '')]));
  const share = await createShortlistShare(ctx, id, selected, form.getAll('opinions').map(String), {
    pdf: form.getAll('pdf').map(String), resumes: form.getAll('resumes').map(String), discs: form.getAll('discs').map(String), reviewed,
  });
  revalidatePath(`/postings/${id}`);
  return new URL(capabilityPath('share', share.code), origin).href;
}

export async function recordFinalistsSendAction(id: string, recordId: string) {
  await recordShortlistSend(await requireSession(), id, recordId);
  revalidatePath(`/postings/${id}`);
  revalidatePath('/pipeline/operacao');
}

export async function revokeFinalistsAction(id: string) {
  const ctx = await requireSession();
  const revoked = await revokeRecruitingShares(ctx, 'shortlist', id);
  revalidatePath(`/postings/${id}`);
  revalidatePath('/pipeline/operacao');
  return revoked;
}

export async function saveCompetencyTemplateAction(form: FormData) {
  await saveCompetencyTemplate(await requireSession(), form);
  revalidatePath('/settings/modelos-avaliacao');
  revalidatePath('/postings/[id]', 'page');
}

export async function savePostingCompetenciesAction(id: string, form: FormData) {
  await savePostingCompetencies(await requireSession(), id, form);
  revalidatePath(`/postings/${id}`);
}

export async function saveCompetencyInterviewAction(id: string, form: FormData) {
  await saveCompetencyInterview(await requireSession(), id, form);
  revalidatePath(`/candidates/${id}`);
  revalidatePath('/postings/[id]', 'page');
}

export async function saveOpinionTemplateAction(form: FormData) {
  await saveOpinionTemplate(await requireSession(), form);
  revalidatePath('/settings/modelos-avaliacao');
  revalidatePath('/candidates/[id]', 'page');
}

export async function saveCustomerFeedbackAction(postingId: string, id: string, form: FormData) {
  await saveCustomerFeedback(await requireSession(), postingId, id, form);
  revalidatePath(`/postings/${postingId}`);
}

export async function assistOpinionAction(id: string, section: string, form: FormData) {
  return assistOpinionSection(await requireSession(), id, section, String(form.get('source') ?? ''), form.get('confirmed') === 'on');
}

export async function generateOpinionAction(id: string) {
  return generateOpinion(await requireSession(), id);
}

export async function saveOpinionAction(id: string, form: FormData) {
  const ctx = await requireSession();
  const intent = form.get('intent');
  const publish = intent === 'publish';
  const revision = String(form.get('opinionRevision') ?? '');
  if (!form.has('opinionRevision')) throw new Error('Revisão ausente.');
  if (publish) {
    const target = await publicationTarget(ctx, id);
    if (!target || target.clientId !== form.get('clientId') || target.postingId !== form.get('postingId')) {
      return { error: 'Confira a etapa de finalista, a empresa ativa, a vaga publicada e a configuração da pasta do Drive.' };
    }
    form.set('intent','finalize');
    form.set('reviewConfirmed','on');
  }
  let saved;
  try {
    saved = publish && form.has('reuseVersion')
      ? { revision, version: Number(form.get('reuseVersion')) }
      : await saveRecruitingAssessment(ctx, id, 'opinion', form);
  } catch (error) {
    if(error instanceof Error && /^(O parecer excede|Registre a finalidade|Informe a recomendação)/.test(error.message)) return {error:error.message};
    return { error: error instanceof Error && error.message.startsWith('Atualize a página')
      ? 'Outra edição foi salva. Copie suas alterações e atualize a página para comparar.'
      : 'Confira a recomendação, o tamanho dos campos e as autorizações para emissão.' };
  }
  let link;
  if (publish && saved.version) {
    try {
      link = await publishOpinion(ctx, id, saved.version, saved.revision);
      const key = 'Opinion:' + id + ':' + saved.version;
      after(async () => { await processGoogleMirror(ctx.orgId, key); });
    }
    catch { return { ...saved, error: 'Versão emitida. Publicação pendente. Confira a etapa de finalista e o acesso ao Drive e tente novamente.' }; }
  }
  if (intent !== 'auto') revalidatePath('/postings/[id]', 'page');
  return { ...saved, link };
}
