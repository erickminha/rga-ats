import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { commercialAmount, commercialTotal, installmentsFor } from '@/lib/commercial';
import { taskDay } from '@/lib/task-dates';
import { changeCommercialProposal, linkCommercialPosting, recordCommercialFinance, saveCommercialPlan, saveCommercialProposal } from '@/server/commercial';
import { createOrg } from './fixtures';
import { hasDb } from './setup';

const form = (fields: Record<string, string>) => {
  const value = new FormData();
  for (const [name, content] of Object.entries(fields)) value.set(name, content);
  return value;
};

describe('Valores comerciais', () => {
  it('preserva centavos e vencimentos no último dia quando o mês é curto', () => {
    expect(commercialAmount('1.345,09', 'o valor')).toBe(134_509);
    expect(() => commercialAmount('123.45', 'o valor')).toThrow();
    expect(commercialTotal({ billing: 'PER_VACANCY', fixedCents: 0, rateBps: 1000, minimumCents: 80_000,
      quantity: 2, salaryCents: 300_000, installments: 2, discountCents: 1_000 })).toBe(159_000);
    expect(installmentsFor(100, new Date('2028-01-31'), 3).map(row =>
      [row.amountCents, row.dueOn.toISOString().slice(0, 10)])).toEqual([
      [34, '2028-01-31'], [33, '2028-02-29'], [33, '2028-03-31'],
    ]);
  });
});

describe.skipIf(!hasDb)('Operação comercial e financeira em PostgreSQL', () => {
  it('fixa a versão aceita e impede saldo negativo, duplicidade e acesso cruzado', async () => {
    const { org, admin } = await createOrg();
    const other = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    const client = await db.clientCompany.create({ data: { orgId: org.id, name: 'Cliente fictício' } });
    const posting = await db.posting.create({ data: { orgId: org.id, title: 'Vaga fictícia', slug: 'vaga-ficticia', clientCompanyId: client.id } });
    const planFields = { name: 'Plano teste', billing: 'MONTHLY', fixed: '1000,00', minimum: '0', rate: '0',
      deliveryDays: '8', guaranteeDays: '45', conditions: 'Condições fictícias', active: 'on' };
    const planId = await saveCommercialPlan(ctx, form(planFields));
    const details = { number: 'P-TESTE', position: 'Seleção fictícia', clientId: client.id, planId, quantity: '1',
      salary: '0', discount: '100,00', installments: '2', validUntil: '2099-01-31', firstDueOn: '2099-01-31' };
    await expect(saveCommercialProposal({ ...ctx, accessRole: 'TEAM_MEMBER' }, form(details))).rejects.toThrow('restrita');
    await expect(saveCommercialProposal({ ...ctx, orgId: other.org.id }, form(details))).rejects.toThrow('Empresa indisponível');
    const id = await saveCommercialProposal(ctx, form(details));
    await changeCommercialProposal(ctx, form({ id }), 'issue');
    await changeCommercialProposal(ctx, form({ id }), 'revise');
    await saveCommercialProposal(ctx, form({ ...details, id, planId: '', discount: '200' }));
    await changeCommercialProposal(ctx, form({ id }), 'issue');
    await saveCommercialPlan(ctx, form({ ...planFields, id: planId, fixed: '3000' }));
    const acceptance = { id, contractNumber: 'CT-TESTE', signedOn: taskDay(), approvalReference: 'Aceite fictício', version: '2' };
    await expect(changeCommercialProposal(ctx, form({ ...acceptance, version: '1' }), 'accept')).rejects.toThrow('versão vigente');
    await changeCommercialProposal(ctx, form(acceptance), 'accept');
    await expect(changeCommercialProposal(ctx, form(acceptance), 'accept')).rejects.toThrow('versão vigente');
    const contract = await db.commercialContract.findUniqueOrThrow({ where: { proposalId: id }, include: { receivables: { orderBy: { ordinal: 'asc' } } } });
    expect(contract.snapshot).toMatchObject({ totalCents: 180_000, guaranteeDays: 45, fixedCents: 100_000 });
    expect(contract.receivables.map(row => row.amountCents)).toEqual([90_000, 90_000]);
    await linkCommercialPosting(ctx, form({ id: contract.id, postingId: posting.id }));
    const receivable = contract.receivables[0];
    const paid = { id: receivable.id, date: taskDay(), amount: '500,00', reference: 'Parcial fictícia' };
    await expect(recordCommercialFinance({ ...ctx, orgId: other.org.id }, form(paid), 'payment')).rejects.toThrow('Conta indisponível');
    await Promise.all([recordCommercialFinance(ctx, form(paid), 'payment'), recordCommercialFinance(ctx, form(paid), 'payment')]);
    expect(await db.commercialPayment.count({ where: { receivableId: receivable.id } })).toBe(1);
    await expect(recordCommercialFinance(ctx, form({ ...paid, reference: 'Excedente' }), 'payment')).rejects.toThrow('saldo');
    await recordCommercialFinance(ctx, form({ id: receivable.id, channel: 'Telefone', notes: 'Cobrança fictícia registrada' }), 'charge');
    await recordCommercialFinance(ctx, form({ ...paid, amount: '400', reference: 'Saldo fictício' }), 'payment');
    await recordCommercialFinance(ctx, form({ ...paid, amount: '900', number: 'NF-TESTE' }), 'invoice');
    expect(await db.commercialReceivable.findUniqueOrThrow({ where: { id: receivable.id } })).toMatchObject({ paidCents: 90_000 });
  });
});
