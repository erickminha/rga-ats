import { authorizedFixture } from './disc-fixture';
import { describe, expect, it } from 'vitest';
import { discHeaderOrigin } from '@/lib/base-url';
import { authorizedDiscKey, readDiscScores, dimensions, discItemIds, discProfile, groups, pilotDiscConsentVersion, questionnaireVersion, localDiscInterpretation, provisionalKey, scoreDisc, validDraft, validatedDiscInterpretation, type Scores } from '@/lib/native-disc';

const repeated = groups.map(() => [4, 3, 2, 1]);
const answers = groups.map((_, index) => index === 9 ? [3, 4, 2, 1] : [4, 3, 2, 1]);

describe('Instrumento DISC nativo', () => {
  it('permite fallback HTTPS somente para o host conhecido do Cloud Run', () => {
    const host = 'rga-ats-foyxwgrshq-uw.a.run.app';
    expect(discHeaderOrigin(host, 'https')).toBe('https://' + host);
    for (const malicious of ['example.com', host + '.example.com', host + '@example.com', host + ',example.com', host + '/path']) {
      expect(discHeaderOrigin(malicious, 'https')).toBeNull();
    }
    expect(discHeaderOrigin(host, 'http')).toBeNull();
    expect(discHeaderOrigin(null, 'https')).toBeNull();
  });
  it('valida somas persistidas para exibição sem recalcular o histórico', () => {
    expect(readDiscScores({ D: 40, I: 30, S: 20, C: 10 })).toEqual({ D: 40, I: 30, S: 20, C: 10 });
    expect(readDiscScores({ D: 40, I: 30, S: 20, C: 11 })).toBeNull();
    expect(readDiscScores({ D: '40', I: 30, S: 20, C: 10 })).toBeNull();
  });
  it('preserva a estrutura e soma 100 com a chave provisória', () => {
    expect(groups).toHaveLength(10);
    expect(scoreDisc(repeated, provisionalKey)).toEqual({ D: 40, I: 30, S: 20, C: 10 });
    expect(provisionalKey.version).toBe('rga-posicional-provisoria-1');
  });

  it('demonstra que a soma legada e a chave experimental são métodos diferentes', () => {
    const flat = repeated.flat();
    expect([0, 10, 20, 30].map(start => flat.slice(start, start + 10).reduce((sum, rank) => sum + rank, 0)))
      .toEqual([27, 23, 27, 23]);
    expect(scoreDisc(repeated, provisionalKey)).toEqual({ D: 40, I: 30, S: 20, C: 10 });
  });

  it('valida versões e procedência e pontua por ID de item com vetor sintético independente', () => {
    const itemMapping = Object.fromEntries(discItemIds.flatMap((ids, row) =>
      ids.map((id, col) => [id, dimensions[(col + (row < 5 ? 0 : 1)) % 4]])).reverse());
    const key = authorizedDiscKey({ ...authorizedFixture, itemMapping });
    expect(key && scoreDisc(answers, key)).toEqual({ D: 25, I: 34, S: 26, C: 15 });
    expect(authorizedDiscKey({ ...authorizedFixture, licenseReference: '' })).toBeNull();
    expect(authorizedDiscKey({ ...authorizedFixture, questionnaire: 'versão diferente' })).toBeNull();
    expect(authorizedDiscKey({ ...authorizedFixture, state: 'experimental' })).toBeNull();
    expect(authorizedDiscKey({ ...authorizedFixture, itemMapping: { ...itemMapping, 'g1-i1': 'I' } })).toBeNull();
    expect(authorizedDiscKey({ ...provisionalKey, version: 'renomeada', reference: 'referência sem comprovação' })).toBeNull();
  });

  it('recusa avaliação incompleta, duplicidade, valor inválido e chave adulterada', () => {
    expect(validDraft(groups.map(() => [0, 0, 1, 0]))).toBe(true);
    for (const invalid of [[...answers.slice(1)], [[4, 3, 2, 2], ...answers.slice(1)], [[4, 3, 2, 0], ...answers.slice(1)], [[4, 3, 2, 5], ...answers.slice(1)]]) {
      expect(() => scoreDisc(invalid, provisionalKey)).toThrow();
    }
    expect(() => scoreDisc(answers, { ...provisionalKey, mapping: groups.map(() => ['D', 'D', 'S', 'C']) })).toThrow();
  });

  it('preserva as 12 combinações ordenadas e trata empates separadamente', () => {
    for (const first of dimensions) for (const second of dimensions.filter(d => d !== first)) {
      const scores = { D: 15, I: 15, S: 15, C: 15 } as Scores;
      scores[first] = 40;
      scores[second] = 30;
      expect(discProfile(scores)).toBe(first + '/' + second);
      expect(localDiscInterpretation(scores).expected.length).toBeLessThanOrEqual(400);
    }
    expect(discProfile({ D: 30, I: 30, S: 30, C: 10 })).toContain('Empate na maior pontuação');
    expect(discProfile({ D: 40, I: 20, S: 20, C: 20 })).toContain('empate na segunda');
    expect(discProfile({ D: 25, I: 25, S: 25, C: 25 })).toContain('equilibrado');
  });

  it('valida a interpretação estruturada e os limites do texto', () => {
    const valid = localDiscInterpretation({ D: 40, I: 30, S: 20, C: 10 });
    expect(validatedDiscInterpretation(valid)?.strengths).toHaveLength(3);
    expect(validatedDiscInterpretation({ ...valid, expected: 'a'.repeat(401) })).toBeNull();
    expect(validatedDiscInterpretation({ ...valid, strengths: ['Só uma'] })).toBeNull();
  });
});

import { vi } from 'vitest';
import { generateOpinion } from '@/server/opinion-generation';
import { discAiConfiguration, saveDiscAiConfiguration } from '@/server/disc-ai-settings';
import { hasDb } from './setup';
import { candidate, createOrg } from './fixtures';
import { db } from '@/lib/db';
import { cancelDisc, candidateDisc, createDiscInvite, createStandardDiscInvite, editDiscInterpretation, prepareDisc, recordDiscWhatsapp, reviewDisc, pilotConsentNotice, savePilotPrivacy } from '@/server/native-disc';

describe.skipIf(!hasDb)('Fluxo DISC com PostgreSQL', () => {
  it('usa D/I/S/C posicional sem segredo e mantém o resultado oficial para revisão', async () => {
    const {org,stages,admin}=await createOrg();
    const ctx={orgId:org.id,userId:admin.id,accessRole:'ADMIN'};
    const posting=await db.posting.create({data:{orgId:org.id,title:'Mecânico',slug:'padrao'}});
    const {opportunity}=await candidate(org.id,stages,[[0,0]],{postingId:posting.id});
    vi.stubEnv('RGA_WORKSPACE_ID','');
    vi.stubEnv('RGA_DISC_APPROVED_KEY','');
    try {
      const invite=await createStandardDiscInvite(ctx,opportunity.id,7);
      expect(invite).toMatchObject({simulation:false,pilot:false});
      expect(await candidateDisc(invite.token,{answers,revision:0,submit:true})).toEqual({done:true});
      const row=await db.nativeDisc.findFirstOrThrow({where:{opportunityId:opportunity.id,opportunity:{orgId:org.id}}});
      expect(row.results).toMatchObject(scoreDisc(answers,provisionalKey));
      expect(row.simulation).toBe(false);
      await reviewDisc(ctx,row.id);
      const opinion=await generateOpinion(ctx,opportunity.id);
      expect(opinion.fields.behavior).toContain('D '+scoreDisc(answers,provisionalKey).D);
    } finally {vi.unstubAllEnvs();}
  });

  it('isola a chave oficial, exige D/I/S/C e bloqueia o link ao encerrar a vaga', async () => {
    const { org, stages, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    const posting = await db.posting.create({ data: { orgId: org.id, title: 'Mecânico', slug: 'disc-oficial' } });
    const { opportunity } = await candidate(org.id, stages, [[0, 0]], { postingId: posting.id });
    try {
      vi.stubEnv('RGA_WORKSPACE_ID', 'outro');
      vi.stubEnv('RGA_DISC_APPROVED_KEY', JSON.stringify(authorizedFixture));
      await expect(createStandardDiscInvite(ctx, opportunity.id, 7)).rejects.toThrow('organização');
      vi.stubEnv('RGA_WORKSPACE_ID', org.id);
      const itemMapping = { ...authorizedFixture.itemMapping, 'g10-i1': 'I', 'g10-i2': 'D' };
      vi.stubEnv('RGA_DISC_APPROVED_KEY', JSON.stringify({ ...authorizedFixture, itemMapping }));
      await expect(createDiscInvite(ctx, opportunity.id, 7, false)).rejects.toThrow('D/I/S/C');
      vi.stubEnv('RGA_DISC_APPROVED_KEY', JSON.stringify(authorizedFixture));
      const invite = await createStandardDiscInvite(ctx, opportunity.id, 7);
      expect(invite).toMatchObject({ simulation: false, pilot: false });
      vi.stubEnv('RGA_WORKSPACE_ID', 'outro');
      expect(await candidateDisc(invite.token)).toBeNull();
      vi.stubEnv('RGA_WORKSPACE_ID', org.id);
      expect(await candidateDisc(invite.token)).toMatchObject({ revision: 0 });
      await db.posting.update({ where: { id: posting.id }, data: { state: 'CLOSED' } });
      expect(await candidateDisc(invite.token, { answers, revision: 0, submit: true })).toBeNull();
    } finally { vi.unstubAllEnvs(); }
  });

  it('registra adesão anterior às respostas e conserva somas experimentais fora do parecer', async () => {
    const { org, stages, admin } = await createOrg();
    const posting = await db.posting.create({ data: { orgId: org.id, title: 'Vaga piloto', slug: 'disc-piloto', state: 'INTERNAL' } });
    const { opportunity } = await candidate(org.id, stages, [[0, 0]], { postingId: posting.id, emails: ['voluntario@example.com'] });
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    vi.stubEnv('RGA_WORKSPACE_ID', org.id);
    vi.stubEnv('RGA_DISC_APPROVED_KEY', '');
    try {
      await expect(createDiscInvite({ ...ctx, accessRole: 'INTERVIEWER' }, opportunity.id, 7, false, true)).rejects.toThrow();
      vi.stubEnv('RGA_PRIVACY_CONTACT', '');
      vi.stubEnv('RGA_DISC_PILOT_RETENTION_NOTICE', '');
      const fallbackInvite = await createDiscInvite({ ...ctx, accessRole: 'TEAM_MEMBER' }, opportunity.id, 7, false, true);
      expect(await candidateDisc(fallbackInvite.token)).toMatchObject({ pilot: true, consent: { accepted: false, notice: { configured: false, contact: '' } } });
      vi.stubEnv('RGA_PRIVACY_CONTACT', 'privacidade@example.invalid');
      vi.stubEnv('RGA_DISC_PILOT_RETENTION_NOTICE', 'Política fictícia da suíte de testes.');
      const invite = await createDiscInvite(ctx, opportunity.id, 7, false, true);
      await recordDiscWhatsapp(ctx, invite.token);
      await recordDiscWhatsapp(ctx, invite.token);
      expect(await db.event.count({ where: { orgId: org.id, verb: 'disc.pilot_whatsapp_confirmed' } })).toBe(1);
      const form = await candidateDisc(invite.token);
      expect(form).toMatchObject({ pilot: true, consent: { accepted: false } });
      if (!form?.consent) throw new Error('Termo indisponível');
      expect(await candidateDisc(invite.token, { answers, revision: 0, submit: true })).toHaveProperty('error');
      expect(await candidateDisc(invite.token, { acceptNotice: 'versão-anterior' })).toHaveProperty('error');
      expect(await candidateDisc(invite.token, { acceptNotice: form.consent.notice.digest })).toEqual({ accepted: true });
      const recorded = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: opportunity.id, cancelledAt: null } });
      expect(recorded.answers).toBeNull();
      expect(recorded.pilotConsent).toMatchObject({ version: pilotDiscConsentVersion, acceptedAt: expect.any(String) });
      expect(await candidateDisc(invite.token, { acceptNotice: form.consent.notice.digest })).toEqual({ accepted: true });
      expect(await candidateDisc(invite.token, { answers, revision: 0, submit: true })).toEqual({ done: true });
      const row = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: opportunity.id, cancelledAt: null } });
      expect(row.simulation).toBe(true);
      expect(row.pilotConsent).toEqual(recorded.pilotConsent);
      expect(row.results).toEqual({ pilot: true, consentVersion: pilotDiscConsentVersion, experimentalScores: scoreDisc(answers, provisionalKey), experimentalKey: provisionalKey.version });
      await expect(prepareDisc(ctx, row.id)).rejects.toThrow();
      await expect(reviewDisc(ctx, row.id)).rejects.toThrow();
      expect(await db.recruitingAssessment.findUnique({ where: { opportunityId: opportunity.id } })).toBeNull();
      for (let i = 0; i < 10; i++) await createDiscInvite(ctx, opportunity.id, 7, false, true);
      expect(await db.event.count({ where: { orgId: org.id, verb: 'disc.pilot_invited' } })).toBe(12);
    } finally { vi.unstubAllEnvs(); }
  });
  it('permite configurar a privacidade no ATS sem variáveis de aviso, somente na organização autorizada', async () => {
    const { org, admin } = await createOrg();
    const { org: other } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    vi.stubEnv('RGA_WORKSPACE_ID', org.id);
    vi.stubEnv('RGA_DISC_TEST_ORG_ID', '');
    vi.stubEnv('RGA_PRIVACY_CONTACT', '');
    vi.stubEnv('RGA_DISC_PILOT_RETENTION_NOTICE', '');
    const form = new FormData();
    form.set('contact', 'privacidade@example.invalid');
    form.set('retention', 'Regra fictícia de guarda e descarte para teste.');
    try {
      expect(await pilotConsentNotice(org.id)).toMatchObject({ configured: false, contact: '' });
      await expect(savePilotPrivacy(ctx, form)).rejects.toThrow();
      form.set('approved', 'on');
      await expect(savePilotPrivacy({ ...ctx, accessRole: 'TEAM_MEMBER' }, form)).rejects.toThrow();
      await expect(savePilotPrivacy({ ...ctx, orgId: other.id }, form)).rejects.toThrow();
      await savePilotPrivacy(ctx, form);
      expect(await pilotConsentNotice(org.id)).toMatchObject({ contact: 'privacidade@example.invalid', retention: 'Regra fictícia de guarda e descarte para teste.' });
      expect(await pilotConsentNotice(other.id)).toBeNull();
      expect(await db.event.count({ where: { orgId: org.id, verb: 'disc.pilot_privacy_configured' } })).toBe(1);
    } finally { vi.unstubAllEnvs(); }
  });

  it('permite configurar IA apenas a administradores e limita modelos autorizados', async () => {
    const { org, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    vi.stubEnv('RGA_ALLOW_EXTERNAL_AI', 'true');
    vi.stubEnv('RGA_DISC_AI_PROVIDERS', 'groq');
    vi.stubEnv('RGA_DISC_GROQ_TOKEN', 'ficticio');
    vi.stubEnv('RGA_DISC_GROQ_MODEL', 'modelo-teste');
    vi.stubEnv('RGA_DISC_AI_DAILY_LIMIT', '20');
    vi.stubEnv('RGA_DISC_AI_MONTHLY_LIMIT', '200');
    const form = new FormData();
    form.set('daily', '10'); form.set('monthly', '100'); form.set('slot0', 'groq|modelo-teste');
    try {
      await expect(saveDiscAiConfiguration({ ...ctx, accessRole: 'TEAM_MEMBER' }, form)).rejects.toThrow();
      await saveDiscAiConfiguration(ctx, form);
      expect(await discAiConfiguration(org.id)).toMatchObject({ daily: 10, monthly: 100, providers: [{ provider: 'groq', model: 'modelo-teste' }] });
      form.set('slot0', 'groq|modelo-nao-autorizado');
      await expect(saveDiscAiConfiguration(ctx, form)).rejects.toThrow();
    } finally { vi.unstubAllEnvs(); }
  });
  it('protege a chave provisória, salva, retoma, conclui uma vez e preserva o histórico', async () => {
    const { org, stages, admin } = await createOrg();
    const { org: other } = await createOrg();
    const posting = await db.posting.create({ data: { orgId: org.id, title: 'Vaga fictícia', slug: 'disc-ficticio' } });
    const { opportunity } = await candidate(org.id, stages, [[0, 0]], { postingId: posting.id, emails: ['pessoa@example.invalid'] });
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'TEAM_MEMBER' };
    const { opportunity: extra } = await candidate(org.id, stages, [[0, 0]], { postingId: posting.id, emails: ['outra@example.invalid'] });
    vi.stubEnv('RGA_DISC_TEST_ORG_ID', org.id);
    vi.stubEnv('RGA_WORKSPACE_ID', org.id);
    vi.stubEnv('RGA_DISC_APPROVED_KEY', '');
    try {
      await expect(createDiscInvite({ ...ctx, accessRole: 'INTERVIEWER' }, opportunity.id, 7, true)).rejects.toThrow();
      await expect(createDiscInvite({ ...ctx, orgId: other.id }, opportunity.id, 7, true)).rejects.toThrow();
      const cancelled = await createStandardDiscInvite(ctx, opportunity.id, 7);
      expect(cancelled).toMatchObject({simulation:true,pilot:false});
      const first = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: opportunity.id } });
      expect(first.tokenHash).not.toContain(cancelled.token);
      await cancelDisc({ ...ctx, orgId: other.id }, first.id);
      expect(await candidateDisc(cancelled.token)).not.toBeNull();
      await cancelDisc(ctx, first.id);
      expect(await candidateDisc(cancelled.token)).toBeNull();
      const invite = await createDiscInvite(ctx, opportunity.id, 7, true);
      await expect(recordDiscWhatsapp(ctx, invite.token)).rejects.toThrow('indisponível');
      const draft = groups.map((_, i) => i === 0 ? [4,3,2,1] : [0,0,0,0]);
      expect(await candidateDisc(invite.token, { answers: draft, revision: 0, submit: false })).toEqual({ saved: 1 });
      expect(await candidateDisc(invite.token)).toMatchObject({ answers: draft, revision: 1 });
      expect(await candidateDisc(invite.token, { answers: draft, revision: 0, submit: false })).toHaveProperty('error');
      expect(await candidateDisc(invite.token, { answers: draft, revision: 1, submit: true })).toHaveProperty('error');
      expect(await candidateDisc(invite.token, { answers, revision: 1, submit: true })).toEqual({ done: true });
      expect(await candidateDisc(invite.token, { answers, revision: 1, submit: true })).toEqual({ done: true });
      const row = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: opportunity.id, submittedAt: { not: null } } });
      await db.recruitingAssessment.create({ data: { opportunityId: opportunity.id, disc: { profile: 'Histórico' } } });
      expect(row.results).toMatchObject({ D: 39, provider: 'local', analysis: { profile: 'D/I' } });
      const edit = { ...localDiscInterpretation({ D: 40, I: 30, S: 20, C: 10 }), detail: 'Texto revisado pela recrutadora.' };
      await expect(editDiscInterpretation({ ...ctx, orgId: other.id }, row.id, row.revision, edit)).rejects.toThrow();
      await editDiscInterpretation(ctx, row.id, row.revision, edit);
      await expect(editDiscInterpretation(ctx, row.id, row.revision, edit)).rejects.toThrow();
      await expect(reviewDisc({ ...ctx, orgId: other.id }, row.id)).rejects.toThrow('indisponível');
      await reviewDisc(ctx, row.id);
      await reviewDisc(ctx, row.id);
      expect(await db.event.count({ where: { orgId: org.id, verb: 'disc.reviewed', subjectId: opportunity.id } })).toBe(1);
      expect((await db.recruitingAssessment.findUniqueOrThrow({ where: { opportunityId: opportunity.id } })).disc).toEqual({ profile: 'Histórico' });
      expect((await db.nativeDisc.findUniqueOrThrow({ where: { id: row.id } })).results).toMatchObject({ D: 39, provider: 'manual', analysis: { detail: 'Texto revisado pela recrutadora.' } });
      expect(await db.event.count({ where: { orgId: org.id, verb: 'disc.submitted' } })).toBe(1);
      const inconclusive = await createDiscInvite(ctx, extra.id, 7, true);
      expect(await candidateDisc(inconclusive.token, { answers: repeated, revision: 0, submit: true })).toEqual({ inconclusive: true });
      expect(await candidateDisc(inconclusive.token)).toEqual({ inconclusive: true });
      const attempt = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: extra.id } });
      expect(attempt.results).toEqual({ quality: 'inconclusive' });
      expect(attempt.answers).toEqual(repeated);
      await expect(prepareDisc(ctx, attempt.id)).rejects.toThrow('indisponível');
      await reviewDisc(ctx, attempt.id);
      expect(await db.nativeDisc.findUniqueOrThrow({ where: { id: attempt.id } })).toMatchObject({
        reviewedAt: null, results: { quality: 'inconclusive', qualityReviewed: true },
      });
      const simulation = await createDiscInvite(ctx, extra.id, 7, true);
      expect(await candidateDisc(simulation.token, { answers, revision: 0, submit: true })).toEqual({ done: true });
      const simulated = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: extra.id, id: { not: attempt.id } } });
      await reviewDisc(ctx, simulated.id);
      expect(await db.recruitingAssessment.findUnique({ where: { opportunityId: extra.id } })).toBeNull();
      const expiring = await createDiscInvite(ctx, opportunity.id, 1, true);
      await db.nativeDisc.updateMany({ where: { opportunityId: opportunity.id, submittedAt: null }, data: { expiresAt: new Date(0) } });
      expect(await candidateDisc(expiring.token)).toBeNull();
    } finally { vi.unstubAllEnvs(); }
  });
  it('sinaliza uma tentativa autorizada para revisão, rejeita divergência de versão e preserva a tentativa', async () => {
    const { org, stages, admin } = await createOrg();
    const posting = await db.posting.create({ data: { orgId: org.id, title: 'Vaga fictícia', slug: 'disc-sinalizado' } });
    const { opportunity } = await candidate(org.id, stages, [[0, 0]], { postingId: posting.id, emails: ['teste@example.invalid'] });
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    vi.stubEnv('RGA_WORKSPACE_ID', org.id);
    vi.stubEnv('RGA_DISC_APPROVED_KEY', JSON.stringify(authorizedFixture));
    try {
      const invite = await createDiscInvite(ctx, opportunity.id, 7, false);
      expect(await candidateDisc(invite.token, { answers: repeated, revision: 0, submit: true })).toEqual({ done: true });
      const row = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: opportunity.id } });
      expect(row.results).toMatchObject({ quality: 'attention', D: 40, aiPending: false });
      await expect(prepareDisc(ctx, row.id)).rejects.toThrow('indisponível');
      await reviewDisc(ctx, row.id);
      expect(await db.event.findFirst({ where: { orgId: org.id, verb: 'disc.reviewed' } }))
        .toMatchObject({ payload: { assessmentId: row.id, qualityReviewed: true } });
      vi.stubEnv('RGA_DISC_APPROVED_KEY', JSON.stringify({ ...authorizedFixture, licenseReference: 'Outra licença fictícia' }));
      await expect(createDiscInvite(ctx, opportunity.id, 7, false)).rejects.toThrow('nova versão aprovada');
      expect(await db.nativeDisc.count({ where: { opportunityId: opportunity.id } })).toBe(1);
    } finally { vi.unstubAllEnvs(); }
  });

  it('tenta o próximo provedor autorizado e registra apenas metadados e interpretação validada', async () => {
    const { org, stages, admin } = await createOrg();
    const posting = await db.posting.create({ data: { orgId: org.id, title: 'Vaga de teste IA', slug: 'disc-teste-ia' } });
    const { opportunity } = await candidate(org.id, stages, [[0, 0]], { postingId: posting.id, name: 'Nome fictício omitido' });
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'TEAM_MEMBER' };
    vi.stubEnv('RGA_WORKSPACE_ID', org.id);
    vi.stubEnv('RGA_DISC_APPROVED_KEY', JSON.stringify(authorizedFixture));
    vi.stubEnv('RGA_ALLOW_EXTERNAL_AI', 'true');
    vi.stubEnv('RGA_DISC_AI_PROVIDERS', 'groq,openai');
    vi.stubEnv('RGA_DISC_AI_DAILY_LIMIT', '2');
    vi.stubEnv('RGA_DISC_AI_MONTHLY_LIMIT', '2');
    for (const provider of ['GROQ', 'OPENAI']) {
      vi.stubEnv('RGA_DISC_' + provider + '_TOKEN', 'segredo-fictício');
      vi.stubEnv('RGA_DISC_' + provider + '_MODEL', 'modelo-fictício');
    }
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('', { status: 429 })).mockResolvedValueOnce(Response.json({
      choices: [{ message: { content: JSON.stringify(localDiscInterpretation({ D: 40, I: 30, S: 20, C: 10 })) } }], usage: { total_tokens: 200 },
    }));
    vi.stubGlobal('fetch', fetcher);
    try {
      for (let i = 0; i < 2; i++) {
        const { token } = await createDiscInvite(ctx, opportunity.id, 7, false);
        await candidateDisc(token, { answers, revision: 0, submit: true });
        const row = await db.nativeDisc.findFirstOrThrow({ where: { opportunityId: opportunity.id, reviewedAt: null } });
        await prepareDisc(ctx, row.id);
      await reviewDisc(ctx, row.id);
        const saved = await db.nativeDisc.findUniqueOrThrow({ where: { id: row.id } });
        expect(saved.results).toMatchObject(i === 0 ? { provider: 'openai', model: 'modelo-fictício', tokens: 200 } : { provider: 'openai', model: 'modelo-fictício', tokens: 0, cached: true });
      }
      expect(fetcher).toHaveBeenCalledTimes(2);
      expect(fetcher.mock.calls[0][1].body).not.toContain('Nome fictício omitido');
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
  });

});
