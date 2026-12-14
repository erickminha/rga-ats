import { expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { followUpDate } from '@/server/stage-automation';
import { moveStage } from '@/server/opportunities';
import { boardDisc, processDiscReminders } from '@/server/disc-operations';
import { fakeSmtp } from './fake-smtp';
import { candidate, createOrg } from './fixtures';
import { hasDb } from './setup';

it('conta três dias úteis pelo calendário de São Paulo', () => {
  expect(followUpDate(new Date('2026-12-12T01:00:00Z')).toISOString()).toBe('2026-12-16T00:00:00.000Z');
});

it.skipIf(!hasDb)('envia uma vez, cobra em 48h e libera o finalista para a empresa da vaga', async () => {
  const { org, admin, stages } = await createOrg(['Triagem', 'Finalistas', 'Avaliação DISC', 'Contratação']);
  const orgId = org.id;
  const ctx = { orgId, userId: admin.id, accessRole: admin.accessRole };
  const company = await db.clientCompany.create({ data: { orgId, name: 'Empresa' } });
  const job = await db.posting.create({
    data: { orgId, slug: 'vaga', title: 'Vaga', state: 'PUBLISHED', clientCompanyId: company.id },
  });
  const { opportunity: o } = await candidate(orgId, stages, [[0, 0]], {
    postingId: job.id,
    emails: ['ana@example.test'],
  });
  const smtp = await fakeSmtp();
  try {
    vi.stubEnv('SMTP_URL', smtp.url);
    vi.stubEnv('AUTH_URL', 'https://example.test');
    vi.stubEnv('RGA_WORKSPACE_ID', orgId);
    const move = (i: number) => moveStage(ctx, o.id, stages[i].id);
    await Promise.all([move(2), move(2)]);
    expect(smtp.messages).toHaveLength(1);
    expect(await boardDisc(orgId, [o.id])).toEqual({ [o.id]: 'Pendente' });
    expect(await boardDisc('outro', [o.id])).toEqual({});
    const where = { opportunityId: o.id, opportunity: { orgId } };
    const invite = await db.nativeDisc.findFirstOrThrow({ where });
    expect(+invite.reminderDueAt! - +invite.emailedAt!).toBeCloseTo(172800000, -2);
    expect(await processDiscReminders(orgId)).toBe(0);
    await db.nativeDisc.updateMany({ where, data: { reminderDueAt: new Date(0) } });
    await Promise.all([processDiscReminders(orgId), processDiscReminders(orgId)]);
    expect(smtp.messages).toHaveLength(2);
    await db.nativeDisc.updateMany({
      where,
      data: { submittedAt: new Date(), results: { D: 21, I: 33, S: 27, C: 19 }, reminderDueAt: new Date(0) },
    });
    expect(await processDiscReminders(orgId)).toBe(0);
    expect(await boardDisc(orgId, [o.id])).toEqual({ [o.id]: 'I-S' });
    await Promise.all([move(1), move(1)]);
    expect(await db.task.count({ where: { orgId, opportunityId: o.id } })).toBe(1);
    expect(await db.opportunity.count({ where: { orgId, id: o.id, finalistClientId: company.id } })).toBe(1);
    await move(0);
    expect(await db.opportunity.count({ where: { orgId, id: o.id, finalistClientId: null } })).toBe(1);
  } finally {
    vi.unstubAllEnvs();
    await smtp.close();
  }
});
