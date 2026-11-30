import { expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { getTalentSummary } from '@/server/talent-summary';
import { recordTalentPreference, saveTalentProfile } from '@/server/talent-profile';
import { searchTalents } from '@/server/talent-search';
import { createOrg } from './fixtures';
import { hasDb } from './setup';

it.skipIf(!hasDb)('protege o resumo histórico e ignora flags legadas durante a operação', async () => {
  const { org, admin } = await createOrg();
  const ctx = { userId: admin.id, orgId: org.id, accessRole: 'TEAM_MEMBER' };
  const person = await db.contact.create({ data: { orgId: org.id, name: 'Pessoa fictícia', headline: 'Analista' } });
  await recordTalentPreference(ctx, person.id, true);
  await db.talentSummary.create({ data: { orgId: org.id, contactId: person.id, status: 'READY', requestedHash: 'historico',
    headline: 'Resumo histórico', reviewedText: 'Revisão da recrutadora.', searchText: 'termoexclusivodoresumo', generatedAt: new Date() } });
  vi.stubEnv('RGA_SUMMARY_AUTO', 'true');
  const form = (name: string, headline: string) => {
    const data = new FormData();
    data.set('name', name);
    data.set('headline', headline);
    return data;
  };
  const provider = vi.spyOn(globalThis, 'fetch');
  try {
    await saveTalentProfile(ctx, person.id, form('Pessoa fictícia', 'Assistente'));
    const another = await saveTalentProfile(ctx, null, form('Profissional de teste', 'Estoque'));
    await recordTalentPreference(ctx, another.id, true);
    expect(await db.talentSummary.findUnique({ where: { contactId: another.id } })).toBeNull();
    expect(provider).not.toHaveBeenCalled();
    expect(await getTalentSummary(ctx, person.id)).toMatchObject({ headline: 'Resumo histórico', reviewedText: 'Revisão da recrutadora.' });
    expect((await searchTalents(ctx, { q: 'termoexclusivodoresumo' })).rows).toEqual([]);
    await recordTalentPreference(ctx, person.id, false);
    expect(await getTalentSummary(ctx, person.id)).toBeNull();
  } finally {
    provider.mockRestore();
    vi.unstubAllEnvs();
  }
});
