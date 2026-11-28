export const simulationDiscInstrument = 'DISC RGA · Simulação';

export const dimensions = ['D', 'I', 'S', 'C'] as const;
type Dimension = typeof dimensions[number];
export type Scores = Record<Dimension, number>;

export const questionnaireVersion = 'rga-disc-1';
export const instructions = 'Preencha as seções a seguir de acordo com o seu estilo de comportamento, utilizando números de 4 a 1, sendo 4 para a característica mais representativa e 1 para a menos representativa. Não é permitido repetir os valores dentro de cada grupo. Não escolha o que você gostaria de ser, mas sim o que você realmente é. Seja completamente honesto e siga o seu instinto.';
export const groups = [
  ['Direcionado', 'Influente', 'Estável', 'Cuidadoso'],
  ['Confiante em si', 'Otimista', 'Deliberado', 'Contido'],
  ['Aventureiro', 'Entusiasmado', 'Previsível', 'Lógico'],
  ['Decisivo', 'Aberto', 'Paciente', 'Analítico'],
  ['Desafiador', 'Impulsivo', 'Equilibrado', 'Preciso'],
  ['Incansável', 'Emotivo', 'Protetor', 'Contestador'],
  ['Competitivo', 'Persuasivo', 'Acomodado', 'Curioso'],
  ['Assertivo', 'Falador', 'Modesto', 'Educado'],
  ['Experimentador', 'Sedutor', 'Fácil de conviver', 'Consistente'],
  ['Rigoroso', 'Sensível', 'Sincero', 'Perfeccionista'],
] as const;

export type ScoringKey = { version: string; mapping: readonly (readonly Dimension[])[] };
export const provisionalKey: ScoringKey = { version: 'rga-posicional-provisoria-1', mapping: groups.map(() => dimensions) };

export function validGroup(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 4 && [1, 2, 3, 4].every(rank => value.includes(rank));
}

export function validDraft(value: unknown): value is number[][] {
  return Array.isArray(value) && value.length === groups.length &&
    value.every(group => Array.isArray(group) && group.length === 4 &&
      group.every(rank => Number.isInteger(rank) && rank >= 0 && rank <= 4) &&
      new Set(group.filter(Boolean)).size === group.filter(Boolean).length);
}

export function scoreDisc(answers: unknown, key: ScoringKey): Scores {
  if (!validDraft(answers) || !answers.every(validGroup)) throw new Error('Responda os dez grupos com valores distintos de 1 a 4.');
  if (key.mapping.length !== groups.length || key.mapping.some(group => group.length !== 4 ||
    !dimensions.every(dimension => group.includes(dimension)))) throw new Error('Chave de pontuação inválida.');
  const scores: Scores = { D: 0, I: 0, S: 0, C: 0 };
  key.mapping.forEach((group, row) => group.forEach((dimension, col) => {
    scores[dimension] += answers[row][col];
  }));
  return scores;
}

export function discProfile(scores: Scores): string {
  const order = [...dimensions].sort((a, b) => scores[b] - scores[a]);
  if (scores[order[0]] === scores[order[3]]) return 'Resultado equilibrado nas quatro dimensões';
  const top = order.filter(d => scores[d] === scores[order[0]]);
  if (top.length > 1) return 'Empate na maior pontuação · ' + top.join(', ');
  const second = order.filter(d => scores[d] === scores[order[1]]);
  if (second.length > 1) return order[0] + ' · empate na segunda pontuação entre ' + second.join(', ');
  return order[0] + '/' + order[1];
}

const tendencies = {
  D: {
    preference: 'priorizar resultados e decisões',
    strength: 'Tomar iniciativa diante de objetivos claros.',
    development: 'Verificar como acolhe contrapontos antes de decidir.',
    communication: 'trocas diretas e orientadas à decisão',
    work: 'atividades com autonomia e metas explícitas',
    question: 'Conte sobre uma decisão em que mudou de opinião após ouvir a equipe.',
  },
  I: {
    preference: 'buscar interação e mobilização',
    strength: 'Mobilizar pessoas em torno de uma proposta.',
    development: 'Verificar como registra e acompanha compromissos.',
    communication: 'conversas participativas e espaço para trocar ideias',
    work: 'atividades com interlocução e articulação entre pessoas',
    question: 'Conte como manteve o acompanhamento de um compromisso após mobilizar o grupo.',
  },
  S: {
    preference: 'valorizar continuidade e cooperação',
    strength: 'Dar continuidade aos acordos de trabalho da equipe.',
    development: 'Verificar como ajusta o plano quando as prioridades mudam.',
    communication: 'escuta, alinhamento e continuidade nas conversas',
    work: 'atividades com cooperação e acordos de trabalho claros',
    question: 'Conte como agiu quando uma mudança inesperada afetou a rotina da equipe.',
  },
  C: {
    preference: 'valorizar critérios e precisão',
    strength: 'Conferir detalhes e explicitar critérios de qualidade.',
    development: 'Verificar como decide quando a informação está incompleta.',
    communication: 'conversas precisas, com critérios e informações de apoio',
    work: 'atividades com análise e critérios de qualidade definidos',
    question: 'Conte como decidiu quando havia prazo curto e faltavam dados importantes.',
  },
};

export function localDiscInterpretation(scores: Scores) {
  const profile = discProfile(scores);
  const ordered = [...dimensions].sort((a, b) => scores[b] - scores[a]);
  const relevant = ordered.filter(dimension => scores[dimension] >= scores[ordered[1]]);
  const prominent = relevant.map(dimension => tendencies[dimension]);
  const expected = 'As respostas sugerem preferência por ' +
    prominent.map(tendency => tendency.preference).join(', ') + '.';
  const tied = prominent.length > 2 || scores[ordered[0]] === scores[ordered[1]];
  const detail = 'O relato sugere preferência por ' +
    prominent.map(tendency => tendency.communication).join(', ') +
    '. Explore exemplos que ajudem a contextualizar essas preferências de comunicação.';
  const strengths = prominent.length === 2
    ? [...prominent.map(tendency => tendency.strength), 'Alternar entre as preferências identificadas conforme a situação, a explorar em entrevista.']
    : [
        'Explorar situações em que as preferências autorrelatadas favoreceram o trabalho.',
        'Identificar contribuições recorrentes nas experiências profissionais relatadas.',
        'Investigar como a pessoa adapta seu modo de atuar a diferentes contextos.',
      ];
  return {
    profile,
    expected,
    detail,
    strengths,
    attention: prominent.map(tendency => tendency.development).join(' '),
    environment: 'Explore de que forma a pessoa relata atuar em ' +
      prominent.map(tendency => tendency.work).join(', ') + '.',
    interview: (tied ? 'Explore as dimensões empatadas com o mesmo peso. ' : '') +
      prominent.map(tendency => tendency.question).join(' ') +
      ' Peça contexto, ação e resultado.',
  };
}

export function validatedDiscInterpretation(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const text = (key: string, max: number) => typeof row[key] === 'string' &&
    row[key].trim() && row[key].length <= max ? row[key].trim() : null;
  const expected = text('expected', 400);
  const detail = text('detail', 2500);
  const attention = text('attention', 1200);
  const environment = text('environment', 1200);
  const interview = text('interview', 1200);
  const strengths: unknown = row.strengths;
  if (!expected || !detail || !attention || !environment || !interview || !Array.isArray(strengths) || strengths.length !== 3 ||
      !strengths.every((item: unknown) => typeof item === 'string' && item.trim() && item.length <= 250)) return null;
  return { expected, detail, attention, environment, interview, strengths: strengths as string[] };
}
