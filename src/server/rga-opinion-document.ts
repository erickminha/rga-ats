import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PageSizes, rgb, type PDFFont } from 'pdf-lib';
import { db } from '@/lib/db';
import { readStoredFile } from '@/server/storage';
import { legacyRgaOpinionLayout, type OpinionField, type OpinionMetadata } from '@/lib/professional-opinion';

type DocumentInput = { metadata: OpinionMetadata; content: Record<string, string>; issuedAt: Date; version: number; draft?: boolean; derived?: boolean; referenceImage?: Uint8Array; draftBinding?: string; layoutVersion?: string };

const assetPath = path.join(process.cwd(), 'assets', 'rga', 'parecer-autocrat.docx');
let template: Promise<Record<string, Uint8Array>> | undefined;
const loadTemplate = () => template ??= readFile(assetPath).then(bytes => unzipSync(bytes));

const layout: { heading: string; keys: OpinionField[]; startsNewPage?: boolean }[] = [
  { heading: 'Dados profissionais e sobre a entrevista', keys: ['interview', 'education'] },
  { heading: 'Breve Histórico Profissional', keys: ['history', 'experience'] },
  { heading: 'Instrumentos de Avaliação Utilizados', keys: ['instruments'] },
  { heading: 'Avaliação do perfil do candidato', keys: ['competencies', 'requirements', 'behavior', 'strengths', 'concerns'] },
  { heading: 'Referência Profissional', keys: ['references'], startsNewPage: true },
  { heading: 'Verificações complementares autorizadas', keys: ['complementary'] },
  { heading: 'Conclusão', keys: ['recommendation'] },
];

function documentContent({ metadata, content, issuedAt, version, draft, derived }: DocumentInput) {
  return {
    title: 'Parecer de Candidato',
    identity: [
      'Empresa: ' + (metadata.client || 'Não informada'),
      'Candidato: ' + metadata.candidate,
      'Cargo: ' + (metadata.posting || 'Não informado'),
      draft ? 'Rascunho para revisão' : 'Versão ' + version,
      ...(derived ? ['Cópia editável derivada. Preserve o PDF histórico como referência.'] : []),
    ].join('\n'),
    sections: layout.map(({ heading, keys, startsNewPage }) => ({
      heading,
      startsNewPage,
      fields: keys.filter(key => !!content[key]).map(key => ({
        key, value: content[key], label: key === 'education' ? 'Formação acadêmica: ' : '',
      })),
    })),
    signature: [metadata.author, metadata.organization, issuedAt.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })].filter(Boolean).join(' · '),
  };
}

const escapeXml = (value: string) => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);

export async function readOpinionReference(orgId: string, contactId: string, id?: string) {
  if (!id) return undefined;
  const file = await db.storedFile.findFirst({
    where: { id, orgId, contactId, mime: 'image/png', size: { lte: 3_000_000 }, deletePendingAt: null },
    select: { key: true },
  });
  return file ? readStoredFile(file.key) : undefined;
}

function inlineReference(bytes: Uint8Array) {
  const png = Buffer.from(bytes);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const scale = Math.min(390 / width, 330 / height, 1);
  const cx = Math.round(width * scale * 12700);
  const cy = Math.round(height * scale * 12700);
  return `<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
    <wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="999" name="Referência profissional" descr="Imagem autorizada de referência profissional"/>
    <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
    <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
    <pic:nvPicPr><pic:cNvPr id="999" name="Referência profissional"/><pic:cNvPicPr/></pic:nvPicPr>
    <pic:blipFill><a:blip r:embed="rIdReference"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
    <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
    </pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

export async function makeRgaOpinionDocx(input: DocumentInput) {
  const original = await loadTemplate();
  const { title, identity, sections, signature } = documentContent(input);
  const fields: Record<string, string> = { TITLE: title, IDENTITY: identity, SIGNATURE: signature };
  sections.forEach(({ heading }, index) => { fields['HEADING_' + index] = heading; });
  const breaks = (value: string) => escapeXml(value).replace(/\n/g, '</w:t><w:br/><w:t xml:space="preserve">');
  const doc = { ...original };
  const pageBreak = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>';
  const legacy = input.layoutVersion === legacyRgaOpinionLayout;
  let xml = strFromU8(doc['word/document.xml']);
  if (!legacy) {
    xml = xml.replace(/(<w:tbl>(?:(?!<\/w:tbl>)[\s\S])*?RGA_FIELD_HEADING_(\d+)<\/w:t>)/g,
      (table, _heading, index) => (sections[Number(index)].startsNewPage ? pageBreak : '') + table);
  }
  xml = xml.replace(/RGA_FIELD_(TITLE|IDENTITY|SIGNATURE|HEADING_[0-9]+)/g, (_, name) => breaks(fields[name]));
  if (input.referenceImage) {
    const drawing = inlineReference(input.referenceImage);
    xml = legacy
      ? xml.replace('RGA_FIELD_SECTION_4</w:t></w:r>', '$&' + drawing)
      : xml.replace('RGA_FIELD_SECTION_4</w:t></w:r></w:p>', '$&<w:p>' + drawing + '</w:p>');
    const rels = 'word/_rels/document.xml.rels';
    doc[rels] = strToU8(strFromU8(doc[rels]).replace('</Relationships>',
      '<Relationship Id="rIdReference" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/reference.png"/></Relationships>'));
    doc['word/media/reference.png'] = input.referenceImage;
  }
  const populated = xml.replace(/<w:r>((?:(?!<\/w:r>)[\s\S])*)<w:t[^>]*>RGA_FIELD_SECTION_(\d+)<\/w:t><\/w:r>/g, (_, style, index) => {
    const run = (value: string) => '<w:r>' + style + '<w:t xml:space="preserve">' + breaks(value) + '</w:t></w:r>';
    const parts = sections[Number(index)].fields;
    return parts.length ? parts.map(({ key, label, value }) => {
      const content = run(value);
      const tag = input.draftBinding && escapeXml('rga-opinion:' + input.draftBinding + ':' + key);
      return (label ? run(label) : '') + (tag ?
        `<w:sdt><w:sdtPr><w:tag w:val="${tag}"/></w:sdtPr><w:sdtContent>${content}</w:sdtContent></w:sdt>` : content);
    }).join(run('\n\n')) : run('—');
  });
  return zipSync({ ...doc, 'word/document.xml': strToU8(populated) });
}

export async function makeRgaOpinionPdf(input: DocumentInput) {
  const original = await loadTemplate();
  const { title, identity, sections, signature } = documentContent(input);
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.registerFontkit(fontkit);
  const [regular, bold, brand, frame] = await Promise.all([
    pdf.embedFont(original['word/fonts/Roboto-regular.ttf'], { subset: true }),
    pdf.embedFont(original['word/fonts/Roboto-bold.ttf'], { subset: true }),
    pdf.embedPng(original['word/media/image1.png']),
    pdf.embedPng(original['word/media/image2.png']),
  ]);
  const [width, height] = PageSizes.A4;
  const legacy = input.layoutVersion === legacyRgaOpinionLayout;
  const margin = 57;
  const printable = width - 2 * margin;
  const blue = rgb(0, 0.31, 0.62);
  const charset = new Set(regular.getCharacterSet());
  const supported = (value: string) => Array.from(value.normalize('NFC')).map(ch =>
    ch === '\n' || charset.has(ch.codePointAt(0)!) ? ch : ch.trim() ? '?' : ' ').join('');

  function addPage() {
    const next = pdf.addPage(PageSizes.A4);
    next.drawImage(frame, { x: 0, y: 0, width, height });
    return next;
  }
  let page = addPage();
  let y = height - 135;
  page.drawImage(brand, { x: margin, y: height - 106, width: 68, height: 68 });

  function write(value: string, font: PDFFont, size: number, x: number, max: number, align: 'left' | 'right' | 'center' = 'left') {
    for (const paragraph of supported(value).split('\n')) {
      const lines = font.widthOfTextAtSize(paragraph, size) <= max ? [paragraph] : wrap(paragraph, font, size, max);
      for (const line of lines) {
        if (y < 75) { page = addPage(); y = height - 80; }
        const remaining = max - font.widthOfTextAtSize(line, size);
        const offset = align === 'center' ? remaining / 2 : align === 'right' ? remaining : 0;
        page.drawText(line, { x: x + offset, y, size, font });
        y -= size + 5;
      }
    }
  }
  const titleSize = 14;
  page.drawText(title, { x: (width - bold.widthOfTextAtSize(title, titleSize)) / 2, y: height - 91, font: bold, size: titleSize });
  write(identity, regular, 12, margin + 14, printable - 28, 'right');
  y -= 16;
  for (const { heading, fields, startsNewPage } of sections) {
    if ((startsNewPage && (!legacy || y < height - 240)) || y < 133) { page = addPage(); y = height - 118; }
    page.drawRectangle({ x: margin, y: y - 6, width: printable, height: 27, borderWidth: 1.3, borderColor: blue });
    page.drawText(heading, { x: (width - bold.widthOfTextAtSize(heading, 12)) / 2, y: y + 4, font: bold, size: 12 });
    y -= 30;
    write(fields.map(({ label, value }) => label + value).join('\n\n') || '—', regular, 12, margin + 14, printable - 28);
    if (startsNewPage && input.referenceImage) {
      const image = await pdf.embedPng(input.referenceImage);
      const fitted = image.scale(Math.min(390 / image.width, 330 / image.height, 1));
      if (y - fitted.height < 75) { page = addPage(); y = height - 80; }
      page.drawImage(image, { x: margin + 14, y: y - fitted.height, ...fitted });
      y -= fitted.height + 8;
    }
    y -= 21;
  }
  write(signature, regular, legacy ? 11 : 14, margin + 14, printable - 28, legacy ? 'right' : 'center');
  const pages = pdf.getPages();
  pages.forEach((sheet, index) => sheet.drawText(`${index + 1} / ${pages.length}`, {
    x: width - margin - 24, y: 38, font: regular, size: 8,
  }));
  return pdf.save();
}

function wrap(paragraph: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of paragraph.split(/\s+/)) {
    const added = line ? line + ' ' + word : word;
    if (font.widthOfTextAtSize(added, size) <= width) { line = added; continue; }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (font.widthOfTextAtSize(line + char, size) > width) { lines.push(line); line = ''; }
      line += char;
    }
  }
  lines.push(line);
  return lines;
}
