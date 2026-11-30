const names: Record<string,string> = {
  acre:'AC', alagoas:'AL', amapa:'AP', amazonas:'AM', bahia:'BA', ceara:'CE',
  'distrito federal':'DF', 'espirito santo':'ES', goias:'GO', maranhao:'MA',
  'mato grosso do sul':'MS', 'mato grosso':'MT', minas:'MG', 'minas gerais':'MG',
  para:'PA', paraiba:'PB', parana:'PR', pernambuco:'PE', piaui:'PI',
  'rio de janeiro':'RJ', 'rio grande do norte':'RN', 'rio grande do sul':'RS',
  rondonia:'RO', roraima:'RR', 'santa catarina':'SC', 'sao paulo':'SP', sergipe:'SE', tocantins:'TO',
};
const ignored = new Set('quero preciso procura procurar procure encontrar encontre busca buscar busque localize localizar candidatos candidato candidatas candidata profissionais profissional pessoas pessoa qual quais quem tem tenham possui possuem conhecimento conhecimentos sabem sabe registrada comprovada de em para com sem uma umas uns que dos das nos nas pelo pela sobre mais como muito tenho gostaria interesse interessado interessados vaga vagas oportunidade oportunidades nosso nossa banco talentos talento experiencia experiente perfil perfis trabalho trabalhar trabalhou atua atuou posso'.split(' '));
const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function parseProfileSearch(question: string) {
  const clean = question.replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+|[\d(). -]{7,}/gi,' ');
  let text = fold(clean);
  const uf = new Set<string>();
  // Avoid interpreting preposition "para" as Pará without geographic context.
  for (const name of Object.keys(names).sort((a,b) => b.length-a.length)) {
    const pattern = name === 'para' ? /\b(?:no|estado do|estado de)\s+para\b/g : new RegExp('\\b'+name+'\\b','g');
    if (pattern.test(text)) { uf.add(names[name]); text = text.replace(pattern,' '); }
  }
  // UF must be uppercase in original query or explicitly introduced as a UF/location.
  for (const match of clean.matchAll(/\b(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/g)) {
    uf.add(match[0]); text = text.replace(new RegExp('\\b'+match[0].toLowerCase()+'\\b','g'),' ');
  }
  const roles = [...new Set((text.match(/\bpower\s+bi\b|[a-z0-9]+/g) ?? []).map(term => term.replace(/\s+/g, ' ')))].filter(w => w.length >= 3 && !ignored.has(w) && /[a-z]/.test(w)).slice(0,8);
  return { roles, uf:[...uf] };
}

const equivalents = [
  ['estoque', 'almoxarifado', 'armazenagem'],
  ['conferência de mercadorias', 'conferência de produtos', 'conferente'],
  ['inventário', 'contagem de estoque', 'contagem cíclica'],
  ['auxiliar administrativo', 'assistente administrativo', 'rotinas administrativas'],
  ['técnico em eletrônica', 'técnico de eletrônica', 'manutenção eletrônica'],
  ['assistente contábil', 'auxiliar contábil', 'rotinas contábeis'],
  ['conciliação contábil', 'conciliação bancária', 'conciliação de contas'],
  ['atendimento', 'suporte ao cliente', 'atendimento ao público'],
  ['liderança operacional', 'supervisão operacional', 'liderança de equipe', 'supervisão de equipe'],
  ['CNH', 'carteira nacional de habilitação'],
] as const;

const cities = ['Manaus', 'Parintins', 'Itacoatiara', 'Iranduba', 'Manacapuru', 'Belém', 'Santarém', 'São Paulo',
  'Rio de Janeiro', 'Belo Horizonte', 'Brasília', 'Curitiba', 'Recife', 'Salvador', 'Fortaleza', 'Porto Alegre',
  'Goiânia', 'Rio Branco', 'Porto Velho', 'Boa Vista', 'Macapá', 'Florianópolis', 'Cuiabá', 'Campo Grande',
  'São Luís', 'Teresina', 'Maceió', 'Aracaju', 'João Pessoa', 'Natal', 'Vitória', 'Palmas'];
const protectedCriterion = /\b(?:cpf|rg|idade|nascimento|anos de idade|genero|sexo|homens?|mulheres?|masculin[oa]|feminin[oa]|raca|etnia|negros?|brancos?|religia[oa]|evangelic[oa]|catolic[oa]|deficiencia|pcd|gravidez|gestante|gravida|estado de saude|condicao de saude|estado civil|solteir[oa]|casad[oa]|divorciad[oa]|filh[oa]s?|situacao familiar|orientacao sexual|endereco residencial|cep)\b/;
export const hasProtectedCriterion = (value: string) => protectedCriterion.test(fold(value)) ||
  /\b(?:menor(?:es)? de|maior(?:es)? de|ate|acima de|abaixo de|mais de|menos de)\s+\d{1,2}\s+anos\b(?!\s+de (?:experiencia|pratica|atuacao))/.test(fold(value)) ||
  /\b\d{1,2}\s*(?:a|ate|e|-)\s*\d{1,2}\s+anos\b(?!\s+de (?:experiencia|pratica|atuacao))/.test(fold(value));

export type MiningCriteria = { requirements: string[]; city: string; states: string[] };
export const miningRequirementLimit = 8;
export const miningPageSize = 12;

export function parseMiningQuestion(question: string): MiningCriteria {
  let text = question.trim().replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+|(?:\d[(). -]*){7,}/gi, ' ');
  const city = cities.find(name => fold(text).match(new RegExp('\\b(?:em|cidade de|municipio de) ' + fold(name) + '\\b'))) ?? '';
  const states = city ? [] : parseProfileSearch(text).uf;
  if (city) {
    const name = fold(city);
    const location = [...text.matchAll(/[\p{L}\s]+/gu)].find(match => fold(match[0]).includes(name));
    if (location?.index !== undefined) {
      const start = location.index + fold(location[0]).indexOf(name);
      text = text.slice(0, start).replace(/(?:em|cidade de|munic[ií]pio de)\s*$/i, '') + ' ' + text.slice(start + city.length);
    }
  }
  if (states.length) {
    for (const state of states) {
      text = text.replace(new RegExp('\\b' + state + '\\b', 'g'), ' ');
      for (const [name, uf] of Object.entries(names)) {
        if (uf !== state) continue;
        const index = fold(text).search(new RegExp('\\b' + name + '\\b'));
        if (index >= 0) text = text.slice(0, index) + ' ' + text.slice(index + name.length);
      }
    }
  }
  text = text.replace(/^(?:(?:quero|procuro|busco|encontre|localize|busque|preciso de|mostre)\s+)?(?:candidat[oa]s?|profissionais?|pessoas?|perfis?)\s*/i, '')
    .replace(/\b(?:com|que (?:tenha[m]?|possua[m]?))\s+experi[eê]ncia\s+(?:em|com|de)\s+/gi, ' ')
    .replace(/^(?:experi[eê]ncia\s+(?:em|com|de)\s+|com\s+)/i, '');
  return { requirements: cleanMiningRequirements(text.split(/[,;\n]|\s+e\s+(?=(?:cnh|carteira|confer[eê]ncia|invent[aá]rio|excel|experi[eê]ncia|atendimento|formaç[aã]o|certifica|curso|gest[aã]o)\b)/i)), city, states };
}

export function cleanMiningRequirements(requirements: string[]) {
  const seen = new Set<string>();
  return requirements.flatMap(value => {
    const clean = value.replace(/^[\s•–-]+|[\s.,;:?!–-]+$/g, '').replace(/\s+/g, ' ').slice(0, 160);
    const key = fold(clean);
    if (!clean || seen.has(key) || !professionalTerms(clean).length || hasProtectedCriterion(clean)) return [];
    seen.add(key);
    return [clean];
  }).slice(0, miningRequirementLimit);
}

function professionalTerms(value: string) {
  return (fold(value).match(/\b[a-z0-9]+\b/g) ?? []).filter(word =>
    (word.length >= 3 && !ignored.has(word)) || word === 'bi' && /\bpower\b/.test(fold(value)) || /^[a-e]$/.test(word) && /\bcnh\b/.test(fold(value)));
}

export function miningPatterns(requirement: string) {
  const label = fold(requirement).replace(/\s+/g, ' ');
  const license = label.match(/\b(?:cnh|carteira nacional de habilitacao)\s*(?:categoria\s*)?([a-e])\b/);
  if (license) return [['cnh', license[1]], ['carteira','habilitacao',license[1]]];
  const group = equivalents.find(list => list.some(term => label === fold(term) || label === 'experiencia em ' + fold(term)));
  return group ? group.map(professionalTerms) : [professionalTerms(requirement)];
}

export function containsProfessionalTerms(line: string, keywords: string[]) {
  const words = new Set(fold(line).match(/\b[a-z0-9]+\b/g) ?? []);
  return keywords.length > 0 && keywords.every(word => words.has(word) || words.has(word + 's') || (word.endsWith('m') && words.has(word.slice(0, -1) + 'ns')) || (word.endsWith('s') && words.has(word.slice(0,-1))));
}

const professionalVocabulary = new Set(equivalents.flatMap(list => list.flatMap(professionalTerms)).concat(
  'experiencia experiente atuei atuacao trabalho trabalhei responsavel realizei atividades exercia executava curso concluido certificacao certificado formacao tecnico bacharel graduacao superior possuo tenho categoria profissional atividade sem nao nenhuma objetivo pretendo interesse busco desejo aprender cursando treinamento excel sap power bi logistica gestao manutencao eletrica atendimento administrativo fiscal finanças faturamento documentos auditoria operacao coordenacao coordenador metas equipes operacionais vendas clientes mercadorias produtos controle entrada saida qualidade operador analista'.split(' '),
));

export function providerEvidence(text: string, name: string) {
  const nameWords = new Set(fold(name).match(/\b[a-z]+\b/g) ?? []);
  return (fold(text).match(/\b[a-z]+\b/g) ?? []).filter(word =>
    !nameWords.has(word) && (professionalVocabulary.has(word) || word.endsWith('s') && professionalVocabulary.has(word.slice(0, -1))))
    .slice(0, 32).join(' ');
}
