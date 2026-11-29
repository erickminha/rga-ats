import { Prisma } from '@prisma/client';
import { lockIdentifiableContact } from '@/server/contact-lock';
import { db } from '@/lib/db';
import { type SessionContext } from '@/lib/session';
import {
  addDays, addMonths, audit, CommercialError, date, dateKey, decimal, integer, nextNumber, orgContract,
  planTerms, requireCommercial, requireValue, text, today, transaction,
} from './common';

export async function convertContract(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const proposalId = text(form, 'proposalId', 'proposta');
  const subject = text(form, 'subject', 'objeto', 3000);
  const startsAt = date(form, 'startsAt', 'início da vigência');
  const endsAt = date(form, 'endsAt', 'fim da vigência');
  const scheduleText = text(form, 'schedule', 'cronograma personalizado', 3000, true);
  const schedule = scheduleText ? customSchedule(scheduleText) : [];
  const firstDueAt = schedule[0]?.dueAt ?? date(form, 'firstDueAt', 'primeiro vencimento');
  const installments = schedule.length || integer(form, 'installments', 'parcelas', 1, 60);
  const totalOverride = form.get('contractTotal') ? decimal(form, 'contractTotal', 'valor ajustado', '99999999999999.99') : null;
  const acceptedAt = date(form, 'acceptedAt', 'aceite do contrato');
  const acceptedBy = text(form, 'acceptedBy', 'nome de quem aceitou');
  const acceptanceEvidence = text(form, 'acceptanceEvidence', 'evidência do aceite do contrato', 3000);
  const adjustment = text(form, 'adjustment', 'motivo do ajuste', 1000, true);
  const cancellationTerms = text(form, 'cancellationTerms', 'condições de cancelamento', 3000);
  const warrantyReplacementFee = decimal(form, 'warrantyReplacementFee', 'reposição em garantia');
  const expiredReplacementFee = decimal(form, 'expiredReplacementFee', 'reposição fora da garantia');
  const responsibilities = text(form, 'responsibilities', 'responsabilidades', 3000);
  if (endsAt < startsAt || endsAt >= addMonths(startsAt, 120)) throw new CommercialError('Confira as datas de vigência.');
  if (acceptedAt > today()) throw new CommercialError('A data do aceite do contrato deve ser hoje ou anterior.');
  return transaction(async tx => {
    const proposal = requireValue(await tx.commercialProposal.findFirst({
      where: { id: proposalId, status: 'ACCEPTED', deal: { orgId: ctx.orgId } }, include: { contract: true },
    }), 'Selecione uma proposta aceita.');
    if (proposal.contract) return proposal.contract;
    const terms = planTerms(proposal.planTerms);
    if (!terms && proposal.feeKind === 'PERCENT' && totalOverride && !totalOverride.eq(proposal.total)) {
      throw new CommercialError('O contrato avulso usa o valor calculado na proposta aceita.');
    }
    const total = totalOverride ?? proposal.total;
    if (totalOverride && !total.eq(proposal.total) && !adjustment) throw new CommercialError('Justifique o ajuste no valor contratado.');
    if (terms && schedule.length) throw new CommercialError('A cobrança de planos usa um vencimento por ciclo mensal.');
    if (terms && installments !== 1) throw new CommercialError('Planos usam uma cobrança por ciclo mensal.');
    if (terms && form.get('confirmPlan') !== 'on') throw new CommercialError('Confirme as condições do plano no aceite do contrato.');
    if (!terms && total.mul(100).lt(installments) && !total.isZero()) throw new CommercialError('Cada parcela precisa ter pelo menos um centavo.');
    if (schedule.length && !schedule.reduce((sum, item) => sum.plus(item.amount), new Prisma.Decimal(0)).eq(total)) {
      throw new CommercialError('O cronograma deve somar exatamente o valor contratado.');
    }
    const paymentTerms = schedule.length ? proposal.paymentTerms + '\nCronograma de pagamento aceito:\n' +
      schedule.map(item => dateKey(item.dueAt) + ' | R$ ' + item.amount.toFixed(2)).join('\n') : proposal.paymentTerms;
    const contract = await tx.commercialContract.create({
      data: {
        orgId: ctx.orgId, proposalId, subject, startsAt, endsAt, originalEndsAt: endsAt, firstDueAt,
        number: await nextNumber(tx, ctx.orgId, 'contract'),
        total, installments, paymentTerms, warrantyDays: proposal.warrantyDays, warrantyReplacementFee, expiredReplacementFee,
        cancelRate: proposal.cancelRate, interviewCancelRate: proposal.interviewCancelRate,
        cancellationTerms, responsibilities, acceptedAt, acceptedBy, acceptanceEvidence,
        planTerms: terms ? { ...terms, monthlyFee: total.toFixed(2) } : Prisma.DbNull,
      },
    });
    await audit(tx, ctx, 'commercial_contract.created', contract.id, { proposalId, total: total.toFixed(2), adjustment });
    if (schedule.length) {
      await tx.commercialReceivable.createMany({ data: schedule.map(({ dueAt, amount }, index) => ({
        contractId: contract.id, source: 'installment:' + (index + 1), label: 'Parcela ' + (index + 1), dueAt, amount, balance: amount,
      })) });
      await audit(tx, ctx, 'commercial_receivable.generated', contract.id, { count: schedule.length, custom: true });
    } else {
      await generateReceivables(tx, ctx, contract.id);
    }
    return contract;
  });
}

function customSchedule(value: string) {
  const lines = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length > 60) throw new CommercialError('O cronograma aceita até 60 parcelas.');
  return lines.map((line, index) => {
    const [due, amount, extra] = line.split('|').map(part => part.trim());
    if (!due || !amount || extra !== undefined) throw new CommercialError(`Confira a linha ${index + 1} do cronograma (AAAA-MM-DD | valor).`);
    const entry = new FormData();
    entry.set('due', due);
    entry.set('amount', amount);
    const parsed = decimal(entry, 'amount', 'valor da parcela ' + (index + 1), '99999999999999.99');
    if (parsed.isZero()) throw new CommercialError('As parcelas personalizadas devem ser maiores que zero.');
    return { dueAt: date(entry, 'due', 'vencimento da parcela ' + (index + 1)), amount: parsed };
  }).sort((a, b) => +a.dueAt - +b.dueAt);
}

export async function generateReceivables(tx: Prisma.TransactionClient, ctx: SessionContext, id: string) {
  const contract = requireValue(await tx.commercialContract.findFirst({
    where: { id, ...orgContract(ctx.orgId), cancelledAt: null },
    include: { jobs: { where: { isReplacement: false }, select: { postingId: true } } },
  }));
  const attributedPosting = contract.jobs.length === 1 ? contract.jobs[0].postingId : null;
  const terms = planTerms(contract.planTerms);
  if (!terms) {
    if (contract.total.isZero()) return 0;
    const cents = BigInt(contract.total.mul(100).toFixed(0));
    const count = BigInt(contract.installments);
    const data = Array.from({ length: contract.installments }, (_, index) => {
      const part = cents / count + (BigInt(index) < cents % count ? 1n : 0n);
      const amount = new Prisma.Decimal(part.toString()).div(100);
      return { contractId: id, postingId: attributedPosting, source: 'installment:' + (index + 1),
        label: 'Parcela ' + (index + 1), dueAt: addMonths(contract.firstDueAt, index), amount, balance: amount };
    });
    const { count: created } = await tx.commercialReceivable.createMany({ data, skipDuplicates: true });
    if (created) await audit(tx, ctx, 'commercial_receivable.generated', id, { count: created });
    return created;
  }
  const periods = await tx.commercialPlanPeriod.findMany({ where: { contractId: id }, orderBy: { startsAt: 'asc' } });
  const periodByStart = new Map(periods.map(period => [dateKey(period.startsAt), period]));
  const amount = new Prisma.Decimal(terms.monthlyFee);
  let carry = 0;
  let created = 0;
  for (let index = 0; index < 120; index++) {
    const startsAt = addMonths(contract.startsAt, index);
    if (startsAt > contract.endsAt || (index > 0 && startsAt > today())) break;
    const endOfCycle = addDays(addMonths(contract.startsAt, index + 1), -1);
    const endsAt = endOfCycle < contract.endsAt ? endOfCycle : contract.endsAt;
    const existing = periodByStart.get(dateKey(startsAt));
    const allowance = terms.vacancyLimit + carry;
    const period = existing
      ? +existing.endsAt !== +endsAt || existing.allowance !== allowance
        ? await tx.commercialPlanPeriod.update({ where: { id: existing.id }, data: { endsAt, allowance } })
        : existing
      : await tx.commercialPlanPeriod.create({ data: { contractId: id, startsAt, endsAt, allowance } });
    carry = terms.carryover ? Math.max(0, period.allowance - period.used) : 0;
    if (!amount.isZero()) {
      const result = await tx.commercialReceivable.createMany({ skipDuplicates: true, data: {
        contractId: id, source: 'monthly:' + dateKey(startsAt), label: 'Mensalidade ' + dateKey(startsAt),
        dueAt: addMonths(contract.firstDueAt, index), amount, balance: amount,
      } });
      created += result.count;
    }
  }
  if (created) await audit(tx, ctx, 'commercial_receivable.generated', id, { count: created });
  return created;
}

export async function reconcileContract(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const contractId = text(form, 'contractId', 'contrato');
  return transaction(async tx => generateReceivables(tx, ctx, contractId));
}

export async function renewContract(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'contractId', 'contrato');
  const automatic = form.get('mode') === 'automatic';
  const requestedEnd = automatic ? null : date(form, 'endsAt', 'fim da renovação');
  const evidence = automatic ? 'Cláusula de renovação automática aceita no contrato.' : text(form, 'note', 'aceite da renovação', 3000);
  return transaction(async tx => {
    const contract = requireValue(await tx.commercialContract.findFirst({ where: { id, ...orgContract(ctx.orgId), cancelledAt: null } }));
    const terms = requireValue(planTerms(contract.planTerms), 'Renovação disponível para planos recorrentes.');
    const endsAt = requestedEnd ?? addMonths(contract.endsAt, 1);
    if (automatic && (!terms.autoRenew || today() <= contract.endsAt)) {
      throw new CommercialError('Renovação automática disponível após o vencimento de um contrato com essa cláusula.');
    }
    if (endsAt <= contract.endsAt || endsAt >= addMonths(contract.startsAt, 120)) throw new CommercialError('Confira a nova data de fim da vigência.');
    await tx.commercialContract.update({ where: { id }, data: { endsAt } });
    await audit(tx, ctx, 'commercial_contract.renewed', id, { previousEnd: dateKey(contract.endsAt), endsAt: dateKey(endsAt), evidence });
    await generateReceivables(tx, ctx, id);
  });
}

export async function cancelContract(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const id = text(form, 'contractId', 'contrato');
  const cancellationReason = text(form, 'note', 'motivo de cancelamento', 3000);
  const afterInterviews = form.get('afterInterviews') === 'on';
  const cancelledAt = today();
  const dueAt = date(form, 'dueAt', 'vencimento da multa');
  if (dueAt < cancelledAt) throw new CommercialError('O vencimento da multa deve ser hoje ou uma data futura.');
  return transaction(async tx => {
    const contract = requireValue(await tx.commercialContract.findFirst({ where: { id, ...orgContract(ctx.orgId) } }));
    if (contract.cancelledAt) return;
    const rate = afterInterviews ? contract.interviewCancelRate : contract.cancelRate;
    const amount = contract.total.mul(rate).div(100).toDecimalPlaces(2);
    const open = await tx.commercialReceivable.findMany({
      where: { contractId: id, dueAt: { gt: cancelledAt }, balance: { gt: 0 } },
    });
    for (const item of open) {
      await tx.commercialMovement.create({ data: {
        receivableId: item.id, kind: 'CANCELLATION', amount: item.balance, occurredAt: cancelledAt,
        note: cancellationReason, actorId: ctx.userId!, requestId: 'contract-cancellation',
      } });
      await tx.commercialReceivable.update({ where: { id: item.id }, data: { balance: 0 } });
    }
    if (!amount.isZero()) await tx.commercialReceivable.create({ data: {
      contractId: id, source: 'termination-fee', label: 'Multa de cancelamento', dueAt, amount, balance: amount,
    } });
    await tx.commercialContract.update({ where: { id }, data: { cancelledAt, cancellationReason } });
    await audit(tx, ctx, 'commercial_contract.cancelled', id,
      { reason: cancellationReason, afterInterviews, fee: amount.toFixed(2), cancelledItems: open.map(item => item.id) });
  });
}

function lockContractPosting(tx: Prisma.TransactionClient, orgId: string, id: string) {
  return tx.$queryRaw`SELECT "id" FROM "Posting" WHERE "id" = ${id} AND "orgId" = ${orgId} FOR NO KEY UPDATE`;
}

export async function linkContractJob(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const contractId = text(form, 'contractId', 'contrato');
  const postingId = text(form, 'postingId', 'vaga');
  const units = integer(form, 'units', 'quantidade de vagas nesta requisição', 1, 500);
  return transaction(async tx => {
    const contract = requireValue(await tx.commercialContract.findFirst({
      where: { id: contractId, ...orgContract(ctx.orgId), cancelledAt: null }, include: { proposal: { include: { deal: true } } },
    }));
    await lockContractPosting(tx, ctx.orgId, postingId);
    requireValue(await tx.posting.findFirst({
      where: { id: postingId, orgId: ctx.orgId, clientCompanyId: contract.proposal.deal.companyId, state: { not: 'CLOSED' } },
    }), 'Selecione uma vaga disponível da empresa do contrato.');
    const linked = await tx.commercialContractJob.findUnique({ where: { postingId } });
    if (linked?.contractId === contractId) return linked;
    if (linked) throw new CommercialError('A vaga já pertence a outro contrato.');
    const existing = await tx.commercialContractJob.findMany({ where: { contractId, isReplacement: false }, select: { units: true } });
    const terms = planTerms(contract.planTerms);
    let periodId: string | undefined;
    if (terms) {
      const day = today();
      if (day < contract.startsAt || day > contract.endsAt) throw new CommercialError('Vincule a vaga durante a vigência do plano.');
      await generateReceivables(tx, ctx, contractId);
      const period = requireValue(await tx.commercialPlanPeriod.findFirst({ where: {
        contractId, startsAt: { lte: day }, endsAt: { gte: day },
      } }));
      const used = period.used + units;
      const excess = Math.max(0, used - period.allowance);
      const newExcess = excess - period.excess;
      const amount = new Prisma.Decimal(terms.excessFee).mul(newExcess);
      if (newExcess && form.get('confirmExcess') !== 'on') throw new CommercialError('Confirme o consumo de vagas excedentes.');
      await tx.commercialPlanPeriod.update({ where: { id: period.id }, data: { used, excess } });
      if (newExcess && !amount.isZero()) {
        const dueAt = date(form, 'excessDueAt', 'vencimento do excedente');
        if (dueAt < day) throw new CommercialError('O vencimento do excedente deve ser hoje ou uma data futura.');
        await tx.commercialReceivable.create({ data: {
          contractId, postingId, source: 'excess:' + postingId, label: 'Excedentes do plano', dueAt, amount, balance: amount,
        } });
      }
      periodId = period.id;
    } else if (existing.reduce((sum, job) => sum + job.units, units) > contract.proposal.vacancyCount) {
      throw new CommercialError('A quantidade supera o total de vagas aceito na proposta.');
    }
    const job = await tx.commercialContractJob.create({ data: { contractId, postingId, units, periodId } });
    if (!terms && !existing.length) {
      await tx.commercialReceivable.updateMany({ where: { contractId, postingId: null, source: { startsWith: 'installment:' } },
        data: { postingId } });
    } else if (!terms && existing.length) {
      await tx.commercialReceivable.updateMany({
        where: { contractId, source: { startsWith: 'installment:' }, movements: { none: {} } }, data: { postingId: null },
      });
    }
    await audit(tx, ctx, 'commercial_contract.linked_job', contractId, { postingId, units, periodId: periodId ?? null });
    return job;
  });
}

export async function recordWarranty(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const contractId = text(form, 'contractId', 'contrato');
  const opportunityId = text(form, 'opportunityId', 'contratação');
  const startsAt = date(form, 'startsAt', 'início efetivo');
  return transaction(tx => recordEffectiveWarranty(tx, ctx, { contractId, opportunityId, startsAt }));
}

export async function recordEffectiveWarranty(tx: Prisma.TransactionClient, ctx: SessionContext,
  { contractId, opportunityId, startsAt }: { contractId: string; opportunityId: string; startsAt: Date }) {
  if (startsAt > today()) throw new CommercialError('Registre a garantia após o início efetivo do trabalho.');
  const contract = requireValue(await tx.commercialContract.findFirst({ where: { id: contractId, ...orgContract(ctx.orgId) } }));
  const hiring = requireValue(await tx.opportunity.findFirst({
    where: { id: opportunityId, orgId: ctx.orgId, status: 'HIRED', confidential: false,
      contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false },
      posting: { orgId: ctx.orgId, commercialContractJob: { contractId } } },
  }), 'Confirme uma contratação do recrutamento para a vaga vinculada.');
  if (!await lockIdentifiableContact(tx, ctx.orgId, hiring.contactId)) throw new CommercialError('Contratação indisponível.');
  const admission = await tx.admissionRecord.findUnique({ where: { opportunityId }, select: { startedOn: true } });
  if (admission?.startedOn && +admission.startedOn !== +startsAt) throw new CommercialError('Use o início efetivo da ficha admissional.');
  if ((hiring.hiredAt && startsAt < hiring.hiredAt) || startsAt < contract.startsAt || (contract.cancelledAt && startsAt > contract.cancelledAt)) {
    throw new CommercialError('Confira a data da contratação, do início efetivo e do contrato.');
  }
  const existing = await tx.commercialWarranty.findUnique({ where: { opportunityId } });
  if (existing) {
    if (+existing.startsAt === +startsAt && existing.contractId === contractId) return existing;
    throw new CommercialError('O início efetivo desta contratação já foi registrado.');
  }
  const endsAt = addDays(startsAt, contract.warrantyDays);
  const warranty = await tx.commercialWarranty.create({ data: { contractId, opportunityId, originalPostingId: requireValue(hiring.postingId), startsAt, endsAt } });
  await audit(tx, ctx, 'commercial_warranty.created', warranty.id, { opportunityId, startsAt: dateKey(startsAt), endsAt: dateKey(endsAt) });
  return warranty;
}

export async function requestReplacement(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const warrantyId = text(form, 'warrantyId', 'garantia');
  const reason = text(form, 'reason', 'motivo da reposição', 3000);
  const requestedAt = date(form, 'requestedAt', 'data da solicitação');
  const chargeReason = text(form, 'chargeReason', 'condição contratual de cobrança ou isenção', 3000);
  if (requestedAt > today()) throw new CommercialError('A data da solicitação deve ser hoje ou anterior.');
  return transaction(async tx => {
    const warranty = requireValue(await tx.commercialWarranty.findFirst({
      where: { id: warrantyId, contract: orgContract(ctx.orgId) },
      include: { contract: true, replacements: { where: { closedAt: null }, select: { id: true } } },
    }));
    if (warranty.replacements.length) throw new CommercialError('Já existe uma reposição em andamento.');
    if (requestedAt < warranty.startsAt) throw new CommercialError('A solicitação deve ser posterior ao início efetivo.');
    const covered = requestedAt < warranty.endsAt;
    const charge = covered ? warranty.contract.warrantyReplacementFee : warranty.contract.expiredReplacementFee;
    const replacement = await tx.commercialReplacement.create({
      data: { warrantyId, reason, requestedAt, charge, chargeReason },
    });
    await audit(tx, ctx, 'commercial_warranty.replacement_requested', warrantyId, {
      replacementId: replacement.id, reason, charge: charge.toFixed(2), chargeReason,
    });
    return replacement;
  });
}

export async function closeReplacement(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'replacementId', 'reposição');
  const postingId = text(form, 'postingId', 'vaga substituta');
  return transaction(async tx => {
    const replacement = requireValue(await tx.commercialReplacement.findFirst({
      where: { id, warranty: { contract: orgContract(ctx.orgId) } },
      include: { warranty: { include: { contract: { include: { proposal: { include: { deal: true } } } } } } },
    }));
    if (replacement.closedAt) return;
    const { contract, originalPostingId } = replacement.warranty;
    await lockContractPosting(tx, ctx.orgId, postingId);
    requireValue(await tx.posting.findFirst({
      where: { id: postingId, orgId: ctx.orgId, clientCompanyId: contract.proposal.deal.companyId, commercialContractJob: null },
    }), 'Selecione uma vaga substituta da mesma empresa, ainda sem contrato.');
    if (postingId === originalPostingId) throw new CommercialError('Selecione uma vaga diferente da vaga original.');
    if (!replacement.charge.isZero()) {
      const dueAt = date(form, 'dueAt', 'vencimento da reposição');
      if (dueAt < today()) throw new CommercialError('O vencimento da reposição deve ser hoje ou uma data futura.');
      await tx.commercialReceivable.create({ data: { contractId: contract.id, postingId, source: 'replacement:' + id,
        label: 'Reposição contratual', dueAt, amount: replacement.charge, balance: replacement.charge } });
    }
    await tx.commercialContractJob.create({ data: { contractId: contract.id, postingId, isReplacement: true, units: 1 } });
    await tx.commercialReplacement.update({ where: { id }, data: { postingId, closedAt: new Date() } });
    await audit(tx, ctx, 'commercial_warranty.replacement_closed', replacement.warrantyId, { id, postingId });
  });
}

export async function processRecurringContracts() {
  const day = today();
  const contracts = await db.commercialContract.findMany({
    where: { cancelledAt: null, startsAt: { lte: day }, planTerms: { not: Prisma.DbNull },
      OR: [{ endsAt: { gte: day } }, { planTerms: { path: ['autoRenew'], equals: true } }],
    },
    select: { id: true, orgId: true }, orderBy: { id: 'asc' },
  });
  let renewed = 0;
  let generated = 0;
  let failed = 0;
  for (const row of contracts) {
    const ctx = { orgId: row.orgId, userId: null, accessRole: 'SYSTEM' };
    try {
      const result = await transaction(async tx => {
        const contract = await tx.commercialContract.findFirst({
          where: { id: row.id, ...orgContract(ctx.orgId), cancelledAt: null },
          select: { startsAt: true, endsAt: true, planTerms: true },
        });
        if (!contract) return { renewed: 0, generated: 0 };
        const plan = planTerms(contract.planTerms);
        let extended = 0;
        if (plan?.autoRenew && contract.endsAt < day) {
          let endsAt = contract.endsAt;
          const limit = addMonths(contract.startsAt, 120);
          while (endsAt < day && addMonths(endsAt, 1) < limit) endsAt = addMonths(endsAt, 1);
          if (endsAt > contract.endsAt) {
            await tx.commercialContract.update({ where: { id: row.id }, data: { endsAt } });
            await audit(tx, ctx, 'commercial_contract.renewed', row.id, {
              previousEnd: dateKey(contract.endsAt), endsAt: dateKey(endsAt), evidence: 'Cláusula de renovação automática aceita.',
            });
            extended = 1;
          }
        }
        return { renewed: extended, generated: await generateReceivables(tx, ctx, row.id) };
      });
      renewed += result.renewed;
      generated += result.generated;
    } catch {
      failed++;
    }
  }
  return { renewed, generated, failed };
}
