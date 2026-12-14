import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { extractText } from 'unpdf';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { opinionPagination } from '@/lib/opinion-pagination';
import { rgaOpinionLayout, legacyRgaOpinionLayout } from '@/lib/professional-opinion';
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
    expect(xml).toMatch(/<w:br w:type="page"\/><\/w:r><\/w:p><w:tbl>(?:(?!<\/w:tbl>)[\s\S])*Referência Profissional/);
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

  it('inicia a referência profissional na segunda página em pareceres curtos', async () => {
    const document = {
      metadata: { candidate: 'Pessoa Fictícia', posting: 'Analista', client: '', author: 'Operadora Fictícia', organization: 'RGA Consultoria de RH' },
      content: { history: 'Experiência em operações.', references: 'Referência autorizada.', recommendation: 'Conclusão revisada.' },
      issuedAt: new Date('2026-12-09T12:00:00Z'), version: 1,
    };
    const pdf = await makeRgaOpinionPdf(document);
    const { text } = await extractText(pdf, { mergePages: false });
    expect(text).toHaveLength(2);
    expect(text[0]).toContain('Avaliação do perfil do candidato');
    expect(text[0]).not.toContain('Referência Profissional');
    expect(text[1]).toContain('Referência Profissional');
    expect(text[1]).toContain('Conclusão revisada.');
    const legacyDocx = unzipSync(await makeRgaOpinionDocx({ ...document, layoutVersion: legacyRgaOpinionLayout }));
    expect(strFromU8(legacyDocx['word/document.xml'])).not.toContain('<w:br w:type="page"/>');
  });

  it('move a avaliação inteira para a segunda página em ambos os formatos', async () => {
    const content = { history: Array(25).fill('Projetos e atividades documentados.').join('\n'),
      behavior: 'Síntese comportamental', strengths: 'Primeira\nSegunda\nTerceira', recommendation: 'Conclusão revisada.' };
    const input = { content, layoutVersion: rgaOpinionLayout, version: 1, issuedAt: new Date(),
      metadata: { candidate: 'Pessoa Teste', posting: 'Vaga', client: 'Empresa', author: 'Equipe', organization: 'RGA' } };
    expect(opinionPagination(content, false, [])).toEqual({ split: 3, fits: true });
    expect(opinionPagination({ history: 'Linha\n'.repeat(80) }, false, []).fits).toBe(false);
    const xml = strFromU8(unzipSync(await makeRgaOpinionDocx(input))['word/document.xml']);
    const parts = xml.split('<w:br w:type="page"/>');
    expect(parts).toHaveLength(2);
    const { text } = await extractText(await makeRgaOpinionPdf(input), { mergePages: false });
    expect(text).toHaveLength(2);
    for (const pages of [parts, text]) {
      expect(pages[0]).toContain('Instrumentos de avaliação');
      expect(pages[1]).toContain('Avaliação do perfil do candidato e DISC');
      expect(pages[1]).toContain(content.recommendation);
    }
  });
});
