const names: Record<string,string> = {
  acre:'AC', alagoas:'AL', amapa:'AP', amazonas:'AM', bahia:'BA', ceara:'CE',
  'distrito federal':'DF', 'espirito santo':'ES', goias:'GO', maranhao:'MA',
  'mato grosso do sul':'MS', 'mato grosso':'MT', minas:'MG', 'minas gerais':'MG',
  para:'PA', paraiba:'PB', parana:'PR', pernambuco:'PE', piaui:'PI',
  'rio de janeiro':'RJ', 'rio grande do norte':'RN', 'rio grande do sul':'RS',
  rondonia:'RO', roraima:'RR', 'santa catarina':'SC', 'sao paulo':'SP', sergipe:'SE', tocantins:'TO',
};
const ignored = new Set('homologacao teste testes homolog rascunho ficticio ficticia codigo vaga id requisitos desejavel obrigatorio quero preciso procura procurar procure encontrar encontre busca buscar busque localize localizar candidatos candidato candidatas candidata profissionais profissional pessoas pessoa qual quais quem tem tenham possui possuem conhecimento conhecimentos sabem sabe registrada comprovada de em para com sem uma umas uns que dos das nos nas pelo pela sobre mais como muito tenho gostaria interesse interessado interessados vaga vagas oportunidade oportunidades nosso nossa banco talentos talento experiencia experiente perfil perfis trabalho trabalhar trabalhou atua atuou posso priorize priorizar priorizacao ajude ajuda relacionadas relacionados deseja desejadas desejados'.split(' '));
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


// Vocabulário fechado para a interpretação externa. Texto livre permanece local.
// A lista não inclui nomes de pessoas, clientes, contatos ou localidades.
const externalProfessionalVocabulary = new Set(('auxiliar assistente analista coordenador supervisor gerente administrativo administrativa administracao comercial vendas atendimento cliente clientes estoque logistica almoxarifado expedicao transporte compras financeiro financeira faturamento fiscal fiscais nota notas emissao excel planilhas word office power bi powerbi power_bi contabilidade contabil folha pagamento departamento pessoal recursos humanos recrutamento selecao treinamento lideranca gestao processos projetos organizacao documentos documentacao arquivo arquivos cadastro cadastros sistemas sistema erp sap totvs conciliacao bancaria caixa cobranca recebimento contas pagar receber relatorios indicadores dados tecnologia suporte tecnico tecnica eletrica eletronica manutencao producao qualidade seguranca operacional operacao operador operadora limpeza servicos entrega entregador motorista cnh habilitacao categoria ensino superior medio tecnico graduacao certificacao certificacoes ingles espanhol comunicacao negociacao prospeccao planejamento analise atendimento recepcao recepcionista experiencia experiencia profissional rotinas rotina estoque inventario conferencia conferente vendas vendedor vendedora loja varejo caixa compras beneficios ferias ponto holerite rh dp sql python javascript programacao desenvolvimento software redes infraestrutura solda mecanica mecanico construcao obras engenharia saude enfermagem cuidador cozinha cozinheiro alimentos restaurante hotelaria portaria vigilante').split(' '));
export function externalMiningTerms(terms: string[]) {
  return terms.filter(term => term.split(' ').every(word => externalProfessionalVocabulary.has(word)));
}

export function hasSensitiveSearchCriteria(value: string) {
  return /\b(?:cpf|rg|religiao|etnia|raca|gestante|gravida|estado civil|filhos|orientacao sexual|idade|sexo|genero|deficiencia|mulher|mulheres|homem|homens|jovem|jovens|idoso|idosos|casado|casada|solteiro|solteira)\b|@|https?:\/\/|\d{7,}/i.test(fold(value));
}

export function isWorkflowQuestion(question: string) {
  return /\b(?:disc|entrevistas?|entrevistad[oa]s?|parecer(?:es)?|referencias?|sem movimentacao|etapas?|funil|triagem|parad[oa]s?|finalistas?|candidatos? (?:na|da|em|de) (?:vaga|cidade|uf))\b/.test(fold(question));
}
