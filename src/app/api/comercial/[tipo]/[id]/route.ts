import { PDFDocument, PageSizes, StandardFonts, rgb } from 'pdf-lib';
import { db } from '@/lib/db';
import { getSessionContext, isAdmin } from '@/lib/session';
import { commercialBilling, displayBrl, type CommercialSnapshot } from '@/lib/commercial';

export async function GET(request: Request, { params }: { params: Promise<{ tipo: string; id: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx?.userId || !isAdmin(ctx)) return new Response(null, { status: 404 });
  const { tipo, id } = await params;
  const scope = { orgId: ctx.orgId, client: { orgId: ctx.orgId } };
  const version = Number(new URL(request.url).searchParams.get('versao'));
  const contract = tipo === 'contrato' ? await db.commercialContract.findFirst({
    where: { id, ...scope }, select: { number: true, signedOn: true, proposalVersion: true, snapshot: true },
  }) : null;
  const proposal = tipo === 'proposta' && Number.isSafeInteger(version) && version > 0 && version <= 2_147_483_647
    ? await db.commercialProposalVersion.findFirst({
      where: { proposalId: id, version, proposal: scope }, select: { proposalId: true, snapshot: true, issuedAt: true },
    }) : null;
  const stored = contract?.snapshot ?? proposal?.snapshot;
  if (!stored) return new Response(null, { status: 404 });
  const org = await db.organization.findUnique({ where: { id: ctx.orgId }, select: { name: true } });
  const terms = stored as unknown as CommercialSnapshot;
  const heading = contract ? 'Contrato comercial ' + contract.number : 'Proposta comercial ' + terms.proposalNumber + ' · versão ' + version;
  const date = (value: string) => value.split('-').reverse().join('/');
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const chars = new Set(regular.getCharacterSet());
  const [width, height] = PageSizes.A4;
  const margin = 48, textWidth = width - 2 * margin;
  let page = doc.addPage(PageSizes.A4), y = height - margin;

  function line(text: string, strong = false) {
    const font = strong ? bold : regular;
    const size = strong ? 15 : 11;
    const draw = (chunk: string) => {
      if (y < margin) { page = doc.addPage(PageSizes.A4); y = height - margin; }
      page.drawText(chunk, { x: margin, y, size, font, color: rgb(0.1, 0.19, 0.31) });
      y -= size + 5;
    };
    for (const paragraph of text.split('\n')) {
      let chunk = '';
      for (const char of paragraph.normalize('NFC')) {
        const letter = chars.has(char.codePointAt(0) ?? 0) ? char : '?';
        if (chunk && font.widthOfTextAtSize(chunk + letter, size) > textWidth) { draw(chunk); chunk = ''; }
        chunk += letter;
      }
      draw(chunk);
    }
    y -= 4;
  }

  doc.setTitle(heading);
  line(org?.name ?? 'RGA ATS', true);
  line(heading, true);
  line(terms.clientName + (terms.cnpj ? ' · CNPJ ' + terms.cnpj : ''));
  line(contract ? 'Aceite em ' + date(contract.signedOn.toISOString().slice(0, 10)) + ' · proposta ' + terms.proposalNumber +
    ', versão ' + contract.proposalVersion : 'Validade até ' + date(terms.validUntil));
  line(terms.position + ' · ' + terms.quantity + ' posição(ões)');
  line(terms.planName + ' · ' + commercialBilling[terms.billing]);
  line('Valor contratado ' + displayBrl(terms.totalCents) + ' em ' + terms.installments + ' parcela(s)');
  line('Primeiro vencimento em ' + date(terms.firstDueOn) + ' · desconto ' + displayBrl(terms.discountCents));
  line('Prazo de entrega de ' + terms.deliveryDays + ' dia(s) · garantia de ' + terms.guaranteeDays + ' dia(s)');
  line('Condições comerciais', true);
  line(terms.conditions);
  return new Response(Buffer.from(await doc.save()), { headers: {
    'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="rga-' + tipo + '.pdf"',
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
  } });
}
