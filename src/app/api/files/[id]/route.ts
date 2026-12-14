import { NextResponse } from 'next/server';
import { getSessionContext, canManageRecruiting } from '@/lib/session';
import { resumeAccess } from '@/server/interview-access';
import { db } from '@/lib/db';
import { presignedResumeUrl, fileResponseHeaders, openStoredFile, StoredFileMissingError } from '@/server/storage';

/** Org-scoped file download (resumes, attachments). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { id } = await params;
  const file = await db.storedFile.findFirst({
    where: { ...resumeAccess(ctx), id, deletePendingAt: null, AND: [
      { OR: [{ documentKind: null }, ...(canManageRecruiting(ctx) ? [{ admission: {
        orgId: ctx.orgId, cancelledAt: null, opportunity: { orgId: ctx.orgId, status: 'HIRED' as const, confidential: false,
          contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false } }
      } }] : [])] },
      { OR: [{ contactId: null }, { contact: { orgId: ctx.orgId, isAnonymized: false } }] },
      { OR: [
        { resumeVersion: false },
        { contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false, OR: [
          { consents: { none: { orgId: ctx.orgId, purpose: 'PROFILE_STORAGE' } } },
          { consents: { some: { orgId: ctx.orgId, purpose: 'PROFILE_STORAGE', withdrawnAt: null } } },
        ] } },
      ] },
    ] },
  });
  if (!file) return NextResponse.json({ error: 'not found' }, { status: 404 });

  // Embedded readers use fetch with redirect:error and do not need bucket CORS.
  const signed = new URL(_request.url).searchParams.has('stream') ? null : await presignedResumeUrl(file);
  if (signed) return new NextResponse(null, { status: 307, headers: {
    Location: signed, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
  } });

  let body: ReadableStream<Uint8Array>;
  try {
    body = await openStoredFile(file.key);
  } catch (err) {
    if (err instanceof StoredFileMissingError) return NextResponse.json({ error: 'not found' }, { status: 404 });
    throw err;
  }
  // Streamed, so files of any size download (Vercel caps buffered responses at 4.5 MB).
  return new NextResponse(body, {
    headers: { ...fileResponseHeaders(file, 'private, no-store'), 'Content-Length': String(file.size) },
  });
}
