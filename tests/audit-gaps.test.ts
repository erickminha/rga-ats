import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { hasDb } from './setup';
import { candidate, createOrg } from './fixtures';
import { db } from '@/lib/db';
import { importContactRows } from '@/server/contacts';
import { askProfessionalProfiles } from '@/server/rga-assistant';
import { workflowAnswer } from '@/server/disc-operations';
import { processGoogleMirror } from '@/server/google-mirror';
import { createCandidate } from '@/server/opportunities';
import { sendDiscEmail } from '@/server/email';
import { POST } from '@/app/api/email/resend/route';
import { presignedResumeUrl, validateBucketResume } from '@/server/storage';
vi.mock('@/server/imports/rga-google-source', () => ({ readGoogleToken: async () => 'fake' }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
function bucket() {
  for (const [name, value] of Object.entries({
    ENDPOINT: 'https://example.invalid',
    BUCKET: 'private',
    ACCESS_KEY_ID: 'mock',
    SECRET_ACCESS_KEY: 'secret',
  }))
    vi.stubEnv('S3_' + name, value);
}
function groq() {
  for (const [name, value] of Object.entries({
    ALLOW_EXTERNAL_AI: 'true',
    PROVIDER: 'groq',
    MODEL: 'openai/gpt-oss-20b',
    TOKEN: 'mock',
  }))
    vi.stubEnv('RGA_ASSISTANT_' + name, value);
}
const answer = (data: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(data) } }] });

it('presigns only private tenant keys for 120s and rejects spoofed or oversized PDFs', async () => {
  bucket();
  const file = { orgId: 'tenant', key: 'tenant/curriculo', size: 1000, resumeVersion: true, mime: 'application/pdf' };
  const url = new URL((await presignedResumeUrl(file))!);
  expect(url.searchParams.get('X-Amz-Expires')).toBe('120');
  expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[a-f0-9]{64}$/);
  expect(await presignedResumeUrl({ ...file, orgId: 'other' })).toBeNull();
  expect(() => validateBucketResume(Buffer.from('texto'), file.mime)).toThrow();
  expect(() => validateBucketResume(Buffer.alloc(5242881), file.mime)).toThrow();
});

async function setup() {
  const { org, stages, admin } = await createOrg(['Candidaturas', 'Triagem', 'Parecer', 'Contratação']);
  const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
  const job = await db.posting.create({
    data: { orgId: org.id, slug: 'mec', title: 'Mecânico Industrial', state: 'PUBLISHED' },
  });
  return { orgId: org.id, stages, ctx, job };
}

describe.skipIf(!hasDb)('Lacunas dos épicos 1 e 2', () => {
  it('deduplica CPF no lote e no banco e encontra o mesmo perfil por radical', async () => {
    const { ctx, orgId } = await setup();
    const header = ['name', 'cpf', 'headline'];
    const rows = [
      ['João', '123.456.789-09', 'Auxiliar'],
      ['Repetido', '12345678909', 'Outro'],
    ];
    expect(await importContactRows(ctx, header, rows, 1)).toMatchObject({ created: 1, skipped: 1 });
    expect(await importContactRows(ctx, header, rows, 1)).toMatchObject({ created: 0, skipped: 2 });
    const parallel = await Promise.all(
      [1, 2].map(() => importContactRows(ctx, header, [['Ana', '000.000.001-23', 'Operadora']], 1)),
    );
    expect(parallel.map((r) => r.created).sort()).toEqual([0, 1]);
    const other = await setup();
    expect(await importContactRows(other.ctx, header, rows, 1)).toMatchObject({ created: 1, skipped: 1 });
    const contact = await db.contact.findFirstOrThrow({ where: { orgId, headline: 'Auxiliar' } });
    await db.consentRecord.create({ data: { orgId, contactId: contact.id, purpose: 'PROFILE_STORAGE' } });
    for (const q of ['auxiliar', 'auxiliares'])
      expect((await askProfessionalProfiles(ctx, q)).sources.map((s) => s.contactId)).toEqual([contact.id]);
  });
  it('grava o currículo interpretado junto com a vaga e compensa falha do Groq', async () => {
    const { ctx, orgId, job, stages } = await setup();
    groq();
    bucket();
    const pdf = await PDFDocument.create();
    pdf.addPage().drawText('Maria Teste - Analista de dados - Excel e Power BI - Experiencia profissional');
    const data = Buffer.from(await pdf.save());
    const input = {
      name: 'Maria Teste',
      origin: 'SOURCED' as const,
      postingId: job.id,
      stageId: stages[0].id,
      resume: { data, filename: 'teste.pdf' },
    };
    const methods: string[] = [];
    let fail = false;
    vi.stubGlobal('fetch', async (url: Request | string, init?: RequestInit) => {
      if (typeof url === 'string' && url.includes('groq.com')) {
        const payload = JSON.parse(String(init?.body));
        expect(payload.response_format.type).toBe('json_schema');
        if (fail) return new Response(null, { status: 503 });
        return answer({ name: 'Maria Teste', headline: 'Analista de dados', skills: ['Excel'] });
      }
      methods.push(typeof url === 'string' ? String(init?.method) : url.method);
      return new Response(null, { status: 200 });
    });
    const opp = await createCandidate(ctx, input);
    expect(
      await db.storedFile.findFirst({ where: { orgId, id: opp.applicationResumeId!, contactId: opp.contactId } }),
    ).toMatchObject({ parseStatus: 'OK', parsed: { skills: ['Excel'] }, deletePendingAt: null });
    fail = true;
    await expect(createCandidate(ctx, input)).rejects.toThrow();
    expect(methods).toEqual(['PUT', 'PUT', 'DELETE']);
    expect(await db.storedFile.count({ where: { orgId } })).toBe(1);
    expect(await db.opportunity.count({ where: { orgId, postingId: job.id } })).toBe(1);
  });
  it('verifica Svix, rejeita adulteração e deduplica os eventos da oportunidade', async () => {
    const { ctx, orgId, stages, job } = await setup();
    const { opportunity } = await candidate(orgId, stages, [[0, 0]], { postingId: job.id });
    const key = Buffer.from('mock-webhook-key');
    vi.stubEnv('RESEND_WEBHOOK_SECRET', 'whsec_' + key.toString('base64'));
    vi.stubEnv('SMTP_URL', '');
    vi.stubEnv('RESEND_API_KEY', 'mock');
    vi.stubEnv('EMAIL_FROM', 'sender@example.test');
    vi.stubGlobal('fetch', async () => Response.json({ id: 'resend-id' }));
    await sendDiscEmail(ctx, opportunity.id, { toEmail: 'to@example.test', subject: 'DISC', body: 'private-link' });
    expect((await db.emailMessage.findFirstOrThrow({ where: { orgId, resendId: 'resend-id' } })).body).not.toContain(
      'private-link',
    );
    async function post(type: string, tamper = false, tenant = orgId, age = 0) {
      const body = JSON.stringify({
        type,
        data: { email_id: 'resend-id', tags: { ats_org: tenant } },
        created_at: new Date().toISOString(),
      });
      const t = String(Math.floor(Date.now() / 1000) - age);
      const hmac = createHmac('sha256', key)
        .update(type + '.' + t + '.' + body)
        .digest('base64');
      return POST(
        new Request('https://example.test/api/email/resend', {
          method: 'POST',
          body: body + (tamper ? ' ' : ''),
          headers: { 'svix-id': type, 'svix-timestamp': t, 'svix-signature': 'v1,' + hmac },
        }),
      );
    }
    expect((await post('email.opened', true)).status).toBe(401);
    expect((await post('email.opened', false, orgId, 400)).status).toBe(401);
    await post('email.opened', false, 'other');
    const verbs = ['email.delivered', 'email.opened', 'email.bounced', 'email.complained'];
    for (const verb of verbs) {
      expect((await post(verb)).status).toBe(204);
      await post(verb);
    }
    const events = await db.event.findMany({ where: { orgId, subjectId: opportunity.id, verb: { in: verbs } } });
    expect(events.map((e) => e.verb).sort()).toEqual(verbs.sort());
  });
  it('reescreve a mesma linha após falha e espelha o estágio atualizado', async () => {
    const { orgId, stages, job } = await setup();
    const { opportunity } = await candidate(orgId, stages, [[0, 0]], { postingId: job.id });
    vi.stubEnv('RGA_WORKSPACE_ID', orgId);
    vi.stubEnv('RGA_MIRROR_SHEET_ID', 'fictitiousSheetId');
    const writes: { range: string; values: string[][] }[] = [];
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      expect(init.method).toBe('PUT');
      writes.push(JSON.parse(String(init.body)));
      return new Response(null, { status: writes.length === 1 ? 503 : 200 });
    });
    expect((await processGoogleMirror(orgId)).retry).toBe(1);
    await db.googleMirror.updateMany({ where: { orgId, status: 'RETRY' }, data: { dueAt: new Date(0) } });
    await processGoogleMirror(orgId);
    expect(writes.at(-1)?.range).toBe(writes[0].range);
    await db.opportunity.update({ where: { orgId, id: opportunity.id }, data: { stageId: stages[1].id } });
    await Promise.all([processGoogleMirror(orgId), processGoogleMirror(orgId)]);
    const updates = writes.filter((w) => w.values[0][0] === 'Opportunity:' + opportunity.id);
    expect(updates).toHaveLength(2);
    expect(updates[0].range).toBe(updates[1].range);
    expect(updates[1].values[0]).toContain('Triagem');
  });
  it('combina título parcial, etapa, localização e inatividade sem aceitar filtros externos', async () => {
    const { orgId, ctx, stages, job } = await setup();
    groq();
    const { opportunity } = await candidate(orgId, stages, [[1, 0]], { postingId: job.id });
    await candidate(orgId, stages, [[0, 0]], { postingId: job.id });
    await db.contact.update({
      where: { orgId, id: opportunity.contactId },
      data: { location: 'São José', careerProfile: { state: 'SC' } },
    });
    const filters = {
      postingQuery: 'Mecanico',
      stageType: 'SCREEN',
      stageName: 'Triagem',
      city: 'Sao Jose',
      uf: 'SC',
      staleDays: 2,
      discStatus: null,
      interviewStatus: null,
      opinionPending: null,
      referencesPending: null,
    };
    const q = 'Triagem na vaga de Mecânico em São José SC sem movimentação há 2 dias';
    vi.stubGlobal('fetch', async () => answer(filters));
    const ask = () => workflowAnswer(ctx, q, async () => true);
    expect((await ask()).sources.map((s) => s.opportunityId)).toEqual([opportunity.id]);
    vi.stubGlobal('fetch', async () => answer({ ...filters, orgId: 'outra' }));
    expect((await ask()).sources).toEqual([]);
  });
});
