import { makeRgaOpinionDocx, makeRgaOpinionPdf, readOpinionReference } from '@/server/rga-opinion-document';
import { isRgaOpinionLayout, rgaOpinionLayout } from '@/lib/professional-opinion';
import { getSessionContext, canManageRecruiting } from '@/lib/session';
import { db } from '@/lib/db';
import { makeOpinionPdf, orgOpinionBrand, pdfResponse, textRecord } from '@/server/opinion-pdf';

function docxResponse(bytes: Uint8Array, derived = false) {
  return new Response(Buffer.from(bytes), { headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': derived ? 'attachment; filename="parecer-copia-editavel.docx"' : 'attachment; filename="parecer-profissional.docx"',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
  } });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string; version: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx || !canManageRecruiting(ctx)) return new Response(null, { status: ctx ? 404 : 401 });
  const { id, version: raw } = await params;
  const query = new URL(request.url).searchParams;
  const docx = query.get('format') === 'docx';
  if (raw === 'preview') {
    const [row, brand] = await Promise.all([
      db.opportunity.findFirst({ where: { id, orgId: ctx.orgId, contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false } },
        select: { contactId: true, contact: { select: { name: true } }, posting: { select: { orgId: true, title: true, clientCompany: { select: { orgId: true, name: true } } } },
          recruitingAssessment: { select: { opinion: true, opinionDraftAt: true, opinionAuthorId: true } } } }),
      orgOpinionBrand(ctx.orgId),
    ]);
    if (!row?.recruitingAssessment?.opinionDraftAt || !brand) return new Response(null, { status: 404 });
    const author = await db.user.findFirst({ where: { orgId: ctx.orgId, id: row.recruitingAssessment.opinionAuthorId ?? '' }, select: { name: true } });
    const posting = row.posting?.orgId === ctx.orgId ? row.posting : null;
    const document = { metadata: { candidate: row.contact.name, posting: posting?.title ?? '', client: posting?.clientCompany?.orgId === ctx.orgId ? posting.clientCompany.name : '', author: author?.name ?? '', organization: brand.name },
      content: textRecord(row.recruitingAssessment.opinion), issuedAt: row.recruitingAssessment.opinionDraftAt, version: 0, layoutVersion: rgaOpinionLayout, draft: true, color: brand.color, logo: brand.logo };
    if (brand.rga) {
      const referenceImage = await readOpinionReference(ctx.orgId, row.contactId, document.content._referenceImage);
      if (docx) return docxResponse(await makeRgaOpinionDocx({ ...document, referenceImage, draftBinding: id + ':' + document.issuedAt.toISOString() }));
      return pdfResponse(await makeRgaOpinionPdf({ ...document, referenceImage }), query.has('download'));
    }
    return docx ? new Response(null, { status: 404 }) : pdfResponse(await makeOpinionPdf(document), query.has('download'));
  }
  const version = Number(raw);
  if (!/^\d{1,8}$/.test(raw) || version < 1) return new Response(null, { status: 404 });
  const [issued, brand] = await Promise.all([
    db.professionalOpinionVersion.findFirst({
      where: { opportunityId: id, version, assessment: { opportunity: { orgId: ctx.orgId,
        contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false } } } },
      include: { assessment: { select: { opportunity: { select: {
        contactId: true,
        contact: { select: { name: true } }, posting: { select: { orgId: true, title: true,
          clientCompany: { select: { orgId: true, name: true } } } },
      } } } } },
    }),
    orgOpinionBrand(ctx.orgId),
  ]);
  if (!issued || !brand) return new Response(null, { status: 404 });
  const author = issued.authorId ? await db.user.findFirst({
    where: { orgId: ctx.orgId, id: issued.authorId }, select: { name: true },
  }) : null;
  const { contactId, contact, posting } = issued.assessment.opportunity;
  const ownPosting = posting?.orgId === ctx.orgId ? posting : null;
  const content = textRecord(issued.content);
  const document = { metadata: { candidate: content._candidate ?? contact.name, posting: content._posting ?? ownPosting?.title ?? '',
    client: content._client ?? (ownPosting?.clientCompany?.orgId === ctx.orgId ? ownPosting.clientCompany.name : ''),
    organization: content._organization || brand.name, author: content._author ?? author?.name ?? '' },
    content, issuedAt: issued.issuedAt, version, color: brand.color, logo: brand.logo, layoutVersion: content._layout };
  if (isRgaOpinionLayout(document.layoutVersion)) {
    const referenceImage = await readOpinionReference(ctx.orgId, contactId, content._referenceImage);
    if (docx) return docxResponse(await makeRgaOpinionDocx({ ...document, referenceImage }));
    return pdfResponse(await makeRgaOpinionPdf({ ...document, referenceImage }), query.has('download'));
  }
  if (docx) {
    if (!brand.rga) return new Response(null, { status: 404 });
    const referenceImage = await readOpinionReference(ctx.orgId, contactId, content._referenceImage);
    return docxResponse(await makeRgaOpinionDocx({ ...document, referenceImage, derived: true }), true);
  }
  return pdfResponse(await makeOpinionPdf(document), query.has('download'));
}
