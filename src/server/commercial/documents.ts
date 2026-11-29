import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { type SessionContext } from '@/lib/session';
import { discardUnlinkedFile, storeFile } from '@/server/storage';
import {
  audit, CommercialError, date, dateKey, decimal, documentNumber, orgContract, planTerms,
  requireCommercial, requireValue, text, today, transaction,
} from './common';

const contractDetails = { proposal: true } as const;
type ContractDetails = Prisma.CommercialContractGetPayload<{ include: typeof contractDetails }>;
type ProposalDetails = ContractDetails['proposal'];

export function money(value: Pick<Prisma.Decimal, 'toFixed'>) {
  const [integer, cents] = value.toFixed(2).split('.');
  return 'R$ ' + integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + cents;
}

export function localDate(date: Date) { return dateKey(date).split('-').reverse().join('/'); }

function supported(value: string) {
  return value.normalize('NFC').replace(/[\p{Cc}\u2028\u2029]/gu, char => char === '\n' ? '\n' : ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');
}

async function pdfDocument(orgName: string, title: string, rows: [string, string][]) {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setAuthor(orgName);
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const width = 595;
  const height = 842;
  const margin = 48;
  const ink = rgb(0.12, 0.17, 0.23);
  const brand = rgb(0.08, 0.31, 0.51);
  function newPage() {
    const page = doc.addPage([width, height]);
    page.drawRectangle({ x: 0, y: height - 78, width, height: 78, color: brand });
    page.drawText('RGA ATS', { x: margin, y: height - 29, size: 11, font: bold, color: rgb(1, 1, 1) });
    page.drawText(supported(orgName).replace(/\n/g, ' ').slice(0, 62), {
      x: margin, y: height - 52, size: 15, font: normal, color: rgb(1, 1, 1),
    });
    page.drawText(supported(title), { x: margin, y: height - 113, size: 17, font: bold, color: ink });
    return page;
  }
  let page = newPage();
  let y = height - 145;
  function draw(line: string, heading: boolean) {
    if (y < 66 || (heading && y < 85)) { page = newPage(); y = height - 145; }
    page.drawText(line, { x: margin, y, size: 10, font: heading ? bold : normal, color: ink });
    y -= 15;
  }
  function wrap(paragraph: string) {
    let line = '';
    for (const char of paragraph) {
      if (normal.widthOfTextAtSize(line + char, 10) > width - 2 * margin) {
        const split = line.lastIndexOf(' ');
        if (split > 0) { draw(line.slice(0, split), false); line = line.slice(split + 1); }
        else { draw(line, false); line = ''; }
      }
      line += char;
    }
    draw(line, false);
  }
  for (const [label, value] of rows) {
    draw(label, true);
    for (const paragraph of supported(value || '—').split('\n')) wrap(paragraph);
    y -= 10;
  }
  const pages = doc.getPages();
  for (const [index, sheet] of pages.entries()) {
    sheet.drawText(`RGA ATS  |  ${index + 1} de ${pages.length}`, { x: margin, y: 38, font: normal, size: 9, color: brand });
  }
  return Buffer.from(await doc.save());
}

function planRows(plan: PlanTermsSource): [string, string][] {
  const terms = planTerms(plan);
  return terms ? [
    ['Plano', terms.name],
    ['Franquia mensal', String(terms.vacancyLimit)],
    ['Excedente por vaga', 'R$ ' + terms.excessFee.replace('.', ',')],
    ['Condições do plano', terms.terms],
    ['Acúmulo de vagas', terms.carryover ? 'Previsto' : 'Sem acúmulo'],
    ['Renovação automática', terms.autoRenew ? 'Prevista' : 'Mediante novo aceite'],
  ] : [];
}

type PlanTermsSource = ProposalDetails['planTerms'];

export async function proposalPdf(proposal: ProposalDetails, orgName: string) {
  const number = documentNumber('PROP', proposal.number) + '-v' + proposal.version;
  const feeRows: [string, string][] = proposal.planTerms ? [] : [
    ['Honorários por vaga', proposal.feeKind === 'PERCENT'
      ? proposal.fee.toFixed(2).replace('.', ',') + '% do salário de referência'
      : money(proposal.fee)],
    ['Valor mínimo', money(proposal.minimum)],
  ];
  const rows: [string, string][] = [
    ['Empresa', proposal.companyName + (proposal.cnpj ? '  |  CNPJ ' + proposal.cnpj : '')],
    ['Responsável no cliente', proposal.clientContact],
    ['Cargo e quantidade', proposal.roleTitle + '  |  ' + proposal.vacancyCount + ' vaga(s)'],
    ['Salário de referência', money(proposal.salary)],
    ...feeRows,
    ['Desconto', money(proposal.discount)],
    [proposal.planTerms ? 'Mensalidade proposta' : 'Valor total do serviço', money(proposal.total)],
    ['Prazo de apresentação', proposal.presentationDays + ' dia(s)'],
    ['Finalistas', String(proposal.finalistCount)],
    ['Garantia', proposal.warrantyDays + ' dia(s) a partir do início efetivo'],
    ['Cancelamento', proposal.cancelRate.toFixed(2) + '%  |  Após entrevistas: ' + proposal.interviewCancelRate.toFixed(2) + '%'],
    ['Condições de pagamento', proposal.paymentTerms],
    ['Validade', localDate(proposal.validUntil)],
    ...planRows(proposal.planTerms),
    ['Observações', proposal.notes],
  ];
  return { filename: number + '.pdf', data: await pdfDocument(orgName, 'Proposta comercial ' + number, rows) };
}

async function contractPdf(contract: ContractDetails, orgName: string) {
  const number = documentNumber('CONT', contract.number);
  const feeRows: [string, string][] = !contract.planTerms && contract.proposal.feeKind === 'PERCENT'
    ? [['Honorários acordados por vaga', contract.proposal.fee.toFixed(2).replace('.', ',') + '% sobre ' + money(contract.proposal.salary)]]
    : [];
  const rows: [string, string][] = [
    ['Empresa', contract.proposal.companyName + (contract.proposal.cnpj ? '  |  CNPJ ' + contract.proposal.cnpj : '')],
    ['Proposta aceita', documentNumber('PROP', contract.proposal.number) + ' · versão ' + contract.proposal.version],
    ['Objeto', contract.subject],
    ['Vigência inicial', localDate(contract.startsAt) + ' a ' + localDate(contract.originalEndsAt)],
    ...feeRows,
    [contract.planTerms ? 'Mensalidade contratada' : 'Valor contratado', money(contract.total)],
    ['Forma de pagamento', contract.paymentTerms],
    [contract.planTerms ? 'Primeiro vencimento mensal' : 'Parcelas e primeiro vencimento',
      (contract.planTerms ? '' : contract.installments + ' parcela(s)  |  ') + localDate(contract.firstDueAt)],
    ['Garantia', contract.warrantyDays + ' dia(s) a partir do início efetivo'],
    ['Cancelamento', contract.cancelRate.toFixed(2) + '%  |  Após entrevistas: ' + contract.interviewCancelRate.toFixed(2) + '%'],
    ['Condições do cancelamento', contract.cancellationTerms],
    ['Reposição durante a garantia', money(contract.warrantyReplacementFee)],
    ['Reposição após a garantia', money(contract.expiredReplacementFee)],
    ['Responsabilidades', contract.responsibilities],
    ...planRows(contract.planTerms),
    ['Registro de aceite', contract.acceptedBy + '  |  ' + localDate(contract.acceptedAt) + '\n' + contract.acceptanceEvidence],
    ['Natureza do registro', 'Aceite comercial registrado pela RGA. Este documento não contém assinatura eletrônica certificada.'],
  ];
  return { filename: number + '.pdf', data: await pdfDocument(orgName, 'Contrato de serviços ' + number, rows) };
}

export async function saveContractDocument(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'contractId', 'contrato');
  const contract = requireValue(await db.commercialContract.findFirst({ where: { id, ...orgContract(ctx.orgId) },
    include: contractDetails }));
  if (contract.documentId) return contract.documentId;
  const org = await db.organization.findUniqueOrThrow({ where: { id: ctx.orgId }, select: { name: true } });
  const document = await contractPdf(contract, org.name);
  const file = await storeFile({ orgId: ctx.orgId, ...document, mime: 'application/pdf' }, { staged: true });
  try {
    const linkedId = await transaction(async tx => {
      const current = requireValue(await tx.commercialContract.findFirst({ where: { id, ...orgContract(ctx.orgId) } }));
      if (current.documentId) return current.documentId;
      await tx.commercialContract.update({ where: { id }, data: { documentId: file.id } });
      await publishFile(tx, ctx, file.id);
      await audit(tx, ctx, 'commercial_contract.document_created', id, { documentId: file.id });
      return file.id;
    });
    if (linkedId !== file.id) await discardUnlinkedFile(ctx.orgId, file.id);
    return linkedId;
  } catch (error) {
    await discardUnlinkedFile(ctx.orgId, file.id).catch(() => undefined);
    throw error;
  }
}

function publishFile(tx: Prisma.TransactionClient, ctx: SessionContext, id: string) {
  return tx.storedFile.update({
    where: { id, orgId: ctx.orgId, deletePendingAt: { gt: new Date() } },
    data: { deletePendingAt: null, uploadedById: ctx.userId },
  });
}

export async function recordInvoice(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const contractId = text(form, 'contractId', 'contrato');
  const number = text(form, 'number', 'número da nota', 100);
  const issuedAt = date(form, 'issuedAt', 'emissão');
  const amount = decimal(form, 'amount', 'valor da nota');
  if (issuedAt > today() || amount.isZero()) throw new CommercialError('Confira a data de emissão e o valor da nota.');
  requireValue(await db.commercialContract.findFirst({ where: { id: contractId, ...orgContract(ctx.orgId) } }));
  const upload = form.get('document');
  if (!(upload instanceof File) || upload.size < 5 || upload.size > 4_000_000) {
    throw new CommercialError('Selecione um PDF de até 4 MB.');
  }
  const data = Buffer.from(await upload.arrayBuffer());
  if (data.subarray(0, 5).toString() !== '%PDF-') throw new CommercialError('O arquivo informado não é um PDF.');
  try {
    await PDFDocument.load(data, { updateMetadata: false });
  } catch {
    throw new CommercialError('Envie um PDF legível e sem senha.');
  }
  const file = await storeFile({ orgId: ctx.orgId, filename: upload.name.slice(0, 200), data, mime: 'application/pdf' }, { staged: true });
  try {
    return await transaction(async tx => {
      requireValue(await tx.commercialContract.findFirst({ where: { id: contractId, ...orgContract(ctx.orgId) } }));
      const invoice = await tx.commercialInvoice.create({ data: { contractId, number, issuedAt, amount, documentId: file.id } });
      await publishFile(tx, ctx, file.id);
      await audit(tx, ctx, 'commercial_invoice.recorded', invoice.id, { contractId, number, amount: amount.toFixed(2) });
      return invoice;
    });
  } catch (error) {
    await discardUnlinkedFile(ctx.orgId, file.id).catch(() => undefined);
    throw error;
  }
}

export async function cancelInvoice(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const id = text(form, 'invoiceId', 'nota');
  const reason = text(form, 'note', 'motivo', 3000);
  return transaction(async tx => {
    const result = await tx.commercialInvoice.updateMany({
      where: { id, status: 'ISSUED', contract: orgContract(ctx.orgId) }, data: { status: 'CANCELLED' },
    });
    if (!result.count) throw new CommercialError('Nota indisponível para cancelamento.');
    await audit(tx, ctx, 'commercial_invoice.cancelled', id, { reason });
  });
}
