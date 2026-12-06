# DISC RGA — decisão metodológica e liberação

**Decisão C — bloqueado para uso com candidatos reais.** A edição exata, seu gabarito autorizado e os direitos de uso ainda não foram comprovados. A simulação fictícia existente pode continuar em ambiente isolado. O DISC experimental não deve gerar resultado para o parecer de seleção. O aceite operacional informado pela RGA cobre a experiência de uso e fica registrado sem nova rodada com voluntários.

Auditoria em **06/12/2026**, com base em `homolog` no commit `302435b95ae72c4c5b2163ba8324de4fafb8d4ec`. A branch desta auditoria é `docs/disc-finalizacao-metodologica`, com destino de revisão `homolog`. A mudança é documental. Os caminhos técnicos listados neste relatório são condições de uma futura liberação.

## 1. Estado do repositório e do legado

| Referência | Evidência |
| --- | --- |
| [PR #68](https://github.com/erickminha/rga-ats/pull/68) | Integrado em `c300da64b664b4facb7bb3b7dca0d8171cb9d6bd`. Revisados os quatro commits do PR, de `d93cdaf` até `8b9b2ed`, seu diff e o código resultante. Institui o manifesto por item, a conferência de imutabilidade, a inconclusão experimental e a procedência exigida para preencher o parecer. |
| [PR #73](https://github.com/erickminha/rga-ats/pull/73) | Aberto, head `da1219f01d88c62d881ea707da99d7480382a05c`. Revisados os dez commits a partir de `62e17db` e o diff com `homolog`. Propõe piloto voluntário separado da simulação pontuada, com respostas vinculadas à participação, sem pontuação, IA, perfil ou parecer. A análise do PR nesta auditoria é de código. |
| Registros do projeto | Lidos [auditoria P0](rga-disc-auditoria-metodologica.md), [ADR de evolução](rga-disc-evolucao-metodologica.md) e [homologação do parecer](rga-homologacao-disc-parecer.md). Conferidos os commits históricos, os arquivos DISC, o esquema, as migrações, testes e artefatos técnicos do parecer. A proposta anterior de chave em `106c393` demonstra a hipótese de soma por dimensão e um registro interno de autorização. Ela não substitui o manual, a titularidade ou o manifesto exigido no HEAD. |
| Acervo da RGA | Conferidos o índice privado de referências, o metadado das planilhas, os cabeçalhos `N1:BE1`, as fórmulas sem valores calculados `BB2:BE5`, a ordem por dimensão nos cabeçalhos da aba auxiliar `DADOS` e as funções pertinentes do Apps Script. A ligação com o formulário e o Autocrat é registrada nos PRs #67 e #68. O significado do layout e do modelo do parecer foi confrontado com seus artefatos locais. Nenhuma linha de identificação ou resposta de candidato foi usada. |

### Questionário rga-disc-1

Esta é a ordem no código auditado e nos cabeçalhos `N1:BA1`. Cada linha tem uma permutação de 4, 3, 2 e 1. Os IDs técnicos vão de `g1-i1` a `g10-i4`, com a posição vinculada à edição do questionário. As colunas da tabela são posições de exibição. Não há correspondência oficial por item comprovada para esta edição.

| Grupo | Posição 1 | Posição 2 | Posição 3 | Posição 4 |
| --- | --- | --- | --- | --- |
| 1 | Direcionado | Influente | Estável | Cuidadoso |
| 2 | Confiante em si | Otimista | Deliberado | Contido |
| 3 | Aventureiro | Entusiasmado | Previsível | Lógico |
| 4 | Decisivo | Aberto | Paciente | Analítico |
| 5 | Desafiador | Impulsivo | Equilibrado | Preciso |
| 6 | Incansável | Emotivo | Protetor | Contestador |
| 7 | Competitivo | Persuasivo | Acomodado | Curioso |
| 8 | Assertivo | Falador | Modesto | Educado |
| 9 | Experimentador | Sedutor | Fácil de conviver | Consistente |
| 10 | Rigoroso | Sensível | Sincero | Perfeccionista |

### Divergência entre planilha e motor atual

Na planilha, as posições são gravadas em sequência de leitura, por grupos de quatro. `preencherSoma` grava `BB=D` com `SUM(N:W)`, `BC=I` com `SUM(X:AG)`, `BD=S` com `SUM(AH:AQ)` e `BE=C` com `SUM(AR:BA)` na linha da resposta. Cada faixa soma 10 campos contíguos. Por exemplo, a primeira faixa contém os grupos 1 e 2 e as primeiras duas posições do grupo 3. A segunda começa nas duas últimas posições do grupo 3 e cobre integralmente os grupos 4 e 5. A terceira e a quarta dividem do mesmo modo os grupos 6 a 10. Os cabeçalhos agrupados da planilha auxiliar registram a convenção posicional usada internamente, com ordem das linhas variável dentro de algumas dimensões. Eles não mudam o que as fórmulas BB–BE efetivamente calculam.

O ATS usa `scoreDisc` de [`src/lib/native-disc.ts`](../src/lib/native-disc.ts). A chave **experimental** `rga-posicional-provisoria-1` mapeia, em cada linha, as posições 1, 2, 3 e 4 a D, I, S e C, respectivamente. O motor soma as dez notas de cada dimensão, com intervalo de 10–40 por eixo e total 100. Verifica grupos completos e sem duplicatas, além de uma dimensão de cada tipo por grupo na chave. O total 100 vale para os dois cálculos com uma permutação válida por grupo. Logo, é uma invariante estrutural insuficiente para detectar a troca de faixas.

No legado, `obterTipoDISC` escolhe o último eixo em empate na ordem D, I, S, C. `obterTipoDISCCombinado` ordena o valor decrescente e a ordenação estável escolhe os primeiros eixos na mesma ordem original quando há igualdade. Os dois rótulos do legado podem divergir. O script deriva texto de comportamento e de perfil, inclusive fallback local, e alimenta os campos de parecer usados no fluxo Autocrat. O texto gerado e a revisão editorial do parecer não comprovam a origem do gabarito.

No ATS, `discProfile` ordena os quatro eixos pelo valor individual. Maior valor único e segunda posição única geram um par ordenado. Empate na liderança lista todos os primeiros. Liderança única com empate na segunda posição lista todos os segundos. Quatro valores iguais geram a descrição de resultado equilibrado. A ordem D, I, S, C estabiliza a exibição dos empatados, mantendo a igualdade. A Central exibe os quatro valores e barras com largura relativa a 40, em ordem fixa D, I, S, C. O gráfico não é uma classificação, percentil, norma ou medida de aptidão.

| Vetor de exemplo | Somas BB–BE | Legado simples / combinado | Somas ATS | Perfil matemático ATS |
| --- | --- | --- | --- | --- |
| A × 10 | 27/23/27/23 | S / D/S | 40/30/20/10 | D/I |
| B × 10 | 23/27/23/27 | C / I/C | 10/20/30/40 | C/S |
| (A, B) × 5 | 27/23/23/27 | C / D/C | 25/25/25/25 | Equilibrado |
| (A, C) × 5 | 27/23/27/23 | S / D/S | 35/35/20/10 | Empate na maior, D e I |
| (A, E) × 5 | 27/23/26/24 | D / D/S | 40/25/25/10 | D e empate na segunda entre I e S |
| A × 8, E, C | 27/23/27/23 | S / D/S | 39/30/21/10 | D/I |

A = `[4,3,2,1]`, B = `[1,2,3,4]`, C = `[3,4,2,1]`, E = `[4,2,3,1]`. Os dois primeiros vetores são úteis para comparar as fórmulas puras. No fluxo de submissão da simulação, a repetição integral deixa essas tentativas **inconclusivas, sem pontuação gravada**, com possibilidade de reteste. No caminho tecnicamente configurado para instrumento autorizado, a repetição sinaliza conferência humana. A regra não mede a confiabilidade da pessoa. O código não tem corte de proximidade. A descrição local de pontos próximos quando há vários eixos entre os dois primeiros valores é um texto heurístico sobre igualdade, sem escala de erro ou significância.

Reprodução na raiz do repositório, usando Node com suporte a remoção de tipos TypeScript. O programa importa o motor real e não toca em banco ou serviços.

```sh
node --experimental-strip-types --input-type=module <<'JS'
import { dimensions, discProfile, discQualityPattern, provisionalKey, scoreDisc } from './src/lib/native-disc.ts'
const A = [4, 3, 2, 1], B = [1, 2, 3, 4], C = [3, 4, 2, 1], E = [4, 2, 3, 1]
const repeat = (block, count) => Array.from({ length: count }, () => block).flat()
const vectors = [
  repeat([A], 10), repeat([B], 10), repeat([A, B], 5),
  repeat([A, C], 5), repeat([A, E], 5), [...repeat([A], 8), E, C],
]
for (const answers of vectors) {
  const sequence = answers.flat()
  const legacy = Array.from({ length: 4 }, (_, axis) =>
    sequence.slice(axis * 10, axis * 10 + 10).reduce((sum, value) => sum + value, 0))
  const value = axis => legacy[dimensions.indexOf(axis)]
  const single = dimensions.reduce((a, b) => value(a) > value(b) ? a : b)
  const pair = [...dimensions].sort((a, b) => value(b) - value(a)).slice(0, 2).join('/')
  const scores = scoreDisc(answers, provisionalKey)
  console.log(legacy.join('/'), single, pair, scores, discProfile(scores), discQualityPattern(answers))
}
JS
```

### Interpretação, revisão e histórico

- A interpretação local `rga-tendencias-autorrelatadas-1` retorna texto descritivo, hipóteses de forças e pontos de atenção e perguntas para entrevista. O perfil vem da fórmula, inclusive após a edição humana. O enriquecimento opcional, iniciado pela equipe e condicionado à configuração e às cotas, usa eixos, metodologia e perfil no caminho elegível. A simulação é local. IA não pontua itens, confirma a metodologia nem toma decisão de contratação. [Motor de interpretação](../src/lib/native-disc.ts) · [Fluxo de avaliação](../src/server/native-disc.ts)
- `NativeDisc` mantém participação, emissor, hash do token, versão do questionário, snapshot da chave, respostas, resultado, revisão otimista e datas de envio, submissão, cancelamento e revisão. Renovar convite cancela pendências sem sobrescrever tentativas submetidas. A revisão de uma inconclusão guarda o marcador, sem materializar eixos. O recálculo previsto exige administração, edição compatível, nova versão e fonte revisada. Cria outro registro, conserva o original e exige nova revisão. A agregação revisada só inicializa o campo DISC da seleção se puder preservar o registro anterior e o PDF externo. [Modelo Prisma](../prisma/schema.prisma) · [Servidor DISC](../src/server/native-disc.ts)
- Na ficha, o parecer é pré-preenchido com o resultado nativo da mesma participação quando a chave registrada passa na validação estrutural, a revisão humana foi concluída e a avaliação está fora da simulação, da inconclusão e do cancelamento. O código toma o registro mais recente no recorte elegível e aplica as condições depois. Uma tentativa nova ainda não revisada pode deixar o novo preenchimento vazio, mesmo com um resultado anterior histórico. O DISC legado de `RecruitingAssessment.disc` e registros externos ficam disponíveis para consulta em seus fluxos, sem fallback automático para o novo parecer nativo. Rascunhos e documentos já emitidos conservam suas versões. A conclusão de seleção vem da entrevista e da revisão da equipe. [Ficha e preenchimento do parecer](../src/components/candidate-profile.tsx) · [Template e versionamento](rga-homologacao-disc-parecer.md)
- O guard exige papel de recrutamento, organização e participação ativa com vaga na criação, contato identificável e sem retenção ou confidencialidade bloqueante, token com hash, expiração, revogação e versão do questionário na leitura, limite de solicitações e revisão concorrente. A simulação exige a organização de teste e e-mails fictícios `.invalid` na emissão e no acesso. O caminho real exige manifesto em `RGA_DISC_APPROVED_KEY` com versão não provisória, a versão exata do questionário, engine `sum-ranks-4-1`, finalidade `recruiting`, modalidade `remote`, revisão humana, metadados de edição, manual, evidência, licença e aprovação, e 40 IDs mapeados. O lock transacional compara snapshots por organização e versão. A checagem confirma o formato e a consistência do registro. A autoridade das referências e a autorização de uso dependem de validação documental. [Controle da Central](../src/app/%28app%29/disc/actions.ts) · [Formulário do candidato](../src/components/candidate-disc-form.tsx) · [Servidor DISC](../src/server/native-disc.ts)

## 2. Procedência e fontes

A auditoria confirma a continuidade entre os 40 cabeçalhos da RGA e o código. O índice operacional, as fórmulas, os templates e as decisões históricas identificam como a RGA usou o material. Faltam nome comercial e edição rastreáveis, autor ou adaptador técnico do instrumento exato, editora ou titular, manual autenticado e cadeia de autorização da versão usada pela RGA.

### Correspondências documentais localizadas

| Fonte consultada em 06/12/2026 | Acesso e achados | Limite para a decisão |
| --- | --- | --- |
| Maria Alexandra Machado Wanderley Melo, CEFOSPE e Secretaria de Administração de Pernambuco, *Identificação de Talentos e Habilidades*, PPA módulo IV, pp. 39–40, PDF com metadados de 2022. [Apostila pública](https://www.cefospe.pe.gov.br/images/media/1665420200_Apostila%20PPA%20Mod%20IV%20Identificacao%20de%20talentos%20e%20habilidades.pdf#page=39) | Material didático de acesso público. Confirmei por comparação posicional 39 de 40 itens na mesma ordem e a regra didática de somar colunas D/I/S/C. A posição `g4-i4` tem “Minucioso” na apostila e “Analítico” na RGA. A apostila inclui autoconhecimento para preparação para aposentadoria. | A publicação identifica sua autora, sem estabelecer autoria original, titularidade, licença de digitalização ou edição da RGA. O gráfico didático tem marcações pares e o texto prioriza o maior valor. Isso não fundamenta empates, diferenças pequenas, uso profissional remoto ou validade de seleção. |
| Ueslei Santos Moura de Jesus, Márcia Figueredo D’Souza e Iza Angélica Carvalho da Silva, *Perfil comportamental DISC no gerenciamento de resultados*, RAGC v. 17, 21/11/2024, Quadro 3, p. 11. [Artigo](https://revistas.fucamp.edu.br/index.php/ragc/article/view/3604) · [Quadro](https://revistas.fucamp.edu.br/index.php/ragc/article/download/3604/2314#page=11) | Artigo de acesso público. Os 40 adjetivos coincidem, com os eixos nomeados na tabela. A ordem usa os grupos da RGA na sequência 1, 2, 5, 7, 9, 3, 4, 6, 8, 10. Os autores descrevem uma adaptação de Matos e um estudo sobre gerenciamento de resultados com 30 gestores do Nordeste, em amostra de conveniência. | É evidência brasileira de uso de um conjunto de palavras em outro estudo. O desenho não produz manual do ATS, licença sobre o instrumento, população normativa de candidatos, teste de confiabilidade da edição RGA, validação de desempenho no trabalho ou equivalência remota. A publicação no periódico não resolve direitos sobre material de terceiros. |
| Jorge Fernandes de Matos, *Análise dos aspectos comportamentais através da ferramenta DISC*, Iscte, 2008, orientação de Abdul Kadir Suleman, depósito em 2010. [Registro e dissertação](https://repositorio.iscte-iul.pt/entities/publication/9095ee03-44ff-4963-bbf6-8620799900b3) | Dissertação de acesso aberto. A seção 2.3 descreve 24 grupos com escolha dos dois extremos, remete ao formulário e-Talent no anexo C e descreve três gráficos. A seção 2.6 relata evidência alheia para software DISCUS. | A referência bibliográfica do artigo não transforma a adaptação de dez grupos e ranking completo em produto e-Talent. A dissertação não comprova chave, licença, validade, titularidade ou equivalência remota de `rga-disc-1`. |
| John Wiley & Sons, *Everything DiSC Research Report*, 2013, e *Common Language Program*, página do fornecedor consultada sem data editorial indicada. [Relatório técnico](https://www.discprofile.com/cms/media/doc/ed/research/research-report.pdf) · [Orientação do fornecedor](https://llms.everythingdisc.com/common-language-program) | Relatório público com copyright Wiley. Há evidência de confiabilidade e validade para as escalas e versões estudadas pelo fornecedor. A orientação situa Everything DiSC em desenvolvimento e comunicação e desaconselha seleção. | O produto é distinto. Resultados de confiabilidade, direito de uso, licença e finalidade não se transferem ao questionário da RGA. |

A convenção de colunas é corroborada por materiais relacionados e pela planilha auxiliar. A cadeia entre esses materiais e uma edição licenciada do instrumento no ATS não foi demonstrada. Qualquer correspondência por item que se inferisse da apostila, do artigo ou dos cabeçalhos continuaria experimental. A tabela de ordem acima registra o que existe no software. A auditoria não apresenta uma chave oficial para os 40 itens.

### Pesquisa revisada por pares

Todas as fontes desta seção foram consultadas em **06/12/2026**. O acesso ao texto ou resumo diz respeito à publicação, sem conceder direito de reproduzir instrumentos.

| Estudo | Condição de acesso e contribuição | O que fica em aberto para a RGA |
| --- | --- | --- |
| Martinussen, Richardsen e Vårum, *Validation of an ipsative personality measure (DISCUS)*, 2001. [DOI](https://doi.org/10.1111/1467-9450.00253) · [Resumo](https://pubmed.ncbi.nlm.nih.gov/11771810/) | Resumo público. Em amostra de 103 universitários, as versões ipsativa e normativa do DISCUS não se mostraram equivalentes. Os quatro eixos se relacionaram a combinações de traços do Big Five. | DISCUS é outro instrumento e a amostra não é uma norma brasileira de candidatos. |
| Brown e Maydeu-Olivares, *How IRT Can Solve Problems of Ipsative Data in Forced-Choice Questionnaires*, 2013. [Manuscrito de acesso público](https://kar.kent.ac.uk/30530/) | Descreve modelagem Thurstoniana de escolhas forçadas e condições para estimar escalas a partir desse formato. | Ausência de parâmetros calibrados para os itens da RGA. A modelagem não descobre a titularidade ou o gabarito do formulário. |
| Speer, Tenbrink, Wegmeyer, Delacruz e Chawota, *It's All Relative: Degree, Causes, and Impact of Ipsativity on Forced-Choice Personality Tests*, 2026. [DOI e acesso do editor](https://doi.org/10.1111/ijsa.70053) | Discute como instrumento e método de pontuação alteram a ipsatividade. A soma apresentou efeitos mais fortes do que a TRI nas comparações estudadas, com efeitos residuais em parte das aplicações da TRI. | A soma fixa do ATS é um caso estrutural de dependência entre eixos. O artigo não estima parâmetros, precisão ou validade para esta edição. |
| Salgado, Anderson e Tauriz, *The validity of ipsative and quasi-ipsative forced-choice personality inventories for different occupational groups: A comprehensive meta-analysis*, 2015. [DOI](https://doi.org/10.1111/joop.12098) · [Repositório](https://bura.brunel.ac.uk/handle/2438/10407) | Registro e manuscrito disponíveis. Meta-análise de validade de critério por grupos ocupacionais, com resultados mais favoráveis para inventários quase ipsativos nas comparações agregadas. | Estimativas de inventários dos estudos não autorizam ranking ou predição com a soma de dez grupos do ATS. |
| Sackett, Zhang, Berry e Lievens, *Revisiting Meta-Analytic Estimates of Validity in Personnel Selection: Addressing Systematic Overcorrection for Restriction of Range*, 2022. [DOI](https://doi.org/10.1037/apl0000994) · [Resumo público](https://pubmed.ncbi.nlm.nih.gov/34968080/) | Reexamina a validade de métodos de seleção e estima desempenho da entrevista estruturada entre os métodos avaliados. Sustenta o uso de entrevista com rubrica como alternativa enquanto o DISC está bloqueado. | A estimativa agregada não estabelece a validade de uma entrevista específica da RGA nem autoriza este DISC. |
| Frazier et al., *Increasing the reliability of ipsative interpretations in neuropsychology: a comparison of reliable components analysis and other factor analytic methods*, 2004. [DOI](https://doi.org/10.1017/S1355617704104049) · [Resumo público](https://pubmed.ncbi.nlm.nih.gov/15327736/) | Mostra que a precisão das diferenças de escores depende do instrumento e de como são compostas as medidas. A aplicação estudada é neuropsicológica. | Uma regra de empate aritmético pode ser reproduzida. Tratar diferenças próximas como substantivas requer precisão, covariância dos erros e regra documentadas para o instrumento. O estudo não fornece um corte para a RGA. |
| Chuah, Drasgow e Roberts, *Personality assessment: Does the medium matter? No*, 2006. [DOI](https://doi.org/10.1016/j.jrp.2005.01.006) · [Resumo institucional](https://experts.illinois.edu/en/publications/personality-assessment-does-the-medium-matter-no/) | Compara administração em papel, laboratório informatizado e internet sem supervisão para as escalas da pesquisa. A comparação empírica é específica do contexto e das escalas. | Equivalência depende do instrumento, da população, da interface e da supervisão. |
| Vecchione, Alessandri e Barbaranelli, *Paper-and-Pencil and Web-Based Testing: The Measurement Invariance of the Big Five Personality Tests in Applied Settings*, publicação eletrônica 2011, volume de 2012. [DOI](https://doi.org/10.1177/1073191111419091) · [Resumo público](https://pubmed.ncbi.nlm.nih.gov/21862530/) | Compara candidatos em papel e online sem supervisão com uma medida Big Five, com médias latentes ligeiramente maiores no grupo web. | A comparação no contexto de seleção não valida o formato remoto de outro questionário nem estabelece uso assíncrono por link para o ATS. |

Faltam evidências desta edição sobre confiabilidade das escalas e dos contrastes, validade de construto, validade de critério para seleção, equidade, população normativa brasileira e equivalência do formato remoto pretendido. A soma fixa de 100 induz dependência entre eixos. Um valor maior descreve a posição no conjunto de escolhas da pessoa, com alcance limitado. Não há base para percentis, comparação normativa entre candidatos ou rótulo de aptidão. A menção a Marston documenta uma tradição teórica, sem identificar a autoria do instrumento. [Registro editorial de *Emotions of Normal People*](https://www.routledge.com/Emotions-Of-Normal-People/Marston-Moulton/p/book/9781138882577)

## 3. CFP, SATEPSI e direitos de uso

| Fonte primária consultada em 06/12/2026 | O que sustenta | Limite |
| --- | --- | --- |
| CFP, Resolução nº 31 de 15/12/2022, DOU de 16/12/2022. [Legislação SATEPSI](https://satepsi.cfp.org.br/legislacao.cfm) · [Publicação do CFP](https://site.cfp.org.br/nova-resolucao-do-cfp-destaca-diretrizes-para-a-avaliacao-psicologica/) | Norma pública de avaliação psicológica e SATEPSI. Define requisitos técnicos e avaliação de instrumentos e modalidades. | A norma geral não identifica, licencia ou valida o formulário da RGA. |
| CFP, SATEPSI, listas públicas dinâmicas. [Favoráveis](https://satepsi.cfp.org.br/testesfavoraveis.cfm) · [Desfavoráveis](https://satepsi.cfp.org.br/testesDesfavoraveis.cfm) · [Não avaliados](https://satepsi.cfp.org.br/testesNaoAvaliados.cfm) · [Não privativos](https://satepsi.cfp.org.br/testesNaoPrivativos.cfm) · [FAQ](https://satepsi.cfp.org.br/faq.cfm) | Os favoráveis são utilizáveis por profissional habilitada conforme a edição, condições do manual e modalidade. O CFP veda o uso profissional pela psicóloga de teste psicológico desfavorável ou da lista de não avaliados. A lista de não privativos não implica avaliação da qualidade psicométrica pela CCAP. Sem identificação da edição exata, a dúvida de enquadramento deve ser tratada com o CRP/CFP. | Os formulários públicos de pesquisa incluem verificação humana. A consulta a páginas, orientações e registros indexados não atribui situação cadastral inequívoca ao formulário RGA. Ausência de correspondência inequívoca não é prova de parecer desfavorável nem de enquadramento como não privativo. |
| CFP/CCAP, *Nota Pública sobre uso de testes psicológicos em diferentes modalidades*, assinada em 30/09/2026, divulgação de 16/10/2026. [Nota pública](https://site.cfp.org.br/wp-content/uploads/2026/10/SEI_3109216_Nota_Publica-1.pdf) | Documento público. Informatizado no contexto presencial e online remoto são modalidades diferentes. Aplicação remota de teste psicológico exige indicação dessa modalidade no SATEPSI e condições do manual. Estudos de equivalência devem ser apresentados pelo titular técnico. | Um formulário online existente, uma licença de software ou um aceite operacional não comprovam aprovação remota. |
| Presidência da República, Lei nº 13.709/2018 (LGPD) e Lei nº 9.610/1998 (direitos autorais). [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm) · [Direitos autorais](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm) | Textos públicos. Finalidade, necessidade, transparência, segurança, não discriminação e direitos do titular devem ser endereçados. Acessar uma publicação e obter autorização para reproduzir, adaptar ou distribuir um instrumento são atos distintos. | Base legal e papéis, aplicabilidade de regras sobre dados sensíveis, uso em seleção, licenças e direitos contratuais exigem análise concreta pelo responsável técnico e jurídico da RGA. |

Se o instrumento for privativo, a RGA precisa comprovar a edição e a modalidade para o exercício da profissão e atribuir responsabilidades a profissional habilitada. Se for enquadrado como recurso não privativo, deve documentar fundamento científico, limites de uso e enquadramento aplicável. Consentimento para participar não substitui licença do titular, modalidade autorizada, base legal adequada ou validade de seleção. As licenças AGPL do código e de projetos técnicos mencionados no ADR cobrem seus próprios materiais conforme seus termos. Elas não estabelecem licença sobre o questionário, adaptação, normas ou relatórios de terceiros.

## 4. Piloto voluntário e riscos de uma liberação prematura

O PR #73 cria um modo sem pontuação, restrito à emissão por ADMIN na organização configurada, à participação ativa e à vaga cujo estado difere de `CLOSED`. O código inclui vagas internas ou em outros estados permitidos pelo predicado. Mantém a simulação fictícia como caminho próprio, separa a renovação de convites do piloto e do fluxo oficial e exclui os três eventos experimentais de webhooks. Na submissão, exige adesão explícita e grava marcador e versão do termo, com `submittedAt` e evento transacional. Grava respostas e rascunho vinculado à participação. Resultado analítico, ações de revisão e uso no parecer estão bloqueados nesse modo. O link é copiável e o WhatsApp exige ação manual, sem disparo automático de e-mail no caminho da interface. Isso é evidência de isolamento funcional no diff.

O piloto em candidatos reais requer decisão separada de privacidade e finalidade. A exibição do nome no link identifica o cadastro, sem comprovar a identidade de quem respondeu. O checkbox começa como estado local a cada carregamento. O servidor exige o aceite nas ações de gravação e registra a versão na submissão, sem trilha autônoma imutável de conteúdo, prazo e aceite inicial. A leitura/submissão também não revalida o status da vaga ou da participação como na emissão. São itens a resolver em outra autorização, antes de considerar coleta real. O PR #73 não integra esta branch e não foi usado para aplicar questionários nesta auditoria.

| Risco | Implicação | Condição de controle |
| --- | --- | --- |
| Metodológico | O cálculo legado e o atual fornecem perfis distintos para as mesmas respostas. Pontuações de soma fixa e diferenças pequenas podem ser interpretadas como mérito ou aptidão. | Fonte primária, vetores oficiais, documentação de precisão e política de interpretação. Preservar escolha humana, sem classificação de candidatos a partir do DISC. |
| Jurídico e ético | A edição pode ter restrições de reprodução, aplicação digital, finalidade ou responsabilidade técnica. Em recrutamento, adesão pode ser percebida como obrigatória e aumentar risco de discriminação. | Contrato auditável, análise CFP/CRP quando aplicável, revisão de privacidade, canal de direitos, ausência de desvantagem pela recusa e explicitação de finalidade e destinatários. |
| Operacional | Manifesto estruturalmente válido pode descrever referências sem autoridade. A inferência do leitor sobre o sentido do gráfico ou de um parecer pode sobreviver à revogação do link. | Aprovação documental antes de configurar, vínculo explícito à versão vigente e histórico de decisão. Manter registros protegidos, emissão humana, revogação e política de retenção. |
| Dados | Aplicação por link associa respostas à vaga e pode transmitir dados a arquivos ou terceiros. O legado tem campos pessoais que não são necessários para o cálculo. | Minimizar coleta, revalidar acesso no servidor, evitar transferência de respostas, restringir compartilhamento e documentar guarda, descarte e exportação. Data de nascimento fica fora do cálculo e não entra no formulário sem necessidade demonstrada. |

## 5. Documentos que a RGA precisa apresentar

1. **Identidade da edição.** Exemplar autorizado do instrumento e do manual, título exato, autores e adaptadores brasileiros, editora/titular, data, edição e histórico de alterações. Demonstrar o vínculo de `rga-disc-1`, inclusive “Analítico”, com a edição licenciada.
2. **Especificação de correção.** Gabarito oficial dos 40 itens, ordem/IDs, pesos e transformações quando aplicáveis, regras de ausência ou repetição, priorização, empates, diferenças próximas, gráficos e interpretação. Entregar vetores sintéticos ou anonimizados do responsável com resultados reproduzíveis.
3. **Direitos.** Contrato ou declaração do titular autorizando reprodução/digitalização, adaptação e uso comercial pela RGA para recrutamento, modalidade remota aplicável, geração e compartilhamento de relatórios e uso do motor próprio ou API do fornecedor. Confirmar territórios, vigência, sublicenças e permissões para armazenar itens e respostas.
4. **Evidência científica.** Manual e estudos da mesma edição sobre construto, precisão e estabilidade, interpretação de diferenças, normas com população, período e amostragem, evidência brasileira, validade para finalidade de seleção e análise de equidade. Confirmar se a população da RGA é compatível.
5. **Modalidade e responsabilidade.** Prova de aprovação/classificação aplicável, inclusive consulta identificável do SATEPSI e manual com modalidade, quando couber. Em caso de dúvida, posicionamento do CRP/CFP. Demonstrar autorização e equivalência para a aplicação efetiva por link assíncrono, supervisão quando requerida, dispositivos e medidas de acessibilidade. Registrar a profissional responsável e a aprovação interna.
6. **Tratamento de dados.** Aviso e termo com finalidade, base legal validada, destinatários, operadores, período de retenção, canal da RGA e direitos. Registro próprio de versão, conteúdo, identidade e horário de aceite com trilha protegida. Se o fornecedor hospedar o teste, incluir regras de exclusão, segurança e transferência de dados.

Sem essa cadeia de evidência, o padrão de palavras e as faixas da planilha não permitem produzir um gabarito legítimo. A rota operacional é manter entrevista estruturada e critérios de vaga com revisão humana, e restringir este DISC à simulação fictícia. Um instrumento alternativo requer diligência própria sobre edição, finalidade, licença e modalidade.

## 6. Alterações condicionais e validação

| Ponto | Arquivos a considerar somente após documentação e autorização |
| --- | --- |
| Motor, cálculo e exibição | `src/lib/native-disc.ts`, `src/server/native-disc.ts`, `src/app/(app)/disc/page.tsx`. Tratar resultados de cada eixo e empates segundo o manual. Se a regra não for compatível com `sum-ranks-4-1`, criar versão explícita, com vetores de referência. |
| Termo no fluxo nativo | `src/app/avaliacao-disc/actions.ts`, `src/components/candidate-disc-form.tsx`, `prisma/schema.prisma` e migração aditiva, se necessária. Confirmar identificação adequada com coleta mínima, aceite inicial antes de salvar dados, termo versionado imutável e trilha de retirada. |
| Convite, envio manual, parecer | `src/app/(app)/disc/actions.ts`, `src/components/native-disc-controls.tsx`, `src/server/native-disc.ts`, `src/components/candidate-profile.tsx` e testes de parecer. Garantir organização, participação ativa, vaga aberta, versões vigentes e revogação nas transições. Habilitar copiar, envio manual e prefill somente após revisão do resultado autorizado. |
| Testes de regressão | `tests/rga-native-disc.test.ts`, `tests/rga-talent-disc.test.ts`, testes de avaliação, de parecer e de autorização existentes. Usar dados fictícios e PostgreSQL local descartável. |

Nesta categoria, preservar os arquivos de runtime acima e o questionário aprovado para simulação. Proteger especialmente `RGA_DISC_APPROVED_KEY`, `RGA_DISC_TEST_ORG_ID`, históricos e migrações existentes. `Dockerfile`, `cloudbuild.yaml`, workflows, permissões, cache, rollback e manifestos npm ficam fora do escopo da mudança documental.

Na eventual liberação, os testes devem confrontar vetores do manual, respostas incompletas, ordens inviáveis, diferenças pequenas sem corte improvisado, todos os tipos de empate e vínculo entre gráfico e pontuação. Cobrir expiração, revogação, isolamento multi-organização e de participação, vaga encerrada, concorrência, retirada de consentimento, trilha de versão, proteção de simulação/piloto e impossibilidade de usar resultado sem revisão no parecer. Conferir exportações, versão histórica, ausência de mensagens e efeitos automáticos, acessibilidade e modalidade com dados fictícios. Reproduzir os comandos de CI sem acesso a Neon ou a provedores de comunicação.

### Evidências de execução em 06/12/2026

| Verificação | Resultado |
| --- | --- |
| `npm ci` | Passou com o lockfile da revisão auditada, no Node 24.22.3 e npm 11.19.1. |
| `npm run typecheck` | Passou. |
| `npm test` | 107 arquivos e 1.118 testes passaram, sem skips, com migrações no PostgreSQL 17.12 descartável em loopback. |
| Testes específicos | `npm test -- tests/rga-native-disc.test.ts tests/rga-talent-disc.test.ts` passou com 15 testes em outra base local descartável. |
| `npm run build` | Passou em produção com os valores sintéticos de aplicação e a configuração de rede e certificados do executor. A primeira tentativa no próprio código-base de `homolog` omitiu o proxy e o certificado local ao isolar o ambiente, e falhou ao buscar o Google Fonts. A repetição com o ambiente de rede restaurado passou sem mudança de código. |
| Comparação e diff | Os seis vetores sintéticos reproduziram as somas e empates descritos. O diff desta branch contém só documentação. `git diff --check` passou. |

A entrega corrige a descrição desatualizada do manifesto no ADR e registra a evidência nova de procedência e a divergência de cálculo. O motor, as regras de pontuação, a interface aprovada, o histórico e os dados continuam no estado auditado. Não houve coleta com voluntários, acesso ao Neon real, convite, disparo de mensagem, merge ou deploy.

**Recomendação de produção:** manter o DISC da RGA bloqueado para candidatos reais, inclusive para gerar gráfico, pontuação ou interpretação em parecer. Preservar a simulação fictícia isolada. Retomar a decisão com manual e gabarito da edição exata, licença, finalidade e modalidade comprovadas, evidência adequada e aprovação humana documentada.
