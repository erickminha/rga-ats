import { afterEach, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { RGA_IMPORT_PROVIDER, TALENT_SOURCE } from '@/lib/rga-import';
import { prepareTalentRows, sheetCvStatus } from '@/lib/rga-sheet-cv';
import { planSheetCv, syncSheetCv } from '@/server/imports/rga-sheet-cv';
import { getTalentCvText, getTalentSummary } from '@/server/talent-summary';
import { recordTalentPreference } from '@/server/talent-profile';
import { createOrg } from './fixtures';
import { hasDb } from './setup';

afterEach(() => vi.unstubAllEnvs());

const file = 'arquivo-drive-ficticio-1';
const raw = ' Talento sintético\r\nExperiência: inventário e conferência.\n\nFormação técnica. \n';

it('valida células de OCR e recupera ID ausente só por arquivo único autorizado', () => {
  expect(sheetCvStatus(raw)).toBe('valid');
  expect(sheetCvStatus(' \n')).toBe('empty_cv');
  for (const error of ['ERRO: extração', 'Falha no OCR: indisponível', '#REF!', 'texto\0', 'x'.repeat(50_001)]) {
    expect(sheetCvStatus(error)).toBe('invalid_cv');
  }
  const header = ['ID Origem', 'Upload de Currículo', 'Ao enviar este formulário, autorizo a RGA Consultoria de RH'];
  const row = ['', 'https://drive.google.com/open?id=' + file, 'Li as informações acima e concordo'];
  expect(prepareTalentRows([header, row], [{ origin: 'conhecido', file }], () => '')[1][0]).toBe('conhecido');
  expect(prepareTalentRows([header, row, row], [{ origin: 'conhecido', file }], () => '')[1][0]).toBe('');
});

it.skipIf(!hasDb)('concilia o Texto CV integral com vínculo exato, hash, autorização e isolamento', async () => {
  const { org, admin } = await createOrg();
  const other = await createOrg();
  vi.stubEnv('RGA_TALENT_SYNC_ORG_ID', org.id);
  const ctx = { userId: admin.id, orgId: org.id, accessRole: 'ADMIN' };
  const person = await db.contact.create({ data: { orgId: org.id, name: 'Pessoa sintética' } });
  await db.importRef.create({ data: { orgId: org.id, provider: RGA_IMPORT_PROVIDER, kind: 'contact', internalId: person.id,
    externalId: TALENT_SOURCE + ':id:id-1', snapshot: { resumeDriveFileId: file }, created: false } });
  const row = { line: 2, origin: 'id-1', file, text: raw };
  await expect(planSheetCv({ ...ctx, orgId: other.org.id }, [row])).rejects.toThrow('Integração indisponível');
  expect((await planSheetCv(ctx, [{ ...row, origin: 'outro' }])).issues).toEqual([{ row: 2, reason: 'conflicting_drive_link' }]);
  expect((await planSheetCv(ctx, [row])).issues).toEqual([{ row: 2, reason: 'no_applicable_consent' }]);
  await recordTalentPreference(ctx, person.id, true);
  await db.talentSummary.create({ data: { orgId: org.id, contactId: person.id, reviewedText: 'Histórico preservado.', requestedHash: 'historico' } });
  const run = (text: string) => db.$transaction(tx => syncSheetCv(ctx, [{ ...row, text }], tx));
  expect(await run(raw)).toMatchObject({ imported: 1 });
  const { updatedAt } = await db.talentCvText.findUniqueOrThrow({ where: { contactId: person.id } });
  expect(await run(raw)).toMatchObject({ imported: 0 });
  expect(await run('ERRO: falha')).toMatchObject({ imported: 0, issues: [{ row: 2, reason: 'invalid_cv' }] });
  expect(await run('')).toMatchObject({ imported: 0, issues: [{ row: 2, reason: 'empty_cv' }] });
  expect(await db.talentCvText.findUniqueOrThrow({ where: { contactId: person.id } })).toMatchObject({ updatedAt, text: raw });
  expect(await getTalentCvText({ ...ctx, orgId: other.org.id }, person.id)).toBeNull();
  expect(await run(raw + 'Novo treinamento.')).toMatchObject({ imported: 1 });
  expect(await getTalentCvText(ctx, person.id)).toBe(raw + 'Novo treinamento.');
  expect(await getTalentSummary(ctx, person.id)).toMatchObject({ reviewedText: 'Histórico preservado.' });
  await recordTalentPreference(ctx, person.id, false);
  expect(await getTalentCvText(ctx, person.id)).toBeNull();
  expect(await run(raw)).toMatchObject({ imported: 0, issues: [{ row: 2, reason: 'no_applicable_consent' }] });
});
