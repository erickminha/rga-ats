import { strFromU8, unzipSync } from 'fflate';
import { opinionKeys, type OpinionField } from '@/lib/professional-opinion';

const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

export async function readEditedOpinionDraft(file: File, opportunityId: string, revision: string) {
  if (!revision || file.size > 8_000_000) throw new Error('Escolha o DOCX do rascunho salvo, de até 8 MB.');
  const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: ({ name, originalSize }) => name === 'word/document.xml' && originalSize <= 600_000,
  });
  const body = archive['word/document.xml'];
  if (!body) throw new Error('Não foi possível identificar o conteúdo do DOCX.');
  const xml = strFromU8(body);
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Estrutura de documento indisponível.');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Documento editado inválido.');
  const prefix = 'rga-opinion:' + opportunityId + ':' + revision + ':';
  const changes: Partial<Record<OpinionField, string>> = {};
  for (const control of doc.getElementsByTagNameNS(word, 'sdt')) {
    const tag = control.getElementsByTagNameNS(word, 'tag')[0]?.getAttributeNS(word, 'val');
    if (!tag?.startsWith(prefix)) continue;
    const key = tag.slice(prefix.length) as OpinionField;
    const content = control.getElementsByTagNameNS(word, 'sdtContent')[0];
    if (!opinionKeys.includes(key) || !content || Object.hasOwn(changes, key)) throw new Error('Campos do rascunho inconsistentes.');
    const value = [...content.getElementsByTagNameNS(word, '*')].map(node =>
      node.localName === 't' ? node.textContent : node.localName === 'br' || node.localName === 'p' ? '\n' : node.localName === 'tab' ? ' ' : '').join('').trim();
    if (value.length > 4000) throw new Error('Um dos campos editados excede 4.000 caracteres.');
    changes[key] = value;
  }
  if (!Object.keys(changes).length) throw new Error('Use o DOCX exportado da revisão atual desta participação.');
  return changes;
}
