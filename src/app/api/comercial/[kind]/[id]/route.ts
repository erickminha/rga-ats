import { db } from '@/lib/db';
import { getSessionContext } from '@/lib/session';
import { commercialAccess, orgContract } from '@/server/commercial/common';
import { proposalPdf } from '@/server/commercial/documents';
import { fileResponseHeaders, openStoredFile, StoredFileMissingError } from '@/server/storage';

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx) return new Response(null, { status: 401 });
  const { kind, id } = await params;
  const access = await commercialAccess(ctx);
  const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  if (kind === 'proposta' && access.commercial) {
    const proposal = await db.commercialProposal.findFirst({ where: { id, deal: { orgId: ctx.orgId } } });
    if (!proposal) return missing();
    const org = await db.organization.findUniqueOrThrow({ where: { id: ctx.orgId }, select: { name: true } });
    const document = await proposalPdf(proposal, org.name);
    return new Response(new Uint8Array(document.data), {
      headers: { ...fileResponseHeaders({ ...document, mime: 'application/pdf' }, 'private, no-store'),
        'Content-Disposition': 'attachment; filename="' + document.filename + '"' },
    });
  }
  if (kind !== 'contrato' && kind !== 'nota') return missing();
  if (kind === 'contrato' ? !access.commercial : !access.finance) return missing();
  const file = await db.storedFile.findFirst({
    where: { orgId: ctx.orgId, deletePendingAt: null,
      ...(kind === 'contrato' ? { commercialContract: { id, ...orgContract(ctx.orgId) } }
        : { commercialInvoice: { id, contract: orgContract(ctx.orgId) } }),
    },
    select: { key: true, mime: true, filename: true, size: true },
  });
  if (!file) return missing();
  try {
    const headers = fileResponseHeaders(file, 'private, no-store');
    return new Response(await openStoredFile(file.key), {
      headers: { ...headers, 'Content-Disposition': headers['Content-Disposition'].replace(/^inline/, 'attachment'),
        'Content-Length': String(file.size) },
    });
  } catch (error) {
    if (error instanceof StoredFileMissingError) return missing();
    throw error;
  }
}
