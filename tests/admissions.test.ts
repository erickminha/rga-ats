import { createHash } from 'node:crypto';
import { it, expect, describe } from 'vitest';
import { db } from '@/lib/db';
import { candidate, createOrg } from './fixtures';
import { hasDb } from './setup';
import { moveStage } from '@/server/opportunities';
import { checklist, uploadAdmission, replaceHire } from '@/server/admissions';
import { taskDay, taskDate } from '@/lib/task-dates';

async function setup() {
  const { org, admin, stages } = await createOrg();
  const ctx = { orgId: org.id, userId: admin.id, accessRole: admin.accessRole };
  const orgId = org.id;
  const client = await db.clientCompany.create({
    data: { orgId, name: 'Contrato', feeBasisPoints: 1250, guaranteeDays: 60 },
  });
  const requisition = await db.requisition.create({ data: { orgId, title: 'Analista', code: 'A', openings: 2 } });
  const job = await db.posting.create({
    data: {
      orgId,
      title: 'Analista',
      slug: 'analista',
      state: 'PUBLISHED',
      fixedSalaryCents: 321077,
      clientCompanyId: client.id,
      requisitionId: requisition.id,
      tags: ['ERP'],
      content: { description: 'Teste', advertisement: { openings: '2' } },
      planSteps: { create: { orgId, title: 'Técnica', order: 1 } },
      stageExclusions: { create: { stageId: stages[1].id } },
    },
  });
  const { opportunity: o } = await candidate(orgId, stages, [[0, 0]], { postingId: job.id });
  const hire = (days: number) =>
    moveStage(ctx, o.id, stages[3].id, { hireDate: taskDay(new Date(Date.now() - days * 86400000)) });
  return { orgId, ctx, client, job, o, stages, hire, requisition };
}

describe.skipIf(!hasDb)('Admissão e reposição', () => {
  it('mantém um rascunho e uma reposição no último dia da garantia', async () => {
    const { orgId, ctx, job, o, stages, hire, requisition } = await setup();
    await Promise.all([hire(60), hire(60)]);
    const rows = await db.admission.findMany({ where: { orgId, opportunityId: o.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      receivableCents: 40135,
      receivableStatus: 'DRAFT',
      guaranteeUntil: taskDate(taskDay()),
    });
    expect(await db.requisition.findFirst({ where: { orgId, id: requisition.id } })).toMatchObject({ filled: 1 });
    await expect(replaceHire({ ...ctx, orgId: 'outro' }, rows[0].id)).rejects.toThrow();
    const [a, b] = await Promise.all([replaceHire(ctx, rows[0].id), replaceHire(ctx, rows[0].id)]);
    expect(a).toBe(b);
    expect(
      await db.posting.findFirst({ where: { orgId, id: a }, include: { planSteps: true, stageExclusions: true } }),
    ).toMatchObject({
      state: 'DRAFT',
      feeExempt: true,
      requisitionId: null,
      clientCompanyId: job.clientCompanyId,
      tags: ['ERP'],
      planSteps: [{ title: 'Técnica' }],
      stageExclusions: [{ stageId: stages[1].id }],
      content: { advertisement: { openings: '1' } },
    });
    const { opportunity } = await candidate(orgId, stages, [[0, 0]], { postingId: a });
    await moveStage(ctx, opportunity.id, stages[3].id);
    expect(await db.admission.findFirst({ where: { orgId, opportunityId: opportunity.id } })).toMatchObject({
      receivableCents: 0,
      receivableStatus: 'EXEMPT',
    });
  });
  it('bloqueia prazo vencido e cancela o rascunho na correção da contratação', async () => {
    const { orgId, ctx, o, stages, hire, client } = await setup();
    await db.clientCompany.update({
      where: { orgId, id: client.id },
      data: { flatFeeCents: 25000, feeBasisPoints: null },
    });
    await hire(61);
    const item = await db.admission.findFirstOrThrow({ where: { orgId, opportunityId: o.id } });
    expect(item.receivableCents).toBe(25000);
    await expect(replaceHire(ctx, item.id)).rejects.toThrow();
    await moveStage(ctx, o.id, stages[0].id, { correctHire: true, note: 'Correção' });
    expect(
      await db.admission.count({
        where: { orgId, id: item.id, receivableStatus: 'CANCELLED', cancelledAt: { not: null } },
      }),
    ).toBe(1);
  });
});

it.skipIf(!hasDb)('rejeita documento falso, token alterado e acesso após correção', async () => {
  const { orgId, ctx, stages, o, hire } = await setup();
  await hire(0);
  const item = await db.admission.findFirstOrThrow({ where: { orgId, opportunityId: o.id } });
  const token = Buffer.from(orgId).toString('base64url') + '.' + item.id + '.' + 'x'.repeat(43);
  const tokenHash = createHash('sha256').update(token).digest('hex');
  await db.admission.update({
    where: { orgId, id: item.id },
    data: { tokenHash, expiresAt: new Date(Date.now() + 60000) },
  });
  expect(await checklist(token)).toEqual([]);
  expect(await checklist(token.slice(0, -1) + 'y')).toBeNull();
  await expect(
    uploadAdmission(token, 'identity', new File(['texto'], 'doc.pdf', { type: 'application/pdf' })),
  ).rejects.toThrow();
  expect(await db.storedFile.count({ where: { orgId, admissionId: item.id } })).toBe(0);
  await moveStage(ctx, o.id, stages[0].id, { correctHire: true, note: 'Correção de admissão' });
  expect(await checklist(token)).toBeNull();
});
