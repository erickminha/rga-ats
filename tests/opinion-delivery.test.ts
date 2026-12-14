import { processGoogleMirror } from '@/server/google-mirror';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasDb } from './setup';
import { createOrg } from './fixtures';
import { db } from '@/lib/db';
import { interviewProfile } from '@/lib/interview-profile';
import { generateOpinion } from '@/server/opinion-generation';
import { saveRecruitingAssessment } from '@/server/recruiting-assessment';
import { publishOpinion } from '@/server/opinion-publication';
import { acceptSharedOpinion, readShortlistShare, resolveShare, revokeRecruitingShares } from '@/server/share-links';

vi.mock('@/server/imports/rga-google-source', () => ({ readGoogleToken: async () => 'test' }));

it('combina o currículo com correções, inclusive campos apagados', () => {
  const parsed = {
    age: 31,
    education: [{ degree: 'Engenharia', school: 'Escola' }],
    experience: [{ title: 'Analista', company: 'Empresa' }],
  };
  expect(
    interviewProfile(parsed, null, 'Bairro: Centro\nEstado civil: Casado\nCNH: AB', { neighborhood: 'Sul', age: '' }),
  ).toMatchObject({
    age: '',
    neighborhood: 'Sul',
    maritalStatus: 'Casado',
    cnh: 'AB',
    education: 'Engenharia · Escola',
    history: 'Analista · Empresa',
  });
});

describe.skipIf(!hasDb)('parecer da entrevista ao aceite', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it('protege revisões, repete o upload sem duplicar e vincula o aceite ao PDF vigente', async () => {
    const { org, admin, stages } = await createOrg(['Inscritos', 'Triagem', 'Parecer', 'Contratação']);
    const orgId = org.id;
    const ctx = { orgId, userId: admin.id, accessRole: 'ADMIN' };
    const client = await db.clientCompany.create({ data: { orgId, name: 'Cliente' } });
    const posting = await db.posting.create({
      data: { orgId, title: 'Analista', slug: 'analista', state: 'PUBLISHED', clientCompanyId: client.id },
    });
    const contact = await db.contact.create({ data: { orgId, name: 'Pessoa Teste', headline: 'Analista' } });
    const { id } = await db.opportunity.create({
      data: { orgId, contactId: contact.id, postingId: posting.id, stageId: stages[2].id },
    });
    vi.stubEnv('RGA_WORKSPACE_ID', orgId);
    vi.stubEnv('AUTH_URL', 'https://ats.example.test');
    vi.stubEnv('AI_PROVIDER', 'mock');
    vi.stubEnv('RGA_OPINION_GOOGLE_SERVICE_ACCOUNT', 'test');
    vi.stubEnv(
      'RGA_OPINION_DRIVE_FOLDERS',
      JSON.stringify({ [orgId]: { [posting.id]: { clientId: client.id, folderId: 'folder00123' } } }),
    );
    await db.recruitingAssessment.create({
      data: {
        opportunityId: id,
        competencyInterview: {
          profile: { notes: 'Descreveu processos', education: 'Engenharia', history: 'Projetos' },
          completed: true,
          justification: 'Entrevista registrada',
          recommendation: 'YES',
          questions: [],
          scale: [],
          answers: [],
          requirements: [],
        },
        disc: {
          complete: true,
          profile: 'I-S',
          I: '32',
          strengths: 'Comunicação;Iniciativa;Organização;Outro',
          development: 'Prazos',
        },
      },
    });
    await expect(generateOpinion({ ...ctx, orgId: 'outro' }, id)).rejects.toThrow();
    const generated = await generateOpinion(ctx, id);
    expect(generated.fields.interview).toContain('Descreveu processos');
    expect(generated.fields.behavior).toContain('I 32');
    expect(generated.fields.strengths.split('\n')).toHaveLength(3);
    const data = new FormData();
    for (const [k, v] of Object.entries(generated.fields)) data.set(k, v);
    data.set('opinionRevision', '');
    const first = await saveRecruitingAssessment(ctx, id, 'opinion', data);
    await expect(saveRecruitingAssessment(ctx, id, 'opinion', data)).rejects.toThrow(/Atualize/);
    data.set('opinionRevision', first.revision);
    data.set('intent', 'finalize');
    data.set('reviewConfirmed', 'on');
    const issued = await saveRecruitingAssessment(ctx, id, 'opinion', data);
    let metadata: { id: string; parents: string[]; appProperties: unknown; name: string } | undefined;
    let reservations = 0;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (url.includes('generateIds')) {
        reservations++;
        return Response.json({ ids: ['document00123'] });
      }
      if (url.includes('upload/drive')) {
        if (metadata) return new Response(null, { status: 409 });
        metadata = JSON.parse(String(init.body).split('\r\n')[3]);
        throw new Error('resposta perdida');
      }
      return Response.json(metadata);
    });
    const token = new URL(await publishOpinion(ctx, id, 1, issued.revision)).hash.slice(1);
    expect(reservations).toBe(0);
    expect(await processGoogleMirror(orgId)).toMatchObject({ retry: 1 });
    await db.googleMirror.updateMany({where:{orgId,kind:'Opinion'},data:{dueAt:new Date(0)}});
    expect(await processGoogleMirror(orgId)).toMatchObject({ done: 1 });
    expect(await processGoogleMirror(orgId)).toMatchObject({ done: 0 });
    expect(metadata).toMatchObject({ name: 'Parecer - Pessoa Teste.pdf', parents: ['folder00123'] });
    expect(reservations).toBe(1);
    const detail = await readShortlistShare((await resolveShare(token))!);
    expect(detail?.finalists[0].opinionPdf?.content).not.toHaveProperty('interview');
    expect(await acceptSharedOpinion(token, id, 2)).toBe(false);
    expect(await acceptSharedOpinion(token, id, 1)).toBe(true);
    expect(await acceptSharedOpinion(token, id, 1)).toBe(true);
    data.set('opinionRevision', issued.revision);
    await saveRecruitingAssessment(ctx, id, 'opinion', data);
    expect(await acceptSharedOpinion(token, id, 1)).toBe(false);
    await revokeRecruitingShares(ctx, 'shortlist', posting.id);
    expect(await resolveShare(token)).toBeNull();
  });
});
