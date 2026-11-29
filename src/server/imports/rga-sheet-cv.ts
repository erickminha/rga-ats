import { createHash } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { RGA_IMPORT_PROVIDER, TALENT_SOURCE } from '@/lib/rga-import';
import { sheetCvStatus, sheetResumeFileId } from '@/lib/rga-sheet-cv';
import { isAdmin, type SessionContext } from '@/lib/session';
import { summaryConsent } from '@/server/talent-summary';
import { lockIdentifiableContact } from '@/server/contact-lock';
import { actorOf, emitEvent } from '@/server/events';

const prefix = TALENT_SOURCE + ':id:';
export const cachedFile = (snapshot: Prisma.JsonValue) => {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return '';
  const file = snapshot.resumeDriveFileId;
  return typeof file === 'string' ? file : '';
};

export type CvSourceRow = { line: number; origin: string; file: string; text: string };
export type CvIssue = { row: number; reason: string };

export async function planSheetCv(ctx: SessionContext, rows: CvSourceRow[], client: Prisma.TransactionClient = db) {
  if (!isAdmin(ctx) || !ctx.userId || ctx.orgId !== process.env.RGA_TALENT_SYNC_ORG_ID) throw new Error('Integração indisponível.');
  const scope = { orgId: ctx.orgId, provider: RGA_IMPORT_PROVIDER, kind: 'contact', externalId: { startsWith: prefix } };
  const refs = await client.importRef.findMany({ where: scope, select: { externalId: true, internalId: true, snapshot: true } });
  const byOrigin = new Map(refs.map(ref => [ref.externalId.slice(prefix.length), ref]));
  const byFile = new Map<string, typeof refs>();
  const originCounts = new Map<string, number>();
  for (const ref of refs) {
    const name = cachedFile(ref.snapshot);
    if (name) byFile.set(name, [...(byFile.get(name) ?? []), ref]);
    originCounts.set(ref.internalId, (originCounts.get(ref.internalId) ?? 0) + 1);
  }
  const issues: CvIssue[] = [];
  const reject = (row: CvSourceRow, reason: string) => { issues.push({ row: row.line, reason }); return []; };
  const candidates = rows.flatMap(row => {
    if (!row.file) return reject(row, 'missing_drive_link');
    const links = byFile.get(row.file) ?? [];
    const ref = row.origin ? byOrigin.get(row.origin) : links[0];
    if (!ref) return reject(row, links.length ? 'conflicting_drive_link' : 'missing_contact');
    if (links.length !== 1 || links[0].externalId !== ref.externalId || originCounts.get(ref.internalId) !== 1) {
      return reject(row, 'unconfirmed_cv_link');
    }
    return [{ ...row, contactId: ref.internalId, externalId: ref.externalId }];
  });
  const people = await client.contact.findMany({
    where: { ...summaryConsent(ctx.orgId), id: { in: candidates.map(row => row.contactId) } },
    select: { id: true, talentCvText: { select: { orgId: true, inputHash: true } } },
  });
  const eligible = new Map(people.map(person => [person.id, person.talentCvText]));
  const pending = candidates.flatMap(row => {
    if (!eligible.has(row.contactId)) return reject(row, 'no_applicable_consent');
    const status = sheetCvStatus(row.text);
    if (status !== 'valid') return reject(row, status);
    const hash = createHash('sha256').update(JSON.stringify(['rga-sheet-cv-v1', row.file, row.text])).digest('hex');
    const previous = eligible.get(row.contactId);
    if (previous && previous.orgId !== ctx.orgId) return reject(row, 'unconfirmed_cv_link');
    return previous?.inputHash === hash ? [] : [{ ...row, hash }];
  });
  return { issues, pending };
}

export async function syncSheetCv(ctx: SessionContext, rows: CvSourceRow[], tx: Prisma.TransactionClient) {
  const { issues, pending } = await planSheetCv(ctx, rows, tx);
  let imported = 0;
  for (const row of pending.slice(0, 100)) {
    if (!await lockIdentifiableContact(tx, ctx.orgId, row.contactId) ||
        !await tx.contact.findFirst({ where: { ...summaryConsent(ctx.orgId), id: row.contactId }, select: { id: true } })) {
      issues.push({ row: row.line, reason: 'no_applicable_consent' });
      continue;
    }
    const ref = await tx.importRef.findUnique({
      where: { orgId_provider_kind_externalId: { orgId: ctx.orgId, provider: RGA_IMPORT_PROVIDER, kind: 'contact', externalId: row.externalId } },
      select: { internalId: true, snapshot: true },
    });
    if (!ref || ref.internalId !== row.contactId || cachedFile(ref.snapshot) !== row.file) {
      issues.push({ row: row.line, reason: 'unconfirmed_cv_link' });
      continue;
    }
    const existing = await tx.talentCvText.findUnique({ where: { contactId: row.contactId }, select: { orgId: true, inputHash: true } });
    if (existing && existing.orgId !== ctx.orgId) {
      issues.push({ row: row.line, reason: 'unconfirmed_cv_link' });
      continue;
    }
    if (existing?.inputHash === row.hash) continue;
    const data = { text: row.text, inputHash: row.hash };
    await tx.talentCvText.upsert({ where: { contactId: row.contactId },
      create: { ...data, contactId: row.contactId, orgId: ctx.orgId }, update: data });
    await emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb: 'talent_cv.imported', subjectType: 'contact',
      subjectId: row.contactId, payload: { source: 'sheets', field: 'Texto CV', inputHash: row.hash, tokens: 0 } });
    imported++;
  }
  return { imported, issues, remaining: Math.max(0, pending.length - 100) };
}

export function cvSourceRow(row: string[], columns: { origin: number; file: number; cv: number }, line: number): CvSourceRow {
  return { line, origin: row[columns.origin]?.trim() ?? '', file: sheetResumeFileId(row[columns.file] ?? ''), text: row[columns.cv] ?? '' };
}
