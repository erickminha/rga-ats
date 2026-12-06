import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { extractText } from 'unpdf';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { makeRgaOpinionDocx, makeRgaOpinionPdf } from '@/server/rga-opinion-document';

describe('Parecer RGA do modelo Autocrat', () => {
  it('preserva marca, conteúdo, editabilidade, paginação e escape de XML', async () => {
    const referenceImage = await sharp({ create: { width: 100, height: 80, channels: 3, background: 'white' } }).png().toBuffer();
    const document = {
      metadata: { candidate: 'Pessoa Fictícia & Teste', posting: 'Analista', client: 'Empresa Fictícia',
        author: 'Recrutadora Fictícia', organization: 'RGA Consultoria de RH' },
      content: {
        history: 'Experiência fictícia em auditoria, documentação e registros.\n'.repeat(55),
        references: 'Referência autorizada & revisada.',
        recommendation: 'Conclusão revisada pela equipe responsável.',
      },
      issuedAt: new Date('2026-12-06T12:00:00Z'), version: 1, referenceImage,
    };
    const docx = unzipSync(await makeRgaOpinionDocx(document));
    const xml = strFromU8(docx['word/document.xml']);
    expect(xml).toContain('Pessoa Fictícia &amp; Teste');
    expect(xml).toContain(document.content.recommendation);
    expect(xml).toContain('rIdReference');
    expect(docx['word/media/reference.png']).toEqual(new Uint8Array(referenceImage));
    expect(docx['word/media/image1.png'].length).toBeGreaterThan(0);
    expect(xml).not.toMatch(/RGA_FIELD_|Estado Civil|Qtd. Filhos|está apto/);
    const pdf = await makeRgaOpinionPdf(document);
    expect((await PDFDocument.load(pdf)).getPageCount()).toBeGreaterThan(2);
    const { text } = await extractText(pdf, { mergePages: true });
    expect(text).toContain('Pessoa Fictícia & Teste');
    expect(text).toContain('Referência autorizada & revisada.');
    expect(text).toContain(document.content.recommendation);
  });
});
