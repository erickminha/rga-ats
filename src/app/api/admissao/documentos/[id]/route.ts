import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionContext, isAdmin } from '@/lib/session';
import { admissionScope } from '@/server/admission';
import { fileResponseHeaders, openStoredFile, StoredFileMissingError } from '@/server/storage';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx?.userId || !isAdmin(ctx)) return new Response(null, { status: 404 });
  const { id } = await params;
  const doc = await db.admissionDocument.findFirst({
    where: { id, admission: admissionScope(ctx.orgId),
      file: { orgId: ctx.orgId, deletePendingAt: null, contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false } } },
    include: { file: true },
  });
  if (!doc?.file) return new Response(null, { status: 404 });
  try {
    return new NextResponse(await openStoredFile(doc.file.key), {
      headers: { ...fileResponseHeaders(doc.file, 'private, no-store'), 'Content-Length': String(doc.file.size),
        'Content-Disposition': 'attachment; filename="documento-admissional.pdf"' },
    });
  } catch (error) {
    if (error instanceof StoredFileMissingError) return new Response(null, { status: 404 });
    throw error;
  }
}
