# Auditoria inicial do módulo 5

Base de leitura em 28/11/2026: `homolog`, commit `0795e8f377e76295c8554e579040bb9a707ebd77`. O PR #42 está no topo da base. O PR #39 consolidou a jornada operacional e a sincronização de talentos, o #40 acrescentou a central DISC externa por profissional, o #41 entregou a central básica de tarefas e o #42 documentou os requisitos de ativação do instrumento. A base auditada está 14 commits à frente da revisão usada nas evidências anteriores de 5A, 5B e 5C.

## Evidência recuperada do DISC

A aba **DADOS** da planilha interna **Teste DISC (respostas)** foi consultada somente na linha de cabeçalhos. Os 40 itens existentes no questionário nativo aparecem nela, agrupados por dimensão. Os cabeçalhos de totais corroboram a associação dos adjetivos nessa planilha.

| Dimensão | Itens | Total nessa versão |
| --- | --- | --- |
| D | C:L | M, dominancia |
| I | N:W | X, Influente |
| S | Y:AH | AI, Estavel |
| C | AJ:AS | AT, Conformidade |

A planilha põe **Rigoroso** antes de **Experimentador**, ordem inversa à das duas últimas linhas de `src/lib/native-disc.ts`. Os cabeçalhos permitem confirmar a dimensão de cada adjetivo nessa planilha. A definição dos grupos apresentados, a regra histórica de empate e o cálculo executado pelo Apps Script exigem o formulário e o script associados à versão alvo.

O layout recuperado contém os campos textuais em BD e BE, enquanto o layout informado para o Apps Script usa BB:BE para pontuações e BF:BG para texto. Assim, a transcrição literal das faixas N:BA descritas para o script somaria campos de outras finalidades na planilha localizada. A aba administrativa `DISC's` em **Gestão de Trabalho** tem 27 colunas. **Aplicação-DISC - resultados**, identificada separadamente, corresponde ao instrumento de 25 grupos referido no escopo.

### Motor e entrada em operação

- `src/lib/native-disc.ts` exige dez permutações inteiras de 1 a 4, uma por grupo, e uma ocorrência de D, I, S e C em cada linha da chave. Isso implica 10 a 40 por dimensão e total 100. Com a chave de simulação, dez linhas `[4,3,2,1]` dão D=40, I=30, S=20 e C=10. Cinco pares de `[4,3,2,1]` e `[1,2,3,4]` dão 25 em cada dimensão. São vetores matemáticos de simulação.
- `src/server/native-disc.ts` salva a versão e a chave por convite. O formulário público em `src/app/avaliacao-disc/` usa token individual e salva respostas por revisão. O servidor calcula as somas e a interpretação local na submissão. Provedores configurados podem enriquecer o texto sob cotas. A revisão humana fecha o resultado. A simulação exige organização configurada e contato com e-mail fictício em `.invalid`.
- O fluxo nativo de `src/app/(app)/disc/` usa participação ativa e vaga. `src/server/talent-disc.ts` dá suporte a registros externos independentes com PDF interno e reaproveitamento autorizado. Um profissional sem participação ainda precisa do fluxo externo.
- `RGA_DISC_APPROVED_KEY` recebe versão, referência e mapeamento. O código valida a estrutura. A evidência administrativa precisa registrar versão, formulário e ordem efetiva, mapeamento, regra de somas e empates, exemplos de entrada e saída e autorização de uso profissional. A busca no Drive encontrou a planilha de respostas, sem acesso ao formulário e ao projeto Apps Script da versão BB:BG.
- As referências experimentais permanecem no [ADR de evolução metodológica](rga-disc-evolucao-metodologica.md).

## Situação inicial por frente

A classificação abaixo é da base lida. As evidências locais de PRs anteriores constam nos documentos de aceite e não elevam o nível para homologação na revisão atual.

| Funcionalidade | Nível | Evidência ou dependência |
| --- | --- | --- |
| 5A — Sincronização incremental, retomada e Texto CV | 2 | Cursor, transações por lote, tentativas e armazenamento no PR #39. Falta exercício na revisão corrente e conciliação dos erros de identidade. |
| 5A — Currículos Drive e armazenamento privado R2 | 2 | Há política de acesso e testes locais anteriores. Faltam validação de identidade do serviço, dependências de infraestrutura e teste operacional. |
| 5A — Preservação de alterações, deduplicação e histórico | 2 | Preservação e conciliação por identificador constam no fechamento. A conciliação histórica integral está pendente. |
| 5A — Consentimento, revogação e anonimização | 3 | Serviços e evidências anteriores disponíveis. Falta exercício na revisão corrente. |
| 5A — Agendamento, logs, recuperação de senha e e-mail | 2 | Processamento e recuperação simulada documentados. Entrega e agendadores na revisão publicada pendentes. |
| 5A — Backup e restauração | 2 | Procedimento no fechamento técnico. Ensaio de restauração isolada pendente. |
| 5B — Ficha, triagem, competências, modelos e referências | 2 | Fluxos existentes. Ficha institucional depende de conferência com a RGA. |
| 5B — DISC externo independente | 3 | Central por profissional, solicitações, cancelamento, resultado, validade, PDF e reaproveitamento. Validação corrente pendente. |
| 5B — DISC nativo ligado à vaga | 3 | Convite, rascunho, submissão, revisão e integração com parecer implementados. Uso real depende de confirmação da chave. |
| 5B — DISC nativo independente, expiração, revisão, envio, gráfico e PDF | 1 | O armazenamento nativo exige uma participação. |
| 5B — Pareceres por participação, PDF, versões e finalistas | 3 | Serviços e fluxo de seleção existentes. Validação corrente pendente. |
| 5B — Central de pareceres com pesquisa, filtros e pendências | 1 | A base entrega pareceres na ficha de seleção. |
| 5B — Apresentação, decisão e histórico | 3 | Geração de link, registro de envio, revisão de compartilhamento, retorno e trilha constam no PR #39. |
| 5C — Vagas, anúncio, portal, origem, lista, Kanban e agenda | 3 | Evidências locais anteriores. Validação corrente pendente. |
| 5C — Indicadores e filtros | 3 | Acompanhamento operacional com os filtros da seleção. Validação corrente pendente. |
| 5C — Comunicação, modelos e lembretes | 2 | Modelos e envio registrado existem. Operação central e lembretes adicionais pendentes. |
| 5C — Central de tarefas | 2 | Cadastro, edição, vencimento, responsável e conclusão no PR #41. Descrição, prioridade, checklist, recorrência, cancelamento, alertas e configuração de tarefas automáticas pendentes. |
| 5D — Propostas, contratos, planos, honorários e condições | 1 | Modelos dedicados ausentes no schema auditado. |
| 5D — Recebíveis, baixas, cobranças, notas fiscais e indicadores | 1 | Modelos dedicados ausentes no schema auditado. |
| 5D — Garantia e reposição | 1 | Modelos dedicados ausentes no schema auditado. |
| 5E — Ficha e documentos admissionais, admissão efetiva e garantia | 1 | Registro de contratação da seleção existe. Fluxo e modelos admissionais dedicados estão pendentes. |
| 5E — Ciclos de desempenho, modelos, gestor, autoavaliação, relatórios e histórico | 1 | Modelos dedicados ausentes no schema auditado. |
| 5F — Jornada integral | 1 | Jornada depende dos fluxos de comercial, financeiro, garantia e pós-admissão. |

Níveis: 1 — não implementada, 2 — parcialmente implementada, 3 — implementada sem validação nesta revisão, 4 — validada em homologação, 5 — aprovada operacionalmente pela RGA.

A auditoria inicial foi feita por leitura. Este registro altera somente documentação. Os comandos de dependências, Prisma, TypeScript, suíte, build, integrações em PostgreSQL descartável e navegador permanecem pendentes para a entrega executável.


## Evidências acrescentadas depois da leitura inicial

A RGA forneceu o formulário e o Apps Script da planilha que grava em BB:BG. O formulário e os cabeçalhos registram os itens em grupos de quatro na ordem D, I, S e C. O script soma blocos sucessivos de dez células, o que mistura dimensões. A RGA autorizou a soma por dimensão e empates explícitos em 28/11/2026. A configuração documentada, a matriz de itens e as evidências do fluxo independente estão no [PR #45](https://github.com/erickminha/rga-ats/pull/45), após a interpretação do [PR #44](https://github.com/erickminha/rga-ats/pull/44).

### Ensaio de backup e restauração do PostgreSQL

O ensaio usou PostgreSQL 16 em contêiner local com uma base de navegador preenchida exclusivamente com dados fictícios. Gere um dump em formato customizado com `pg_dump --format=custom`, registre a revisão do código e o histórico de migrações e mantenha o arquivo em armazenamento privado. Crie uma base vazia e isolada e execute `pg_restore --exit-on-error --no-owner` apontando explicitamente para o destino de teste. Use a mesma versão principal do PostgreSQL e confirme extensões e privilégios do destino. Valide a conectividade da aplicação na base restaurada antes de qualquer alteração de origem.

| Controle observado | Base de teste antes do dump | Base isolada após o restore |
| --- | ---: | ---: |
| Migrações concluídas | 53 | 53 |
| Organizações | 1 | 1 |
| Profissionais fictícios | 1 | 1 |
| Avaliações nativas revisadas | 3 | 3 |
| Autorizações vigentes | 1 | 1 |

Para uma restauração operacional no Neon, use o ponto de restauração e o procedimento de rollback já descritos no [fechamento técnico de 5A](rga-fechamento-5a-tecnico.md). Conferir referencial entre banco, objetos privados no R2 e links Drive, incluindo existência, titular, políticas e acesso por organização. O ensaio local valida o dump lógico e a leitura dos registros restaurados. A restauração no Neon e a integridade de objetos reais ainda carecem de evidência operacional.
