export const simulationDiscInstrument = 'DISC RGA · Simulação';
export const pilotDiscVersion = 'rga-piloto-sem-pontuacao-1';
export const pilotDiscConsentVersion = 'rga-piloto-adesao-3';
export const pilotDiscPurpose = 'Participação voluntária para conferir o método do questionário. As respostas e somas experimentais são acessíveis à equipe autorizada da RGA, sem uso em classificação, seleção ou parecer. Recusar ou deixar de responder não interfere na candidatura.';
export function isPilotDiscKey(value: unknown) {
  return !!value && typeof value === 'object' && 'version' in value && value.version === pilotDiscVersion;
}

export const dimensions = ['D', 'I', 'S', 'C'] as const;
type Dimension = typeof dimensions[number];
export type Scores = Record<Dimension, number>;

export const questionnaireVersion = 'rga-disc-1';
export const instructions = 'Preencha as seções a seguir de acordo com o seu estilo de comportamento, utilizando números de 4 a 1, sendo 4 para a característica mais representativa e 1 para a menos representativa. Não é permitido repetir os valores dentro de cada grupo. Escolha de acordo com o seu comportamento habitual.';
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

// These IDs follow the frozen questionnaireVersion, never a display permutation.
export const discItemIds = groups.map((group, row) => group.map((_, col) => `g${row + 1}-i${col + 1}`));
export const discInterpretationVersion = 'rga-tendencias-autorrelatadas-1';

type AuthorizedDiscManifest = {
  version: string;
  questionnaire: typeof questionnaireVersion;
  engine: 'sum-ranks-4-1';
  state: 'authorized';
  purpose: 'recruiting';
  mode: 'remote';
  qualityRule: 'human-review';
  authorEdition: string;
  reference: string;
  licenseReference: string;
  evidenceReference: string;
  approvalReference: string;
  itemMapping: Record<string, Dimension>;
};
export type AuthorizedDiscKey = ScoringKey & AuthorizedDiscManifest;

// Built-in scoring is a positional rule, not an external license manifest.
export const positionalDiscKey = {
  version: 'rga-posicional-oficial-1', questionnaire: questionnaireVersion,
  engine: 'sum-ranks-4-1', mapping: groups.map(() => [...dimensions]),
};

export function authorizedDiscKey(input: unknown): AuthorizedDiscKey | typeof positionalDiscKey | null {
  if (input && typeof input === 'object' && 'version' in input && input.version === positionalDiscKey.version) {
    const stored = input as typeof positionalDiscKey;
    return stored.questionnaire === questionnaireVersion && stored.engine === positionalDiscKey.engine &&
      JSON.stringify(stored.mapping) === JSON.stringify(positionalDiscKey.mapping) ? positionalDiscKey : null;
  }
  if (!input || typeof input !== 'object') return null;
  const row = input as Partial<AuthorizedDiscManifest>;
  const metadata = [row.version, row.authorEdition, row.reference, row.licenseReference, row.evidenceReference, row.approvalReference];
  if (!metadata.every(value => typeof value === 'string' && !!value.trim() && value.length <= 1000) ||
      (row.version === provisionalKey.version || row.version === pilotDiscVersion) || row.questionnaire !== questionnaireVersion || row.engine !== 'sum-ranks-4-1' ||
      row.state !== 'authorized' || row.purpose !== 'recruiting' || row.mode !== 'remote' || row.qualityRule !== 'human-review' ||
      !row.itemMapping || typeof row.itemMapping !== 'object' || Array.isArray(row.itemMapping) ||
      Object.keys(row.itemMapping).length !== discItemIds.flat().length) return null;
  const mapping = discItemIds.map(block => block.map(id => row.itemMapping![id]));
  if (mapping.some(block => !dimensions.every(d => block.includes(d)))) return null;
  const { version, questionnaire, engine, state, purpose, mode, qualityRule, authorEdition,
    reference, licenseReference, evidenceReference, approvalReference } = row as AuthorizedDiscManifest;
  const itemMapping = Object.fromEntries(discItemIds.flat().map(id => [id, row.itemMapping![id]]));
  return { version, questionnaire, engine, state, purpose, mode, qualityRule, authorEdition,
    reference, licenseReference, evidenceReference, approvalReference, itemMapping, mapping };
}

export function discQualityPattern(answers: number[][]) {
  return answers.every(group => group.every((rank, position) => rank === answers[0]?.[position]));
}

export function isFlaggedDisc(value: unknown) {
  return !!value && typeof value === 'object' && 'quality' in value && value.quality === 'attention';
}

export const inconclusiveDiscMessage = 'Seu teste foi inconclusivo. Por favor, mantenha a atenção e marque as opções que realmente refletem seus traços de personalidade.';

export function isInconclusiveDisc(value: unknown) {
  return !!value && typeof value === 'object' && 'quality' in value && value.quality === 'inconclusive';
}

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
  if (!Array.isArray(key?.mapping) || key.mapping.length !== groups.length || key.mapping.some(group => !Array.isArray(group) || group.length !== 4 ||
    !dimensions.every(dimension => group.includes(dimension)))) throw new Error('Chave de pontuação inválida.');
  const scores: Scores = { D: 0, I: 0, S: 0, C: 0 };
  key.mapping.forEach((group: readonly Dimension[], row: number) => group.forEach((dimension, col) => {
    scores[dimension] += answers[row][col];
  }));
  return scores;
}

/** Read persisted sums without reclassifying or recomputing historical assessments. */
export function readDiscScores(input: unknown): Scores | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const row = input as Record<string, unknown>;
  if (!dimensions.every(d => typeof row[d] === 'number' && Number.isInteger(row[d]) && Number(row[d]) >= 10 && Number(row[d]) <= 40)) return null;
  const result = Object.fromEntries(dimensions.map(d => [d, Number(row[d])])) as Scores;
  return dimensions.reduce((total, d) => total + result[d], 0) === 100 ? result : null;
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
  D: ['priorizar resultados e decisões', 'iniciativa', 'investigar como acolhe contrapontos'],
  I: ['buscar interação e mobilização', 'comunicação', 'investigar como acompanha compromissos'],
  S: ['valorizar continuidade e cooperação', 'constância', 'investigar a adaptação a mudanças'],
  C: ['valorizar critérios e precisão', 'atenção à qualidade', 'investigar como decide com informação incompleta'],
};

export function localDiscInterpretation(scores: Scores) {
  const profile = discProfile(scores);
  const ordered = [...dimensions].sort((a, b) => scores[b] - scores[a]);
  const relevant = ordered.filter(d => scores[d] >= scores[ordered[1]]);
  const expected = (relevant.length === 2 ? 'As respostas sugerem preferência por ' +
    relevant.map(d => tendencies[d][0]).join(' e por ') + '.' :
    'As pontuações próximas indicam tendências compartilhadas. Explore exemplos concretos em entrevista.').slice(0, 400);
  const distinctPair = relevant.length === 2 && scores[ordered[0]] > scores[ordered[1]];
  return { profile, expected, detail: expected + ' São tendências autorrelatadas, a serem contextualizadas por evidências da entrevista.',
    strengths: distinctPair
      ? [...relevant.map(d => tendencies[d][1]), 'adaptação de estratégias ao contexto, a verificar']
      : ['organização do trabalho, a verificar', 'cooperação em equipe, a verificar', 'adaptação de estratégias ao contexto, a verificar'],
    attention: relevant.map(d => tendencies[d][2]).join(' e '),
    environment: 'Explore os contextos em que a pessoa relata trabalhar melhor.',
    interview: 'Solicite exemplos com contexto, ação e resultado para confirmar ou qualificar as tendências.' };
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
