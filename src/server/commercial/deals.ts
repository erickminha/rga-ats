import { CommercialFeeKind, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, type SessionContext } from '@/lib/session';
import { createTask } from '@/server/tasks';
import {
  CommercialError, audit, calculatePrice, date, decimal, integer, nextNumber, requireCommercial,
  requireValue, text, today, transaction, type PlanTerms,
} from './common';

export async function saveDeal(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'dealId', 'oportunidade', 50, true);
  const companyId = text(form, 'companyId', 'empresa');
  const contactId = text(form, 'contactId', 'contato', 50, true) || null;
  const ownerId = text(form, 'ownerId', 'responsável');
  const title = text(form, 'title', 'título');
  const expectedCloseAt = form.get('expectedCloseAt') ? date(form, 'expectedCloseAt', 'previsão de fechamento') : null;
  return transaction(async tx => {
    const old = id ? requireValue(await tx.commercialDeal.findFirst({ where: { id, orgId: ctx.orgId } })) : null;
    requireValue(await tx.clientCompany.findFirst({ where: { id: companyId, orgId: ctx.orgId, OR: [
      { active: true }, ...(old ? [{ id: old.companyId }] : []),
    ] } }), 'Selecione uma empresa ativa.');
    if (old && old.companyId !== companyId) throw new CommercialError('A empresa da oportunidade é definida no cadastro.');
    if (contactId) requireValue(await tx.clientCompanyContact.findFirst({ where: { id: contactId, clientCompanyId: companyId } }),
      'Selecione um contato da empresa.');
    const owner = requireValue(await tx.user.findFirst({ where: {
      id: ownerId, orgId: ctx.orgId, deactivatedAt: null, OR: [{ accessRole: { in: ['ADMIN', 'SUPER_ADMIN'] } },
        { accessRole: 'TEAM_MEMBER', commercialGrant: { orgId: ctx.orgId, commercial: true } }],
    } }), 'Selecione um responsável com permissão comercial.');
    const requestedStage = form.get('stage');
    const stage = old && !['PROSPECTING', 'NEGOTIATION'].includes(old.stage)
      ? old.stage
      : requestedStage === 'NEGOTIATION' ? 'NEGOTIATION' : 'PROSPECTING';
    const data = { companyId, contactId, ownerId: owner.id, title, expectedCloseAt, stage } as const;
    const deal = old
      ? await tx.commercialDeal.update({ where: { id }, data })
      : await tx.commercialDeal.create({ data: { ...data, orgId: ctx.orgId } });
    await audit(tx, ctx, old ? 'commercial_deal.updated' : 'commercial_deal.created', deal.id, { stage, ownerId });
    return deal;
  });
}

export async function noteDeal(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'dealId', 'oportunidade');
  const note = text(form, 'note', 'registro de negociação', 3000);
  return transaction(async tx => {
    requireValue(await tx.commercialDeal.findFirst({ where: { id, orgId: ctx.orgId } }));
    await audit(tx, ctx, 'commercial_deal.note', id, { note });
  });
}

export async function addDealTask(ctx: SessionContext, form: FormData) {
  return createTask(ctx, {
    title: text(form, 'title', 'título', 300),
    commercialDealId: text(form, 'dealId', 'oportunidade'),
    assigneeId: text(form, 'assigneeId', 'responsável', 50, true) || undefined,
    dueAt: form.get('dueAt') ? date(form, 'dueAt', 'prazo') : undefined,
  });
}

function feeKind(form: FormData) {
  const value = text(form, 'feeKind', 'tipo de honorário');
  if (value !== CommercialFeeKind.PERCENT && value !== CommercialFeeKind.FIXED) throw new CommercialError('Tipo de honorário inválido.');
  return value;
}

function pricingFields(form: FormData) {
  const kind = feeKind(form);
  return {
    feeKind: kind,
    fee: decimal(form, 'fee', 'honorários', kind === 'PERCENT' ? '100' : undefined),
    minimum: decimal(form, 'minimum', 'valor mínimo'),
    discount: decimal(form, 'discount', 'desconto'),
    cancelRate: decimal(form, 'cancelRate', 'cancelamento', '100'),
    interviewCancelRate: decimal(form, 'interviewCancelRate', 'cancelamento após entrevistas', '100'),
    warrantyDays: integer(form, 'warrantyDays', 'dias de garantia', 0, 730),
  };
}

export async function saveRule(ctx: SessionContext, form: FormData) {
  if (!isAdmin(ctx) || !ctx.userId) throw new CommercialError('Esta operação requer administração.');
  const id = text(form, 'id', 'regra', 50, true);
  const data = {
    name: text(form, 'name', 'nome'), ...pricingFields(form),
    terms: text(form, 'terms', 'condições especiais', 3000, true), active: form.get('active') === 'on',
  };
  return transaction(async tx => {
    const previous = id ? requireValue(await tx.commercialPricingRule.findFirst({ where: { id, orgId: ctx.orgId } })) : null;
    if (data.feeKind === 'FIXED' && previous?.feeKind !== 'FIXED') {
      throw new CommercialError('Cadastre as regras de recrutamento como percentual sobre o salário.');
    }
    const rule = id
      ? await tx.commercialPricingRule.update({ where: { id }, data })
      : await tx.commercialPricingRule.create({ data: { ...data, orgId: ctx.orgId } });
    await audit(tx, ctx, 'commercial_rule.saved', rule.id, { name: data.name });
    return rule;
  });
}

export async function savePlan(ctx: SessionContext, form: FormData) {
  if (!isAdmin(ctx) || !ctx.userId) throw new CommercialError('Esta operação requer administração.');
  const id = text(form, 'id', 'plano', 50, true);
  const data = {
    name: text(form, 'name', 'nome'),
    monthlyFee: decimal(form, 'monthlyFee', 'mensalidade'),
    vacancyLimit: integer(form, 'vacancyLimit', 'vagas mensais', 1, 500),
    excessFee: decimal(form, 'excessFee', 'valor por excedente'),
    carryover: form.get('carryover') === 'on', autoRenew: form.get('autoRenew') === 'on',
    active: form.get('active') === 'on', terms: text(form, 'terms', 'condições', 3000),
    startsAt: date(form, 'startsAt', 'início da oferta'),
    endsAt: form.get('endsAt') ? date(form, 'endsAt', 'fim da oferta') : null,
  };
  if (data.endsAt && data.endsAt < data.startsAt) throw new CommercialError('Confira a vigência do plano.');
  return transaction(async tx => {
    if (id) requireValue(await tx.commercialPlan.findFirst({ where: { id, orgId: ctx.orgId } }));
    const plan = id
      ? await tx.commercialPlan.update({ where: { id }, data })
      : await tx.commercialPlan.create({ data: { ...data, orgId: ctx.orgId } });
    await audit(tx, ctx, 'commercial_plan.saved', plan.id, { name: data.name });
    return plan;
  });
}

export async function saveGrant(ctx: SessionContext, form: FormData) {
  if (!isAdmin(ctx) || !ctx.userId) throw new CommercialError('Esta operação requer administração.');
  const userId = text(form, 'userId', 'usuário');
  const flags = { commercial: form.get('commercial') === 'on', finance: form.get('finance') === 'on' };
  return transaction(async tx => {
    requireValue(await tx.user.findFirst({ where: {
      id: userId, orgId: ctx.orgId, accessRole: 'TEAM_MEMBER', deactivatedAt: null,
    } }));
    await tx.commercialGrant.upsert({
      where: { userId }, create: { userId, orgId: ctx.orgId, ...flags }, update: flags,
    });
    await audit(tx, ctx, 'commercial_grant.saved', userId, flags);
  });
}

export async function saveProposal(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const dealId = text(form, 'dealId', 'oportunidade');
  const id = text(form, 'proposalId', 'proposta', 50, true);
  const ruleId = text(form, 'ruleId', 'regra', 50, true);
  const planId = text(form, 'planId', 'plano', 50, true);
  const resetPlan = form.get('resetPlan') === 'on';
  const roleTitle = text(form, 'roleTitle', 'cargo');
  const vacancyCount = integer(form, 'vacancyCount', 'quantidade de vagas', 1, 500);
  const salary = decimal(form, 'salary', 'salário de referência');
  const presentationDays = integer(form, 'presentationDays', 'prazo de apresentação', 0, 730);
  const finalistCount = integer(form, 'finalistCount', 'quantidade de finalistas', 0, 500);
  const validUntil = date(form, 'validUntil', 'validade');
  const paymentTerms = text(form, 'paymentTerms', 'condições de pagamento', 3000);
  const notes = text(form, 'notes', 'observações', 3000, true);
  const clientContact = text(form, 'clientContact', 'responsável no cliente');
  if (validUntil < today()) throw new CommercialError('A validade da proposta deve ser hoje ou uma data futura.');
  return transaction(async tx => {
    const deal = requireValue(await tx.commercialDeal.findFirst({ where: { id: dealId, orgId: ctx.orgId },
      include: { company: true, contact: true } }));
    if (!id && deal.stage === 'ACCEPTED') throw new CommercialError('Abra outra oportunidade para uma nova negociação.');
    const previous = id ? requireValue(await tx.commercialProposal.findFirst({ where: { id, dealId } })) : null;
    if (previous && previous.status !== 'DRAFT') throw new CommercialError('A edição está disponível para rascunhos. Crie uma revisão para mudar as condições.');
    if (previous && await tx.commercialContactAttempt.findFirst({ where: {
      orgId: ctx.orgId, proposalId: previous.id, status: { in: ['PENDING', 'SUBMITTED'] },
    } })) throw new CommercialError('O envio desta versão já foi iniciado. Crie uma revisão.');
    const rule = ruleId ? requireValue(await tx.commercialPricingRule.findFirst({ where: { id: ruleId, orgId: ctx.orgId, active: true } }),
      'A regra comercial selecionada está indisponível.') : null;
    if (rule && form.has('selectedPercentage') &&
        !rule.fee.eq(decimal(form, 'selectedPercentage', 'percentual selecionado', '100'))) {
      throw new CommercialError('O percentual da regra mudou. Recarregue a proposta e selecione a taxa novamente.');
    }
    const price = rule ? {
      feeKind: rule.feeKind, fee: rule.fee, minimum: rule.minimum, discount: rule.discount, warrantyDays: rule.warrantyDays,
      cancelRate: rule.cancelRate, interviewCancelRate: rule.interviewCancelRate,
    } : pricingFields(form);
    let snapshot = resetPlan ? null : previous?.planTerms;
    if (planId) {
      const plan = requireValue(await tx.commercialPlan.findFirst({ where: { id: planId, orgId: ctx.orgId, active: true,
        startsAt: { lte: today() }, OR: [{ endsAt: null }, { endsAt: { gte: today() } }] } }), 'Plano fora de vigência.');
      snapshot = {
        name: plan.name, monthlyFee: plan.monthlyFee.toFixed(2), vacancyLimit: plan.vacancyLimit, excessFee: plan.excessFee.toFixed(2),
        carryover: plan.carryover, autoRenew: plan.autoRenew, terms: plan.terms,
      } satisfies PlanTerms;
    }
    requireSalaryPercentage({ feeKind: price.feeKind, planTerms: snapshot });
    const total = snapshot ? new Prisma.Decimal((snapshot as PlanTerms).monthlyFee).minus(price.discount)
      : calculatePrice({ ...price, salary, vacancyCount });
    if (total.lt(0)) throw new CommercialError('O desconto ultrapassa a mensalidade.');
    if (total.gt('99999999999999.99')) throw new CommercialError('Valor total acima do limite.');
    const data = {
      companyName: deal.company.legalName || deal.company.name,
      cnpj: deal.company.cnpj,
      clientEmail: (deal.contact?.clientCompanyId === deal.companyId ? deal.contact.email : null) || deal.company.email,
      clientContact, roleTitle, vacancyCount, salary, ...price, total, presentationDays, finalistCount, validUntil, paymentTerms,
      notes: [notes, rule?.terms].filter(Boolean).join('\n'),
      planTerms: (snapshot ?? Prisma.DbNull) as Prisma.InputJsonValue | typeof Prisma.DbNull,
    };
    const proposal = previous
      ? await tx.commercialProposal.update({ where: { id }, data })
      : await tx.commercialProposal.create({ data: { ...data, dealId, number: await nextNumber(tx, ctx.orgId, 'proposal') } });
    await audit(tx, ctx, previous ? 'commercial_proposal.updated' : 'commercial_proposal.created', proposal.id,
      {
        dealId, version: proposal.version, total: total.toFixed(2),
        ...(!snapshot ? { salaryPercentage: price.fee.toFixed(2) } : {}),
      });
    return proposal;
  });
}

export async function copyProposal(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'proposalId', 'proposta');
  const revision = form.get('mode') === 'revision';
  return transaction(async tx => {
    const old = requireValue(await tx.commercialProposal.findFirst({ where: { id, deal: { orgId: ctx.orgId } }, include: { deal: true } }));
    const latest = await tx.commercialProposal.findFirst({ where: { dealId: old.dealId, number: old.number }, orderBy: { version: 'desc' } });
    if (revision && old.deal.stage === 'ACCEPTED') throw new CommercialError('Duplique para abrir nova negociação e preservar o aceite.');
    if (revision && await tx.commercialContactAttempt.findFirst({ where: {
      orgId: ctx.orgId, proposalId: id, status: 'PENDING',
    } })) throw new CommercialError('Aguarde a confirmação do envio antes de revisar.');
    if (revision && latest?.id !== id) throw new CommercialError('A revisão deve partir da versão mais recente.');
    const {
      id: _id, status: _status, acceptedAt: _acceptedAt, acceptedBy: _acceptedBy, acceptanceEvidence: _acceptanceEvidence,
      createdAt: _createdAt, updatedAt: _updatedAt, deal: originalDeal, planTerms, ...copy
    } = old;
    const deal = originalDeal.stage === 'ACCEPTED' ? await tx.commercialDeal.create({ data: {
      orgId: ctx.orgId, companyId: originalDeal.companyId, contactId: originalDeal.contactId,
      ownerId: ctx.userId!, title: ('Nova negociação · ' + originalDeal.title).slice(0, 250),
    } }) : originalDeal;
    if (deal.id !== originalDeal.id) await audit(tx, ctx, 'commercial_deal.created', deal.id, { previousDealId: originalDeal.id });
    const proposal = await tx.commercialProposal.create({ data: { ...copy, dealId: deal.id, planTerms: planTerms ?? Prisma.DbNull,
      number: revision ? old.number : await nextNumber(tx, ctx.orgId, 'proposal'), version: revision ? old.version + 1 : 1,
    } });
    await audit(tx, ctx, revision ? 'commercial_proposal.revised' : 'commercial_proposal.duplicated', proposal.id,
      { dealId: deal.id, previousId: old.id, version: proposal.version });
    return proposal;
  });
}

export async function changeProposal(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'proposalId', 'proposta');
  const status = text(form, 'status', 'situação');
  if (status === 'SENT') throw new CommercialError('Registre o envio com o canal e a evidência.');
  return transaction(async tx => {
    const proposal = requireValue(await tx.commercialProposal.findFirst({ where: { id, deal: { orgId: ctx.orgId } } }));
    return transitionProposal(tx, ctx, proposal, status, form);
  });
}

export function requireSalaryPercentage({ feeKind, planTerms }: { feeKind: CommercialFeeKind; planTerms: unknown }) {
  if (!planTerms && feeKind !== 'PERCENT') {
    throw new CommercialError('Selecione um percentual sobre o salário para propostas avulsas.');
  }
}

export async function transitionProposal(tx: Prisma.TransactionClient, ctx: SessionContext,
  proposal: NonNullable<Awaited<ReturnType<typeof db.commercialProposal.findFirst>>>, status: string, form?: FormData) {
  if (proposal.status === status) return proposal;
  if (
    (status !== 'SENT' && status !== 'REVIEW' && status !== 'ACCEPTED' && status !== 'REFUSED')
    || (status === 'SENT' && proposal.status !== 'DRAFT')
    || (status === 'REVIEW' && proposal.status !== 'SENT')
    || ((status === 'ACCEPTED' || status === 'REFUSED') && !['SENT', 'REVIEW'].includes(proposal.status))
  ) throw new CommercialError('Esta transição não está disponível para a situação atual.');
  if (status === 'SENT') requireSalaryPercentage(proposal);
  if (status === 'ACCEPTED' || status === 'SENT') {
    const latest = await tx.commercialProposal.findFirst({
      where: { dealId: proposal.dealId, number: proposal.number }, orderBy: { version: 'desc' }, select: { id: true },
    });
    if (latest?.id !== proposal.id) throw new CommercialError('Use a versão mais recente da proposta.');
    if (proposal.validUntil < today()) throw new CommercialError('A proposta está vencida.');
  }
  const accepted = await tx.commercialProposal.findFirst({ where: { dealId: proposal.dealId, status: 'ACCEPTED' }, select: { id: true } });
  if (accepted) throw new CommercialError('Esta oportunidade já tem uma proposta aceita.');
  const evidence = status === 'ACCEPTED' ? {
    acceptedAt: new Date(),
    acceptedBy: text(requireValue(form), 'acceptedBy', 'nome de quem aceitou'),
    acceptanceEvidence: text(requireValue(form), 'acceptanceEvidence', 'evidência do aceite', 3000),
  } : {};
  if (status === 'ACCEPTED' && proposal.planTerms && form?.get('confirmPlan') !== 'on') {
    throw new CommercialError('Registre o aceite explícito das condições do plano.');
  }
  const updated = await tx.commercialProposal.update({ where: { id: proposal.id }, data: { status, ...evidence } });
  await tx.commercialDeal.update({ where: { id: proposal.dealId }, data: { stage: status } });
  await audit(tx, ctx, 'commercial_proposal.status', proposal.id, { dealId: proposal.dealId, status });
  return updated;
}
