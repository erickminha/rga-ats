import { processWebhooks } from '@/server/webhooks';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { archiveOpportunity } from '@/server/opportunities';
import { attachTalentResume, recordTalentPreference, saveTalentProfile, selectTalentResume } from '@/server/talent-profile';
import { searchTalents, talentIndicators } from '@/server/talent-search';
import { reuseTalents } from '@/server/talent-reuse';
import { createOrg } from './fixtures';
import { hasDb } from './setup';

function form(input: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(input)) data.set(key, value);
  return data;
}

describe.skipIf(!hasDb)('busca e reaproveitamento no banco de talentos', () => {
  it('busca por currículo sem acentos, combina filtros e reaproveita sem perder a versão antiga', async () => {
    const { org, stages, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'TEAM_MEMBER' };
    const person = await saveTalentProfile(ctx, null, form({
      name: 'Pessoa fictícia', location: 'Manaus', state: 'AM', skills: 'Mecânica', education: 'Formação técnica',
      salary: '3.500,00', availability: 'IMMEDIATE', phone: '(92) 98765-4321',
    }));
    const first = await attachTalentResume(ctx, person.id, { filename: 'anterior.txt', data: Buffer.from('Técnico em eletrônica. Manutenção de equipamentos.') });
    await db.contact.update({ where: { id: person.id }, data: { tags: ['CNH B'] } });
    const pool = await db.talentPool.create({ data: { orgId: org.id, name: 'Industrial fictício', kind: 'STATIC', members: { connect: { id: person.id } } } });
    const segment = await db.talentPool.create({ data: { orgId: org.id, name: 'Manaus fictício', kind: 'DYNAMIC', rules: { advanced: true, city: 'manaus', skill: 'mecanica' } } });
    expect((await searchTalents(ctx, { q: 'TECNICO EM ELETRONICA', state: 'AM', salary: '4.000', tag: 'cnh b', availability: 'IMMEDIATE' }, { poolId: pool.id })).rows.map((c) => c.id)).toEqual([person.id]);
    expect((await searchTalents(ctx, { q: '92987654321', eligibility: 'UNKNOWN' }, { poolId: segment.id })).rows.map((c) => c.id)).toEqual([person.id]);

    const mk = (slug: string) => db.posting.create({ data: { orgId: org.id, slug, title: 'Vaga fictícia' } });
    const [a, b] = await Promise.all([mk('vaga-a'), mk('vaga-b')]);
    const pick = { id: person.id, fileId: first };
    expect(await reuseTalents(ctx, a.id, stages[0].id, [pick])).toMatchObject({ created: 0, unavailable: 1 });
    await recordTalentPreference(ctx, person.id, true);
    const attempts = await Promise.all([
      reuseTalents(ctx, a.id, stages[0].id, [pick]),
      reuseTalents(ctx, a.id, stages[0].id, [pick]),
    ]);
    expect(attempts.reduce((n, x) => n + x.created, 0)).toBe(1);
    expect(attempts.reduce((n, x) => n + x.alreadyLinked, 0)).toBe(1);
    const prior = await db.opportunity.findFirstOrThrow({ where: { orgId: org.id, postingId: a.id, contactId: person.id } });
    const reason = await db.archiveReason.create({ data: { orgId: org.id, name: 'Desistência fictícia', category: 'WITHDRAWAL', countsAsRejection: false } });
    await archiveOpportunity(ctx, prior.id, reason.id);
    const second = await attachTalentResume(ctx, person.id, { filename: 'atual.txt', data: Buffer.from('Currículo fictício atualizado. Experiência industrial.') });
    await selectTalentResume(ctx, person.id, second);
    expect((await searchTalents(ctx, { q: 'tecnico em eletronica', history: 'YES', active: 'NO', eligibility: 'YES' })).rows.map((c) => c.id)).toEqual([person.id]);
    expect(await reuseTalents(ctx, b.id, stages[0].id, [{ id: person.id, fileId: second }])).toMatchObject({ created: 1 });
    expect(await db.opportunity.findMany({ where: { contactId: person.id } })).toEqual(expect.arrayContaining([
      expect.objectContaining({ postingId: a.id, applicationResumeId: first, status: 'ARCHIVED' }),
      expect.objectContaining({ postingId: b.id, applicationResumeId: second, status: 'ACTIVE' }),
    ]));
    expect(await db.contact.count({ where: { orgId: org.id } })).toBe(1);
    expect(await db.emailMessage.count({ where: { orgId: org.id } })).toBe(0);
    const audit = await db.event.findMany({ where: { orgId: org.id, verb: 'talent.reused' } });
    expect(audit).toHaveLength(2);
    const endpoint = await db.webhookEndpoint.create({ data: { orgId: org.id, url: 'https://example.invalid/simulado',
      secret: 'teste', eventTypes: [], lastEventAt: new Date(0) } });
    const http = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ ok: true }));
    try {
      await processWebhooks();
      expect(await db.webhookDelivery.count({ where: { endpointId: endpoint.id, eventId: { in: audit.map(e => e.id) } } })).toBe(0);
    } finally { http.mockRestore(); }
    expect(await db.schedulingLink.count({ where: { opportunity: { orgId: org.id } } })).toBe(0);
    expect(await db.nativeDisc.count({ where: { opportunity: { orgId: org.id } } })).toBe(0);
    expect((await talentIndicators(ctx)).counts).toMatchObject({ total: 1, resumes: 1, recent: 1, active: 1 });
  });

  it('isola tenants, bloqueia perfis limitados e nunca encontra cadastros anonimizados', async () => {
    const home = await createOrg();
    const foreign = await createOrg();
    const ctx = { orgId: home.org.id, userId: home.admin.id, accessRole: 'TEAM_MEMBER' };
    const [other, erased] = await Promise.all([
      db.contact.create({ data: { orgId: foreign.org.id, name: 'Marcador fictício' } }),
      db.contact.create({ data: { orgId: home.org.id, name: 'Marcador fictício', isAnonymized: true } }),
    ]);
    expect((await searchTalents(ctx, { q: 'marcador' })).rows).toEqual([]);
    await expect(searchTalents({ ...ctx, accessRole: 'INTERVIEWER' }, {})).rejects.toThrow();
    const post = await db.posting.create({ data: { orgId: home.org.id, slug: 'vaga', title: 'Vaga fictícia' } });
    expect(await reuseTalents(ctx, post.id, home.stages[0].id, [{ id: other.id }, { id: erased.id }])).toMatchObject({ created: 0, unavailable: 2 });
    await expect(reuseTalents(ctx, post.id, home.stages.at(-1)!.id, [{ id: erased.id }])).rejects.toThrow('etapa inicial');
  });

  it('prioriza identidade sobre menção no CV e exige consentimento para pesquisar a transcrição', async () => {
    const { org, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'TEAM_MEMBER' };
    const known = await db.contact.create({ data: { orgId: org.id, name: 'Lúcia-Homologação', createdAt: new Date('2018-01-01'), emails: ['teste@example.invalid'] } });
    const other = await db.contact.create({ data: { orgId: org.id, name: 'Pessoa fictícia' } });
    await db.talentCvText.create({ data: { contactId: other.id, orgId: org.id, text: 'Referência: Lúcia Homologação. Planilha fictícia.', inputHash: 'teste' } });
    expect((await searchTalents(ctx, { q: 'planilha ficticia' })).rows).toHaveLength(0);
    await recordTalentPreference(ctx, other.id, true);
    expect((await searchTalents(ctx, { q: 'lucia homologacao' })).rows.map(p => p.id)).toEqual([known.id, other.id]);
    expect((await searchTalents(ctx, { q: '  HOMOLOGACAO   lucia ' })).rows[0].id).toBe(known.id);
    expect((await searchTalents(ctx, { q: 'TESTE@example.invalid' })).rows[0].id).toBe(known.id);
    expect((await searchTalents(ctx, { q: 'planilha ficticia' })).rows[0].id).toBe(other.id);
  });

  it('mostra data da fonte e mantém desconhecida a data ausente na importação', async () => {
    const { org, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'TEAM_MEMBER' };
    const refs = ['09/02/2011', ''];
    for (const [i,date] of refs.entries()) {
      const person = await db.contact.create({ data: { orgId: org.id, name: 'Cadastro fictício ' + i } });
      await db.importRef.create({ data: { orgId: org.id, kind: 'contact', internalId: person.id, externalId: 'ficticio-' + i,
        provider: 'rga', snapshot: { origemPlanilha: { dataOrigem: date } } } });
    }
    const result = await searchTalents(ctx, { q: 'cadastro' });
    expect(result.rows.map(row => row.registeredAt?.toISOString() ?? null)).toEqual(['2011-02-09T03:00:00.000Z', null]);
  });

  it('pagina cadastros mesmo quando têm a mesma data de atualização', async () => {
    const { org, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'TEAM_MEMBER' };
    await db.contact.createMany({ data: Array.from({ length: 36 }, (_, i) => ({
      orgId: org.id, name: `Pessoa fictícia ${i}`, updatedAt: new Date('2026-01-01T00:00:00Z'),
    })) });
    const a = await searchTalents(ctx, { q: 'PESSOA FICTICIA' });
    const b = await searchTalents(ctx, { q: 'PESSOA FICTICIA' }, { after: a.next });
    expect(a.rows).toHaveLength(30);
    expect(b.rows).toHaveLength(6);
    expect(new Set([...a.rows, ...b.rows].map((row) => row.id)).size).toBe(36);
  });
});

describe.skipIf(!hasDb)('sugestões locais para a vaga', () => {
  it('ordena por evidência, localidade presencial e data original e filtra antes da paginação', async () => {
    const { askProfessionalProfiles } = await import('@/server/rga-assistant');
    const { org, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'TEAM_MEMBER' };
    for (let i = 0; i < 16; i++) {
      const contact = await db.contact.create({ data: { orgId: org.id, name: 'Pessoa sintética ' + i,
        location: i === 0 ? 'Manaus' : 'Recife', createdAt: new Date(Date.UTC(2000+i,0,1)),
        consents: { create: { orgId: org.id, purpose: 'PROFILE_STORAGE' } } } });
      await db.talentCvText.create({ data: { orgId: org.id, contactId: contact.id, inputHash: 'fixture',
        text: i === 15 ? 'Objetivo: contabilidade' : 'Experiência em contabilidade' } });
    }
    const options = { mining: true, recent: true };
    const run = (extra: Parameters<typeof askProfessionalProfiles>[2]) =>
      askProfessionalProfiles(ctx, 'HOMOLOGAÇÃO TESTE contabilidade', { ...options, ...extra });
    expect((await run({location:'Manaus, AM'})).sources[0].contactName).toBe('Pessoa sintética 0');
    expect((await run({})).sources[0].contactName).toBe('Pessoa sintética 14');
    expect((await run({filters:{city:'Manaus'}})).sources).toHaveLength(1);
    expect((await run({offset:12})).sources).toHaveLength(4);
  });
});
