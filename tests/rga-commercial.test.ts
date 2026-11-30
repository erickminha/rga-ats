import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { PDFDocument } from 'pdf-lib';
import { db } from '@/lib/db';
import { parseCompany } from '@/lib/client-company';
import { saveClientCompany, setPostingClient } from '@/server/client-companies';
import { addDays, addMonths, calculatePrice, dateKey, today } from '@/server/commercial/common';
import {
  cancelContract, closeReplacement, convertContract, linkContractJob, processRecurringContracts, reconcileContract, recordWarranty, renewContract, requestReplacement,
} from '@/server/commercial/contracts';
import { addDealTask, changeProposal, copyProposal, saveDeal, saveGrant, savePlan, saveProposal, saveRule } from '@/server/commercial/deals';
import { proposalPdf, recordInvoice, saveContractDocument } from '@/server/commercial/documents';
import { financialSummary, recordExpense, recordMovement, saveTaxRate } from '@/server/commercial/finance';
import { contactReceivable, registerExternalSend, sendProposal } from '@/server/commercial/messages';
import { openStoredFile } from '@/server/storage';
import { setTaskCompleted, taskScope } from '@/server/tasks';
import { createOrg } from './fixtures';
import { hasDb } from './setup';

function form(fields: Record<string, string | File>) {
  const result = new FormData();
  for (const [key, value] of Object.entries(fields)) result.set(key, value);
  return result;
}

const pricing = { feeKind: 'PERCENT', fee: '40', minimum: '0', discount: '0', warrantyDays: '30', cancelRate: '40', interviewCancelRate: '50' };

describe('Precificação exata', () => {
  it('arredonda o total uma vez e aplica piso e desconto', () => {
    const base = { salary: new Prisma.Decimal('100.01'), fee: new Prisma.Decimal('50'), feeKind: 'PERCENT' as const, vacancyCount: 3,
      minimum: new Prisma.Decimal('155.55'), discount: new Prisma.Decimal('5.54') };
    expect(calculatePrice(base).toFixed(2)).toBe('150.01');
    expect(calculatePrice({ ...base, minimum: new Prisma.Decimal(0), discount: new Prisma.Decimal(0) }).toFixed(2)).toBe('150.02');
  });
});

describe.skipIf(!hasDb)('Operação RGA 5D com PostgreSQL', () => {
  beforeEach(() => {
    vi.stubEnv('S3_ENDPOINT', '');
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '');
    vi.stubEnv('FILE_SCAN_HOST', '');
    vi.stubEnv('RESEND_API_KEY', '');
  });

  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  async function scenario() {
    const { org, stages, admin } = await createOrg();
    await db.organization.update({ where: { id: org.id }, data: { kind: 'AGENCY' } });
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    const company = await saveClientCompany(ctx, null, parseCompany(form({
      name: 'Empresa fictícia 5D', email: 'cliente@example.invalid', whatsapp: '11999999999',
    })));
    const day = today();
    const deal = await saveDeal(ctx, form({ companyId: company.id, ownerId: admin.id, title: 'Seleção fictícia', stage: 'NEGOTIATION' }));
    const proposalForm = (extra: Record<string, string> = {}) => form({
      dealId: deal.id, roleTitle: 'Analista fictício', clientContact: 'Responsável fictício',
      vacancyCount: '1', salary: '2000.03', ...pricing, validUntil: dateKey(addDays(day, 20)), presentationDays: '10',
      finalistCount: '3', paymentTerms: 'Parcelamento mensal conforme contrato', ...extra,
    });
    const contractForm = (proposalId: string, extra: Record<string, string> = {}) => form({
      proposalId, subject: 'Recrutamento fictício', startsAt: dateKey(day), endsAt: dateKey(addDays(day, 90)),
      firstDueAt: dateKey(day), installments: '2', acceptedAt: dateKey(day), acceptedBy: 'Responsável fictício',
      acceptanceEvidence: 'Instrumento fictício nº 01', cancellationTerms: 'Percentuais sobre o valor contratado',
      responsibilities: 'Condições fictícias', warrantyReplacementFee: '0', expiredReplacementFee: '100', ...extra,
    });
    async function accept(id: string, confirmPlan = false) {
      await registerExternalSend(ctx, form({ proposalId: id, note: 'Envio fictício por canal externo' }));
      await changeProposal(ctx, form({ proposalId: id, status: 'REVIEW' }));
      return changeProposal(ctx, form({
        proposalId: id, status: 'ACCEPTED', acceptedBy: 'Responsável fictício', acceptanceEvidence: 'E-mail fictício de aceite',
        ...(confirmPlan ? { confirmPlan: 'on' } : {}),
      }));
    }
    return { ctx, company, day, deal, proposalForm, contractForm, accept, stages };
  }

  it('negocia um percentual por proposta avulsa e conserva o cálculo ao contratar', async () => {
    const { ctx, proposalForm, contractForm, accept } = await scenario();
    const rule = await saveRule(ctx, form({ ...pricing, fee: '45,50', name: 'Seleção técnica fictícia', active: 'on' }));

    await expect(saveProposal(ctx, proposalForm({ ruleId: rule.id, selectedPercentage: '40,00' })))
      .rejects.toThrow('percentual da regra mudou');
    const preset = await saveProposal(ctx, proposalForm({ ruleId: rule.id, selectedPercentage: '45,50', fee: '' }));
    expect(preset.fee.toFixed(2)).toBe('45.50');
    expect(preset.total.toFixed(2)).toBe('910.01');

    const negotiated = await saveProposal(ctx, proposalForm({
      proposalId: preset.id, fee: '47,25', vacancyCount: '2', discount: '10,00',
    }));
    expect(negotiated.fee.toFixed(2)).toBe('47.25');
    expect(negotiated.total.toFixed(2)).toBe('1880.03');
    await expect(saveProposal(ctx, proposalForm({ feeKind: 'FIXED', fee: '800' }))).rejects.toThrow('propostas avulsas');

    const legacy = await saveProposal(ctx, proposalForm());
    await db.commercialProposal.update({ where: { id: legacy.id }, data: { feeKind: 'FIXED' } });
    await expect(registerExternalSend(ctx, form({ proposalId: legacy.id, note: 'Envio fictício' })))
      .rejects.toThrow('percentual sobre o salário');

    await accept(negotiated.id);
    await expect(convertContract(ctx, contractForm(negotiated.id, {
      contractTotal: '200', adjustment: 'Valor negociado fora do cálculo',
    }))).rejects.toThrow('valor calculado na proposta aceita');
    const contract = await convertContract(ctx, contractForm(negotiated.id));
    expect(contract.total.eq(negotiated.total)).toBe(true);
  });

  it('converte uma versão aceita, mantém PDF privado, quita parcelas e registra nota, início e reposição', async () => {
    const { ctx, company, day, deal, proposalForm, contractForm, accept, stages } = await scenario();
    const other = await createOrg();
    const foreign = { orgId: other.org.id, userId: other.admin.id, accessRole: 'ADMIN' };
    const rule = await saveRule(ctx, form({ name: 'Operacional fictícia', ...pricing, active: 'on' }));
    const draft = await saveProposal(ctx, proposalForm({ ruleId: rule.id }));
    const version = await copyProposal(ctx, form({ proposalId: draft.id, mode: 'revision' }));
    expect(version).toMatchObject({ number: draft.number, version: 2, status: 'DRAFT' });
    await expect(registerExternalSend(ctx, form({ proposalId: draft.id, note: 'Versão anterior' }))).rejects.toThrow('mais recente');
    await expect(sendProposal(ctx, form({ proposalId: version.id, requestId: randomUUID(), message: 'Teste' }))).rejects.toThrow('indisponível');
    const pdf = await proposalPdf(version, 'Consultoria fictícia');
    expect(pdf.filename).toBe('PROP-000001-v2.pdf');
    expect((await PDFDocument.load(pdf.data)).getPageCount()).toBeGreaterThan(0);
    await accept(version.id);
    await saveRule(ctx, form({ id: rule.id, name: rule.name, ...pricing, fee: '60', active: 'on' }));
    await expect(saveProposal(ctx, proposalForm({ proposalId: version.id, salary: '1' }))).rejects.toThrow('rascunhos');
    expect((await db.commercialProposal.findUniqueOrThrow({ where: { id: version.id } })).total.toFixed(2)).toBe('800.01');
    await expect(convertContract(foreign, contractForm(version.id))).rejects.toThrow('proposta aceita');

    const contract = await convertContract(ctx, contractForm(version.id));
    expect((await convertContract(ctx, contractForm(version.id))).id).toBe(contract.id);
    const fileId = await saveContractDocument(ctx, form({ contractId: contract.id }));
    expect(await saveContractDocument(ctx, form({ contractId: contract.id }))).toBe(fileId);
    const saved = await db.storedFile.findUniqueOrThrow({ where: { id: fileId } });
    const stored = await new Response(await openStoredFile(saved.key)).arrayBuffer();
    expect((await PDFDocument.load(stored)).getPageCount()).toBeGreaterThan(0);

    const posting = await db.posting.create({ data: { orgId: ctx.orgId, title: 'Vaga fictícia', slug: 'vaga-ficticia', clientCompanyId: company.id } });
    const replacementPosting = await db.posting.create({ data: { orgId: ctx.orgId, title: 'Vaga substituta fictícia', slug: 'reposicao', clientCompanyId: company.id } });
    await linkContractJob(ctx, form({ contractId: contract.id, postingId: posting.id, units: '1' }));
    await expect(setPostingClient(ctx, posting.id, null)).rejects.toThrow('contrato comercial');
    expect(await reconcileContract(ctx, form({ contractId: contract.id }))).toBe(0);
    const items = await db.commercialReceivable.findMany({ where: { contractId: contract.id }, orderBy: { dueAt: 'asc' } });
    expect(items.map(item => item.amount.toFixed(2))).toEqual(['400.01', '400.00']);
    expect(items.every(item => item.postingId === posting.id)).toBe(true);

    const member = await db.user.create({ data: { orgId: ctx.orgId, name: 'Financeiro fictício', email: 'financeiro@example.invalid' } });
    const finance = { ...ctx, userId: member.id, accessRole: 'TEAM_MEMBER' };
    const task = await addDealTask(ctx, form({ dealId: deal.id, title: 'Retorno fictício', assigneeId: ctx.userId }));
    expect(await db.task.count({ where: { id: task.id, ...await taskScope(finance) } })).toBe(0);
    await expect(setTaskCompleted(finance, task.id, true)).rejects.toThrow('indisponível');
    await setTaskCompleted(ctx, task.id, true);
    expect(await db.event.count({ where: { orgId: ctx.orgId, subjectId: deal.id, verb: 'task.completed' } })).toBe(1);

    const first = items[0];
    const payment = (receivableId: string, amount: string, requestId = randomUUID()) =>
      form({ receivableId, amount, requestId, kind: 'PAYMENT', occurredAt: dateKey(day) });
    await expect(recordMovement(finance, payment(first.id, '100'))).rejects.toThrow('não tem acesso');
    await saveGrant(ctx, form({ userId: member.id, finance: 'on' }));
    await expect(saveDeal(finance, form({}))).rejects.toThrow('não tem acesso');
    await expect(recordMovement(foreign, payment(first.id, '100'))).rejects.toThrow('indisponível');
    const partial = payment(first.id, '100');
    const recorded = await recordMovement(finance, partial);
    expect((await recordMovement(finance, partial)).id).toBe(recorded.id);
    expect((await db.commercialReceivable.findUniqueOrThrow({ where: { id: first.id } })).balance.toFixed(2)).toBe('300.01');
    await expect(recordMovement(finance, payment(first.id, '300.02'))).rejects.toThrow('excede');
    const whatsapp = await contactReceivable(finance, form({
      receivableId: first.id, requestId: randomUUID(), channel: 'WHATSAPP', message: 'Cobrança de teste',
    }));
    expect(whatsapp.url).toBe('https://wa.me/5511999999999?text=Cobran%C3%A7a%20de%20teste');
    expect(await db.commercialContactAttempt.count({ where: { receivableId: first.id, status: 'OPENED' } })).toBe(1);
    await recordMovement(finance, payment(first.id, '300.01'));
    await recordMovement(finance, payment(items[1].id, '400.00'));

    const upload = new File([new Uint8Array(pdf.data)], 'NF-5D-ficticia.pdf', { type: 'application/pdf' });
    const invoice = await recordInvoice(finance, form({ contractId: contract.id, number: 'FICT-01', issuedAt: dateKey(day),
      amount: '800.01', document: upload }));
    expect(invoice.status).toBe('ISSUED');

    const contact = await db.contact.create({ data: { orgId: ctx.orgId, name: 'Contratação fictícia' } });
    const hire = await db.opportunity.create({ data: { orgId: ctx.orgId, contactId: contact.id, postingId: posting.id,
      stageId: stages.at(-1)!.id, status: 'HIRED', hiredAt: day } });
    const warranty = await recordWarranty(ctx, form({ contractId: contract.id, opportunityId: hire.id, startsAt: dateKey(day) }));
    expect(warranty.originalPostingId).toBe(posting.id);
    expect(dateKey(warranty.endsAt)).toBe(dateKey(addDays(day, 30)));
    const replacement = await requestReplacement(ctx, form({ warrantyId: warranty.id, requestedAt: dateKey(day),
      reason: 'Solicitação fictícia', chargeReason: 'Condição de isenção no contrato' }));
    expect(replacement.charge.toFixed(2)).toBe('0.00');
    await closeReplacement(ctx, form({ replacementId: replacement.id, postingId: replacementPosting.id }));
    expect(await db.commercialReplacement.findUnique({ where: { id: replacement.id } })).toMatchObject({ postingId: replacementPosting.id });

    await saveTaxRate(ctx, form({ startsAt: dateKey(day), rate: '10' }));
    await recordExpense(finance, form({ companyId: company.id, amount: '20.01', description: 'Despesa fictícia', occurredAt: dateKey(day) }));
    const summary = await financialSummary(finance, { period: dateKey(day).slice(0, 4), company: company.id });
    expect(summary.cash.toFixed(2)).toBe('800.01');
    expect(summary.invoiced.toFixed(2)).toBe('800.01');
    expect(summary.outstanding.toFixed(2)).toBe('0.00');
    expect(summary.netCash?.toFixed(2)).toBe('700.00');
    expect(summary.jobs[0].name).toBe(posting.title);
  });

  it('mantém condições de plano já aceitas, controla excedentes e encerra cobranças futuras', async () => {
    const { ctx, company, day, proposalForm, contractForm, accept } = await scenario();
    const plan = await savePlan(ctx, form({ name: 'Plano de teste', monthlyFee: '690', vacancyLimit: '1', excessFee: '75.51',
      startsAt: dateKey(day), terms: 'Renovação somente com novo aceite.', active: 'on' }));
    const proposal = await saveProposal(ctx, proposalForm({ planId: plan.id }));
    await accept(proposal.id, true);
    const contract = await convertContract(ctx, contractForm(proposal.id, { installments: '1', confirmPlan: 'on' }));
    await savePlan(ctx, form({ id: plan.id, name: plan.name, monthlyFee: '900', vacancyLimit: '2', excessFee: '100',
      startsAt: dateKey(day), terms: 'Nova oferta.', active: 'on' }));
    const posts = await Promise.all(['primeira', 'segunda'].map(slug =>
      db.posting.create({ data: { orgId: ctx.orgId, clientCompanyId: company.id, title: slug, slug } })));
    await linkContractJob(ctx, form({ contractId: contract.id, postingId: posts[0].id, units: '1' }));
    await expect(linkContractJob(ctx, form({ contractId: contract.id, postingId: posts[1].id, units: '1' }))).rejects.toThrow('excedentes');
    await linkContractJob(ctx, form({ contractId: contract.id, postingId: posts[1].id, units: '1', confirmExcess: 'on', excessDueAt: dateKey(addDays(day, 3)) }));
    expect(await db.commercialPlanPeriod.findFirst({ where: { contractId: contract.id } })).toMatchObject({ allowance: 1, used: 2, excess: 1 });
    const list = await db.commercialReceivable.findMany({ where: { contractId: contract.id }, orderBy: { dueAt: 'asc' } });
    expect(list.map(item => item.amount.toFixed(2))).toEqual(['690.00', '75.51']);
    await expect(renewContract(ctx, form({ contractId: contract.id, mode: 'automatic' }))).rejects.toThrow('cláusula');
    await renewContract(ctx, form({ contractId: contract.id, endsAt: dateKey(addDays(day, 120)), note: 'Aceite explícito' }));
    await cancelContract(ctx, form({ contractId: contract.id, dueAt: dateKey(day), note: 'Cancelamento fictício', afterInterviews: 'on' }));
    expect((await db.commercialReceivable.findUniqueOrThrow({ where: { id: list[1].id } })).balance.toFixed(2)).toBe('0.00');
    const fee = await db.commercialReceivable.findUniqueOrThrow({ where: { contractId_source: { contractId: contract.id, source: 'termination-fee' } } });
    expect(fee.amount.toFixed(2)).toBe('345.00');
  });

  it('renova somente o plano com autorização expressa e gera o novo ciclo uma vez', async () => {
    const { ctx, day, proposalForm, contractForm, accept } = await scenario();
    const plan = await savePlan(ctx, form({ name: 'Plano renovável fictício', monthlyFee: '690', vacancyLimit: '1', excessFee: '0',
      startsAt: dateKey(day), terms: 'Renovação mensal automática aceita.', autoRenew: 'on', carryover: 'on', active: 'on' }));
    const proposal = await saveProposal(ctx, proposalForm({ planId: plan.id }));
    await accept(proposal.id, true);
    const start = dateKey(addMonths(day, -1));
    const contract = await convertContract(ctx, contractForm(proposal.id, {
      installments: '1', confirmPlan: 'on', startsAt: start, firstDueAt: start, endsAt: dateKey(addDays(day, -1)),
    }));
    await processRecurringContracts();
    const renewed = await db.commercialContract.findUniqueOrThrow({ where: { id: contract.id } });
    expect(renewed.endsAt >= day).toBe(true);
    expect(await db.commercialReceivable.count({ where: { contractId: contract.id } })).toBe(2);
    const current = await db.commercialPlanPeriod.findFirstOrThrow({ where: { contractId: contract.id, endsAt: { gte: day } } });
    expect(current.allowance).toBe(2);
    await processRecurringContracts();
    expect(await db.commercialReceivable.count({ where: { contractId: contract.id } })).toBe(2);
    expect(await db.event.count({
      where: { orgId: ctx.orgId, subjectId: contract.id, actorType: 'system', verb: 'commercial_contract.renewed' },
    })).toBe(1);
  });

  it('confirma Resend simulado, preserva a tentativa e gera cronograma contratual personalizado', async () => {
    const { ctx, day, proposalForm, contractForm } = await scenario();
    const proposal = await saveProposal(ctx, proposalForm());
    const fakeProvider = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ id: 'aceite-ficticio' }, { status: 200 }))
      .mockResolvedValueOnce(Response.json({ message: 'reject' }, { status: 400 }));
    vi.stubGlobal('fetch', fakeProvider);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('RESEND_API_KEY', 'ficticia');
    vi.stubEnv('EMAIL_FROM', 'RGA <rga@example.invalid>');
    const send = form({ proposalId: proposal.id, requestId: randomUUID(), message: 'Proposta de teste' });
    await sendProposal(ctx, send);
    await sendProposal(ctx, send);
    expect(fakeProvider).toHaveBeenCalledTimes(1);
    const firstAttempt = await db.commercialContactAttempt.findFirstOrThrow({ where: { proposalId: proposal.id } });
    expect(firstAttempt).toMatchObject({ status: 'SUBMITTED', providerId: 'aceite-ficticio' });
    expect(fakeProvider.mock.calls[0][1]?.headers).toMatchObject({ 'Idempotency-Key': 'rga-5d/' + firstAttempt.id });
    await changeProposal(ctx, form({ proposalId: proposal.id, status: 'ACCEPTED', acceptedBy: 'Cliente fictício',
      acceptanceEvidence: 'Aceite fictício do PDF' }));
    const secondDue = dateKey(addDays(day, 17));
    const contract = await convertContract(ctx, contractForm(proposal.id, { schedule: dateKey(day) + ' | 205,50\n' + secondDue + ' | 594,51' }));
    expect(await reconcileContract(ctx, form({ contractId: contract.id }))).toBe(0);
    const receivables = await db.commercialReceivable.findMany({ where: { contractId: contract.id }, orderBy: { dueAt: 'asc' } });
    expect(receivables.map(item => [dateKey(item.dueAt), item.amount.toFixed(2)])).toEqual([[dateKey(day), '205.50'], [secondDue, '594.51']]);
    await expect(contactReceivable(ctx, form({
      receivableId: receivables[0].id, requestId: randomUUID(), channel: 'EMAIL', message: 'Teste de retorno de falha',
    }))).rejects.toThrow('não confirmou');
    expect(await db.commercialContactAttempt.findFirstOrThrow({ where: { receivableId: receivables[0].id } })).toMatchObject({
      status: 'FAILED', providerId: null,
    });
  });
});
