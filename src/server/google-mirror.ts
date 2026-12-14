import type { GoogleMirror } from '@prisma/client';
import { db } from '@/lib/db';
import { readGoogleToken } from './imports/rga-google-source';
import { mirrorOpinion } from './opinion-publication';

const maxAttempts = 6;

// The worksheet belongs exclusively to this tenant. Allocate once, before I/O.
// A timeout after an accepted PUT simply overwrites the same range on retry.
async function writeSheet(job: GoogleMirror, sheet: string, token: string) {
  const { orgId, key, sourceId: id } = job;
  const contact = { orgId, isAnonymized: false, retentionHold: false };
  const opportunity = { orgId, confidential: false, contact, stage: { orgId } };
  let fields: string[] = [];
  if (job.kind === 'Contact') {
    const row = await db.contact.findFirst({
      where: { id, ...contact, opportunities: { none: { orgId, confidential: true } } },
      select: { name: true, headline: true, location: true },
    });
    if (row) fields = [row.name, row.headline ?? '', row.location ?? ''];
  } else if (job.kind === 'Opportunity') {
    const row = await db.opportunity.findFirst({
      where: { id, ...opportunity, OR: [{ postingId: null }, { posting: { orgId } }] },
      select: {
        contactId: true,
        postingId: true,
        stage: { select: { name: true } },
        status: true,
        stageChangedAt: true,
      },
    });
    if (row)
      fields = [row.contactId, row.postingId ?? '', row.stage.name, row.status, row.stageChangedAt.toISOString()];
  } else if (job.kind === 'Transition') {
    const row = await db.stageTransition.findFirst({
      where: { id, opportunity, toStage: { orgId }, OR: [{ fromStageId: null }, { fromStage: { orgId } }] },
      select: {
        opportunityId: true,
        fromStage: { select: { name: true } },
        toStage: { select: { name: true } },
        occurredAt: true,
      },
    });
    if (row) fields = [row.opportunityId, row.fromStage?.name ?? '', row.toStage.name, row.occurredAt.toISOString()];
  } else throw new Error('Tipo inválido.');
  if (!fields.length && !job.sheetRow) return;
  const rowNumber =
    job.sheetRow ??
    (await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${orgId}),hashtext('rga-mirror'))`;
      const last = await tx.googleMirror.aggregate({ where: { orgId }, _max: { sheetRow: true } });
      const next = (last._max.sheetRow ?? 1) + 1;
      await tx.googleMirror.update({
        where: { orgId_key: { orgId, key }, sheetRow: null, status: 'RUNNING', dueAt: job.dueAt },
        data: { sheetRow: next },
      });
      return next;
    }));
  const range = 'ATS!A' + rowNumber + ':F' + rowNumber;
  const values = fields.length ? [key, ...fields] : [];
  while (values.length < 6) values.push('');
  const response = await fetch(
    'https://sheets.googleapis.com/v4/spreadsheets/' +
      sheet +
      '/values/' +
      encodeURIComponent(range) +
      '?valueInputOption=RAW',
    {
      method: 'PUT',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ range, majorDimension: 'ROWS', values: [values] }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!response.ok) throw new Error('Falha no espelho.');
}

export async function processGoogleMirror(orgId: string, opinionKey?: string) {
  if (!orgId) throw new Error('Organização obrigatória.');
  if (orgId !== process.env.RGA_WORKSPACE_ID?.trim()) throw new Error('Organização indisponível.');
  const sheet = process.env.RGA_MIRROR_SHEET_ID;
  const kinds =
    sheet && /^[\w-]{10,180}$/.test(sheet) ? ['Opinion', 'Contact', 'Opportunity', 'Transition'] : ['Opinion'];
  const ready = {
    orgId,
    ...(opinionKey ? { key: opinionKey } : {}),
    kind: { in: kinds },
    status: { in: ['PENDING', 'RETRY', 'RUNNING'] },
    dueAt: { lte: new Date() },
  };
  const jobs = await db.googleMirror.findMany({ where: ready, orderBy: [{ dueAt: 'asc' }, { key: 'asc' }], take: 12 });
  let token: string | undefined;
  const start = Date.now();
  const counts = { done: 0, retry: 0, failed: 0 };
  for (const job of jobs) {
    if (Date.now() - start > 100000) break;
    const { key, generation } = job;
    const dueAt = new Date(Date.now() + 180000);
    const claim = await db.googleMirror.updateMany({
      where: { ...ready, key, generation, dueAt: job.dueAt },
      data: { status: 'RUNNING', dueAt },
    });
    if (!claim.count) continue;
    const fence = { orgId, key, dueAt, status: 'RUNNING' };
    let status = 'DONE';
    let attempts = job.attempts;
    try {
      if (job.kind === 'Opinion') await mirrorOpinion(orgId, job.sourceId, job.version!, job.revision!);
      else {
        token ??= await readGoogleToken('https://www.googleapis.com/auth/spreadsheets');
        await writeSheet({ ...job, dueAt }, sheet!, token);
      }
      counts.done++;
    } catch {
      attempts++;
      status = attempts >= maxAttempts ? 'FAILED' : 'RETRY';
      if (status === 'FAILED') counts.failed++;
      else counts.retry++;
    }
    const finished = await db.googleMirror.updateMany({
      where: { ...fence, generation },
      data: { status, attempts, dueAt: new Date(Date.now() + Math.min(3600, 10 * 2 ** attempts) * 1000) },
    });
    if (!finished.count)
      await db.googleMirror.updateMany({
        where: { ...fence, generation: { gt: generation } },
        data: { status: 'PENDING', attempts: 0, dueAt: new Date() },
      });
  }
  return counts;
}
