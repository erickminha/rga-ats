import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { taskDay } from '@/lib/task-dates';
import { addDays, dateKey, today } from '@/server/commercial/common';
import { closeReplacement, convertContract, linkContractJob, recordWarranty, requestReplacement } from '@/server/commercial/contracts';
import { changeProposal, saveDeal, saveProposal } from '@/server/commercial/deals';
import { registerExternalSend } from '@/server/commercial/messages';
import { issuePerformanceInvite, publicPerformance, revokePerformanceInvite } from '@/server/performance-invitations';
import { confirmAdmission, openAdmission, receiveAdmissionDocument, recordPerformance, registerAdmissionChecklist,
  savePerformanceTemplate, schedulePerformance, verifyAdmissionDocument } from '@/server/admission';
import { readStoredFile } from '@/server/storage';
import { eraseCandidateData } from '@/server/retention';
import { candidate, createOrg } from './fixtures';
import { hasDb } from './setup';

const form = (values: Record<string, string>) => {
  const fields = new FormData();
  for (const [key, value] of Object.entries(values)) fields.set(key, value);
  return fields;
};

describe.skipIf(!hasDb)('Admissão, garantia e desempenho', () => {
  it('mantém admissão efetiva, documentos privados, reposição e avaliação em registros distintos', async () => {
    const { org, admin, stages } = await createOrg();
    const foreign = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    const client = await db.clientCompany.create({ data: { orgId: org.id, name: 'Empresa fictícia de admissão' } });
    const posting = await db.posting.create({ data: { orgId: org.id, clientCompanyId: client.id, title: 'Vaga de teste', slug: 'vaga-admissao' } });
    await db.organization.update({ where: { id: org.id }, data: { kind: 'AGENCY' } });
    const day = today();
    const later = dateKey(addDays(day, 90));
    const deal = await saveDeal(ctx, form({ companyId: client.id, ownerId: admin.id, title: 'Seleção fictícia', stage: 'NEGOTIATION' }));
    const proposal = await saveProposal(ctx, form({
      dealId: deal.id, roleTitle: posting.title, clientContact: 'Pessoa fictícia', vacancyCount: '1',
      salary: '2000', feeKind: 'FIXED', fee: '1000', minimum: '0', discount: '0',
      warrantyDays: '45', cancelRate: '0', interviewCancelRate: '0', validUntil: later, presentationDays: '7',
      finalistCount: '3', paymentTerms: 'Vencimento definido no instrumento',
    }));
    await registerExternalSend(ctx, form({ proposalId: proposal.id, note: 'Envio fictício' }));
    await changeProposal(ctx, form({ proposalId: proposal.id, status: 'REVIEW' }));
    await changeProposal(ctx, form({ proposalId: proposal.id, status: 'ACCEPTED', acceptedBy: 'Empresa fictícia', acceptanceEvidence: 'Aceite fictício' }));
    const contract = await convertContract(ctx, form({
      proposalId: proposal.id, subject: posting.title, startsAt: dateKey(day), endsAt: later, firstDueAt: dateKey(day),
      installments: '1', acceptedAt: dateKey(day), acceptedBy: 'Empresa fictícia', acceptanceEvidence: 'Aceite fictício',
      cancellationTerms: 'Condições fictícias', responsibilities: 'Acompanhamento de teste', warrantyReplacementFee: '0', expiredReplacementFee: '10',
    }));
    await linkContractJob(ctx, form({ contractId: contract.id, postingId: posting.id, units: '1' }));
    const { opportunity, contact } = await candidate(org.id, stages, [[0, 1]], { postingId: posting.id, emails: ['pessoa@example.invalid'] });
    await expect(openAdmission(ctx, form({ opportunityId: opportunity.id }))).rejects.toThrow('indisponível');
    await db.opportunity.update({ where: { id: opportunity.id }, data: { status: 'HIRED' } });
    const [id, repeated] = await Promise.all([openAdmission(ctx, form({ opportunityId: opportunity.id })),
      openAdmission(ctx, form({ opportunityId: opportunity.id }))]);
    expect(id).toBe(repeated);
    expect((await db.admissionRecord.findUniqueOrThrow({ where: { id } })).startedOn).toBeNull();
    await registerAdmissionChecklist(ctx, id, form({ label: 'Comprovante fictício' }));
    const doc = await db.admissionDocument.findFirstOrThrow({ where: { admissionId: id } });
    const pdf = await PDFDocument.create();
    pdf.addPage();
    const upload = form({ documentId: doc.id });
    upload.set('file', new File([Buffer.from(await pdf.save())], 'ficticio.pdf', { type: 'application/pdf' }));
    await expect(receiveAdmissionDocument({ ...ctx, orgId: foreign.org.id }, id, upload)).rejects.toThrow('indisponível');
    await receiveAdmissionDocument(ctx, id, upload);
    await verifyAdmissionDocument(ctx, id, form({ documentId: doc.id }));
    const stored = await db.admissionDocument.findUniqueOrThrow({ where: { id: doc.id }, include: { file: true } });
    expect(stored).toMatchObject({ verifiedAt: expect.any(Date), file: { orgId: org.id, contactId: contact.id, deletePendingAt: null } });
    expect((await readStoredFile(stored.file!.key)).subarray(0, 4).toString()).toBe('%PDF');
    await savePerformanceTemplate(ctx, form({ name: 'Modelo fictício', offsets: '30,45,60,90', questions: 'Quais foram os resultados?' }));
    const template = await db.performanceTemplate.findFirstOrThrow({ where: { orgId: org.id } });
    await expect(schedulePerformance(ctx, id, form({ templateId: template.id }))).rejects.toThrow('admissão efetiva');
    await confirmAdmission(ctx, id, form({ startedOn: taskDay(), contractId: contract.id }));
    const warranty = await db.commercialWarranty.findUniqueOrThrow({ where: { opportunityId: opportunity.id } });
    expect(warranty).toMatchObject({ contractId: contract.id, startsAt: day, endsAt: addDays(day, 45) });
    await expect(recordWarranty(ctx, form({ contractId: contract.id, opportunityId: opportunity.id,
      startsAt: dateKey(addDays(day, -1)) }))).rejects.toThrow();
    const replacementPosting = await db.posting.create({ data: { orgId: org.id, clientCompanyId: client.id,
      title: 'Vaga de reposição fictícia', slug: 'vaga-reposicao-admissao' } });
    const replacement = await requestReplacement(ctx, form({ warrantyId: warranty.id, reason: 'Reposição fictícia autorizada',
      requestedAt: dateKey(day), chargeReason: 'Cobertura sem cobrança no contrato de teste' }));
    await closeReplacement(ctx, form({ replacementId: replacement.id, postingId: replacementPosting.id }));
    expect(await db.commercialContractJob.findUnique({ where: { postingId: replacementPosting.id } }))
      .toMatchObject({ isReplacement: true, contractId: contract.id });
    expect(await db.commercialReceivable.count({ where: { contractId: contract.id } })).toBe(1);
    await schedulePerformance(ctx, id, form({ templateId: template.id }));
    await schedulePerformance(ctx, id, form({ templateId: template.id }));
    const reviews = await db.performanceReview.findMany({ where: { admissionId: id }, orderBy: { cycleDays: 'asc' } });
    expect(reviews.map(review => review.cycleDays)).toEqual([30, 45, 60, 90]);
    const reviewId = reviews[0].id;
    await expect(issuePerformanceInvite({ ...ctx, orgId: foreign.org.id }, reviewId, 'MANAGER', 7)).rejects.toThrow('indisponível');
    const stale = await issuePerformanceInvite(ctx, reviewId, 'MANAGER', 7);
    const active = await issuePerformanceInvite(ctx, reviewId, 'MANAGER', 7);
    expect(await publicPerformance(stale)).toBeNull();
    expect(await publicPerformance(active)).toEqual({ role: 'MANAGER', cycleDays: 30, questions: template.questions });
    expect(await publicPerformance(active, [])).toHaveProperty('error');
    expect(await publicPerformance(active, ['Resposta fictícia do gestor'])).toEqual({ done: true });
    expect(await publicPerformance(active, ['Tentativa duplicada'])).toEqual({ done: true });
    const self = await issuePerformanceInvite(ctx, reviewId, 'SELF', 7);
    await revokePerformanceInvite(ctx, reviewId, 'SELF');
    expect(await publicPerformance(self)).toBeNull();
    await recordPerformance(ctx, id, form({ reviewId, confirmed: 'on', 'answer-0': 'Autoavaliação fictícia' }), 'self');
    expect(await db.performanceReview.findUniqueOrThrow({ where: { id: reviews[0].id } })).toMatchObject({
      managerAt: expect.any(Date), selfAt: expect.any(Date), selfAnswers: ['Autoavaliação fictícia'],
    });
    await db.opportunity.update({ where: { id: opportunity.id }, data: { status: 'ARCHIVED' } });
    await eraseCandidateData(ctx, contact.id);
    expect(await db.admissionRecord.findUnique({ where: { id } })).toBeNull();
    expect(await db.performanceReview.count({ where: { admissionId: id } })).toBe(0);
  });
});
