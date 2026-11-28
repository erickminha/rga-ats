import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { taskDay } from '@/lib/task-dates';
import { changeCommercialProposal, linkCommercialPosting, saveCommercialPlan, saveCommercialProposal } from '@/server/commercial';
import { confirmAdmission, finishGuarantee, openAdmission, receiveAdmissionDocument, recordPerformance, registerAdmissionChecklist,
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
    const planId = await saveCommercialPlan(ctx, form({ name: 'Condição fictícia', billing: 'PER_VACANCY',
      fixed: '1000', minimum: '0', rate: '0', deliveryDays: '14', guaranteeDays: '45',
      conditions: 'Reposição dentro de 45 dias mediante análise', active: 'on' }));
    const proposalId = await saveCommercialProposal(ctx, form({ clientId: client.id, planId, number: 'P-001', position: posting.title,
      quantity: '1', salary: '0', installments: '1', discount: '0', validUntil: '2099-12-15', firstDueOn: '2099-12-01' }));
    await changeCommercialProposal(ctx, form({ id: proposalId }), 'issue');
    await changeCommercialProposal(ctx, form({ id: proposalId, version: '1', signedOn: taskDay(),
      contractNumber: 'CT-001', approvalReference: 'Aceite fictício' }), 'accept');
    const contract = await db.commercialContract.findUniqueOrThrow({ where: { proposalId } });
    await linkCommercialPosting(ctx, form({ id: contract.id, postingId: posting.id }));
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
    await finishGuarantee(ctx, id, form({ covered: 'on', note: 'Reposição fictícia autorizada' }), true);
    await expect(finishGuarantee(ctx, id, form({ covered: 'on', note: 'Repetição' }), true)).rejects.toThrow('indisponível');
    const record = await db.admissionRecord.findUniqueOrThrow({ where: { id }, include: { replacementPosting: true } });
    expect(record).toMatchObject({ guaranteeClosedAt: expect.any(Date), replacementPosting: { state: 'DRAFT', clientCompanyId: client.id } });
    expect(await db.commercialReceivable.count({ where: { contractId: contract.id } })).toBe(1);
    await schedulePerformance(ctx, id, form({ templateId: template.id }));
    await schedulePerformance(ctx, id, form({ templateId: template.id }));
    const reviews = await db.performanceReview.findMany({ where: { admissionId: id }, orderBy: { cycleDays: 'asc' } });
    expect(reviews.map(review => review.cycleDays)).toEqual([30, 45, 60, 90]);
    await recordPerformance(ctx, id, form({ reviewId: reviews[0].id, confirmed: 'on', 'answer-0': 'Devolutiva fictícia do gestor' }), 'manager');
    await recordPerformance(ctx, id, form({ reviewId: reviews[0].id, confirmed: 'on', 'answer-0': 'Autoavaliação fictícia' }), 'self');
    expect(await db.performanceReview.findUniqueOrThrow({ where: { id: reviews[0].id } })).toMatchObject({
      managerAt: expect.any(Date), selfAt: expect.any(Date), selfAnswers: ['Autoavaliação fictícia'],
    });
    await db.opportunity.update({ where: { id: opportunity.id }, data: { status: 'ARCHIVED' } });
    await eraseCandidateData(ctx, contact.id);
    expect(await db.admissionRecord.findUnique({ where: { id } })).toBeNull();
    expect(await db.performanceReview.count({ where: { admissionId: id } })).toBe(0);
  });
});
