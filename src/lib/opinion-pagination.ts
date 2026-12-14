import type { OpinionField } from './professional-opinion';

export const layout: { heading: string; keys: OpinionField[]; startsNewPage?: boolean }[] = [
  { heading: 'Dados profissionais e sobre a entrevista', keys: ['interview', 'education'] },
  { heading: 'Breve Histórico Profissional', keys: ['history', 'experience'] },
  { heading: 'Instrumentos de Avaliação Utilizados', keys: ['instruments'] },
  {
    heading: 'Avaliação do perfil do candidato',
    keys: ['competencies', 'requirements', 'behavior', 'strengths', 'concerns'],
  },
  { heading: 'Referência Profissional', keys: ['references'], startsNewPage: true },
  { heading: 'Verificações complementares autorizadas', keys: ['complementary'] },
  { heading: 'Conclusão', keys: ['recommendation'] },
];

export const headings = [
  'Dados pessoais e entrevista',
  'Histórico profissional',
  'Instrumentos de avaliação',
  'Avaliação do perfil do candidato e DISC',
  'Referência Profissional',
  'Verificações autorizadas e antecedentes criminais',
  'Conclusão',
];
export const labels: Partial<Record<OpinionField, string>> = {
  education: 'Formação acadêmica: ',
  strengths: 'Forças: ',
  concerns: 'Equilíbrio: ',
};

// Both renderers reserve the header, table headings, signature and up to
// 330 pt for the reference image. Keep each section on the same sheet.
export function opinionPagination(content: Record<string, string>, hasImage: boolean, identity: string[]) {
  function lines(value: string) {
    return value.split('\n').reduce((total, line) => {
      let used = 0;
      let count = 1;
      for (const word of line.split(/\s+/)) {
        const size = word.replace(/[MW@%A-ZÀ-Ý]/g, 'xx').length;
        if (used && used + size > 76) {
          count++;
          used = 0;
        }
        count += Math.floor(size / 76);
        used += (size % 76) + 1;
      }
      return total + count;
    }, 0);
  }
  const costs = layout.map(
    ({ keys }) =>
      3 +
      Math.max(
        1,
        keys.reduce((sum, k) => sum + (content[k] ? lines((labels[k] ?? '') + content[k]) : 0), 0),
      ),
  );
  const sum = (items: number[]) => items.reduce((a, b) => a + b, 0);
  const first = 42 - identity.reduce((n, s) => n + Math.max(0, lines(s) - 1), 0);
  const second = 48 - (hasImage ? 28 : 0);
  const split = [4, 3, 2, 1].find((i) => sum(costs.slice(0, i)) <= first && sum(costs.slice(i)) <= second);
  return { split: split ?? 4, fits: split !== undefined };
}
