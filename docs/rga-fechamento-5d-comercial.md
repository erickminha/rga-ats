# Fechamento 5D — Comercial, financeiro e garantia

Base `homolog` no commit `0795e8f`. Implementação na branch `feat/rga-comercial-fechamento-funcional`. Verificação local em 28/11/2026 com dados fictícios, PostgreSQL 16 descartável e Chromium. O ciclo 5D usa o mesmo Next.js, Prisma, serviços, banco e armazenamento privado da aplicação.

## Auditoria funcional

| Seção | Verificação e encaminhamento |
| --- | --- |
| Dashboard | Abertura autenticada e contadores de origem no banco. O atalho para Comunicados integra a branch de auditoria. |
| Empresas | Cadastro e persistência pelo formulário existente. A ficha abre oportunidades filtradas pelo cliente. |
| Vagas | Criação do rascunho com empresa associada e vínculo da vaga existente com o contrato. |
| Banco de talentos | Lista, busca e entrada pela ficha. Currículos e sincronização ficam com a frente 5A–5C, com revalidação externa pendente. |
| Funil e triagem | Lista, entrada na busca por candidatos, cadastro da participação, mudança para contratação e tela de revisão. |
| Agenda | A Agenda mantém as transcrições pendentes visíveis no estado vazio e encaminha recrutadores ao agendamento pelo funil. Foram exercitados descarte, agendamento manual e acesso restrito no celular. Integração externa de calendários depende de configuração. |
| Central de Tarefas | Cadastro de seguimento na oportunidade, projeção na central e testes de autorização e conclusão. |
| Central DISC | Abertura e suíte da base. A asserção do teste foi corrigida para liberar o TypeScript. |
| Pareceres | Entrada pelo candidato e seção de finalistas na vaga. A edição, exportação e o envio continuam cobertos pela frente 5B–5C e por cenários próprios. |
| Relatórios | Estado sem participações, construtor e CSV, além do contador com oferta fictícia em rascunho. |
| Indicações | Registro via formulário em português, persistência do vínculo de indicação, abertura da ficha e conferência na lista. |
| Comunicação | Atalho do painel, rascunho persistido e ausência de transporte. O envio foi exercitado com provedor simulado. |
| Configurações | Telas de organização, dados, e-mail e integrações. O 5D oferece configuração própria para regras, planos, impostos e permissões. |
| Modelos de avaliação | Entrada administrativa de competências, pareceres e referências. Cadastro e persistência de um modelo de competências após recarregar. |
| Administração de usuários | Página de equipe e configuração das permissões independentes de Comercial e Financeiro. |
| Portal do candidato | Acesso externo com candidatura fictícia e token de teste. |
| Portal do cliente | Acesso por link de compartilhamento de empresa e vaga fictícias. Os títulos e totais por vaga foram confirmados no celular. O retorno de um cliente pela shortlist ainda pede homologação. |

A auditoria corrigiu o acesso e a confirmação de envio dos Comunicados, os controles de relatório no estado vazio, a contagem de ofertas enviadas, a apresentação das vagas no portal do cliente e textos sem tradução. A Agenda passou a encaminhar para agendamento e manteve a fila de transcrições no estado vazio. O inventário, as causas e os percursos verificados estão no [PR de auditoria funcional](https://github.com/erickminha/rga-ats/pull/58).

## Operação comercial

- **Central comercial**. Oportunidades por empresa e responsável, etapas comerciais, previsão de fechamento, notas de negociação e atividades registradas na Central de Tarefas. A ficha da empresa abre a central já filtrada.
- **Propostas**. Numeração por organização, revisão numerada, duplicação, identificação do cliente pelo cadastro da empresa, condições e PDF. A edição acontece em rascunhos. A numeração, os honorários e as condições de uma versão aceita permanecem no registro do aceite. Duplicar após um aceite abre uma nova oportunidade.
- **Envio e aceite**. A Resend anexa o PDF da versão enviada e registra quando o provedor aceita a solicitação. Há registro de envio por outro canal, evidência de aceite e recusa. O aceite é um registro comercial.
- **Contratos**. A conversão de uma proposta aceita registra objeto, vigência, condições de pagamento e cancelamento, responsabilidades, garantia e evidência do aceite do contrato. O valor do recrutamento avulso vem da proposta aceita, com piso e desconto acordados. O ajuste justificado permanece disponível para planos e para a conversão de propostas históricas com valor fixo. O PDF do contrato inclui os termos originais e fica em armazenamento privado.
- **Vagas**. Uma vaga da empresa pode ser vinculada ao contrato após ser cadastrada no fluxo existente. Uma requisição pode consumir mais de uma unidade. A alteração da empresa de uma vaga já contratada é bloqueada para preservar o histórico.
- **Planos recorrentes**. O contrato congela mensalidade, franquia, excedente, condições de acúmulo e renovação. As condições do plano requerem aceite explícito. O histórico identifica franquia disponível, consumo e excedentes por ciclo. A renovação manual inclui evidência. A execução agendada respeita somente a renovação automática aceita.

### Referências para configuração pela RGA

| Precificação sugerida | Referência a confirmar |
| --- | --- |
| Vagas operacionais | 40% do salário por vaga |
| Vagas administrativas | 50% do salário por vaga |
| Vagas de liderança | 60% do salário por vaga |
| Cancelamento e cancelamento após entrevistas | 40% e 50% do valor contratado, respectivamente |
| Prazo de garantia | 30 dias corridos após o início efetivo |

| Plano mensal sugerido | Referência a confirmar |
| --- | --- |
| Essencial | R$ 690 e 1 vaga por ciclo |
| Avançado | R$ 1.290 e 2 vagas por ciclo |
| Premium | R$ 2.490 e 5 vagas por ciclo |

A administração confirma e cadastra os valores, vigências e condições aplicáveis no espaço de trabalho. Na proposta avulsa, a lista suspensa mostra os percentuais das regras ativas. A opção **Outro percentual** permite informar a taxa negociada para aquela contratação. A regra selecionada copia também o piso antes do desconto, o desconto e as condições. O contrato avulso usa o cálculo da versão aceita, com o percentual e o salário de referência exibidos no PDF. As regras e planos editados afetam seleções novas. Acúmulo e renovação começam desmarcados no cadastro de planos.

## Financeiro, garantia e reposição

- **Contas a receber**. A conversão gera parcelas do contrato em uma transação. Serviços avulsos aceitam parcelas mensais com divisão exata dos centavos ou cronograma de datas e valores individuais. Planos geram mensalidades conforme o ciclo. As chaves por contrato impedem duplicação ao reprocessar. Pagamentos, descontos e cancelamentos são movimentos de histórico com saldo atualizado na mesma transação.
- **Cobranças**. A lista filtra por empresa, situação e vencimento. O WhatsApp prepara texto e link, com o envio confirmado pelo usuário no aplicativo. A Resend registra a tentativa e o resultado reportado pelo provedor. A negociação e a confirmação de pagamento ficam disponíveis na conta.
- **Notas fiscais**. Registro de nota já emitida, com número, data, valor, contrato, cliente, situação e PDF privado. O cancelamento do registro guarda motivo e histórico.
- **Indicadores**. Caixa usa a data dos recebimentos, contratado usa aceites do período e faturado usa notas emitidas. O saldo atual e o vencido usam o período de vencimento. Há filtros por mês, ano e empresa, exportação CSV, caixa por cliente e vaga, receita recorrente, ticket médio, despesas operacionais e estimativa de impostos e receita líquida. O agregado contratado de plano usa os ciclos da vigência inicial. Recebimentos sem vaga específica aparecem em um grupo próprio.
- **Garantia**. É derivada de uma contratação existente no funil. O início efetivo é registrado no 5D e se mantém vinculado à mesma participação. A garantia preserva a vaga original e termina ao alcançar a data de vencimento. Reposição guarda motivo, condição de cobrança, vaga substituta e histórico. O valor vem da condição contratual registrada para dentro ou fora da vigência. Uma cobrança aplicável é gerada quando a reposição recebe a vaga substituta.
- **Cancelamento**. Registra a data e o motivo, liquida apenas os saldos com vencimento depois da data do cancelamento e cria a multa contratual, quando aplicável. O caixa preserva pagamentos já registrados.

## Dados e migrações

| Dados | Relações e invariantes |
| --- | --- |
| `CommercialDeal`, `CommercialProposal`, `CommercialCounter` | Empresa, contato comercial, usuário responsável, histórico de versões, numeração por organização e um aceite por oportunidade. |
| `CommercialPricingRule`, `CommercialPlan` | Configurações por organização com cópia dos termos efetivamente selecionados. |
| `CommercialContract`, `CommercialContractJob`, `CommercialPlanPeriod` | Proposta aceita, vagas existentes, condições originais e histórico de ciclos. |
| `CommercialReceivable`, `CommercialMovement`, `CommercialContactAttempt` | Empresa através do contrato, vaga quando atribuída, vencimentos, movimentos e tentativas. Valores persistidos em `DECIMAL`. |
| `CommercialInvoice`, `CommercialExpense`, `CommercialTaxRate` | Notas e PDFs privados, despesas e vigência das estimativas. |
| `CommercialWarranty`, `CommercialReplacement` | Participação de recrutamento, vaga original preservada, vaga substituta e valor contratual aplicável. |
| `CommercialGrant`, `Task`, `StoredFile`, `Event` | Permissões independentes, tarefas reutilizadas, documentos autenticados e trilha de ações na mesma transação dos registros. |

A migração `20261128160000_rga_commercial` adiciona as tabelas, índices, chaves e o vínculo opcional em `Task`. A migração `20261128161000_rga_commercial_warranty_origin` acrescenta a referência estável à vaga original e preenche a partir da participação quando a primeira migração já tem dados. As rotas comerciais e financeiras mantêm consultas por organização. O download genérico do ATS não atende arquivos comerciais ou fiscais.

Pontos de integração com a frente 5A–5C. A migration do 5D deve ser preservada como incremento na hora de reconciliar `prisma/schema.prisma`. A integração na navegação fica em `layout.tsx` e `sidebar.tsx`, e a projeção das tarefas fica no trecho `loadTasksPage`. O cadastro e o vínculo de empresas preservam o caminho existente. As ações comerciais são próprias do módulo. A implementação aproveita a contratação gravada pelo funil sem alterar serviços DISC, sincronização, sessão ou ações globais. O PR #43 de auditoria inicial do DISC é uma revisão distinta. Em 29/11/2026, as duas branches integravam sem conflito com a `homolog` em `e314cb2`. Desde a base inicial, a `homolog` acrescentou apenas documentos de planejamento do módulo 6.

## Aceite local e evidências

A aplicação foi executada em ambiente local, sem disparos reais, com bancos separados para a aplicação, a auditoria e as suítes. Os exemplos usam empresas, candidatos, contatos, PDFs e valores fictícios.

O percurso completo foi executado duas vezes em Chromium, em desktop com 1.440 × 980 e no celular com 390 × 844, usando empresas e candidatos fictícios distintos. Cada execução cadastrou empresa com CNPJ, oportunidade, tarefa, proposta e contrato. A vaga foi cadastrada no fluxo existente e vinculada ao contrato de R$ 1.000,01. O pagamento de R$ 200,00 deixou R$ 800,01 em aberto. O segundo pagamento zerou o saldo. O PDF da nota foi baixado e comparado com o arquivo enviado. A rota genérica devolveu 404 para a nota e para o contrato. O CSV confirmou R$ 1.000,01 em caixa.

A contratação foi confirmada no funil. O 5D registrou início efetivo, garantia e reposição com vaga substituta e isenção contratual. No celular, o percurso começou pelo menu Mais opções e incluiu os mesmos lançamentos e downloads. Também foram verificados o filtro de oportunidades, a abertura da ficha, os indicadores e a largura do documento.

A revisão dos honorários testou o seletor de 40% cadastrado na organização e a opção de negociar 47,25% no celular. Sobre R$ 2.000,00 por vaga, o contrato e o PDF registraram R$ 945,00. A proposta de plano mostrou R$ 690,00 de mensalidade no PDF. Os testes de servidor conferiram a versão aceita, recusaram a troca de valor na conversão e exigiram nova seleção quando o percentual da regra mudou enquanto o formulário estava aberto. A jornada completa também foi repetida em desktop com o novo seletor.

| Verificação | Resultado |
| --- | --- |
| `npm ci` | Dependências instaladas e Prisma Client gerado. |
| `npx prisma validate` e migrações | Schema válido e migrações aplicadas pelo comando de implantação do repositório em PostgreSQL descartável. |
| `npm run typecheck` | Sem erros de TypeScript. |
| `npm test` | 1.115 testes aprovados em 107 arquivos. A suíte 5D inclui conciliação, total exato, histórico de versão, recorrência, autorização, documentos e Resend simulada. |
| `npm run build` | Build do Next.js concluído. |

- [Financeiro em desktop](evidencias-5d/financeiro-desktop.png)
- [Garantia e reposição em desktop](evidencias-5d/contrato-garantia-desktop.png)
- [Financeiro no celular](evidencias-5d/financeiro-celular.png)
- [Contrato e vaga substituta no celular](evidencias-5d/contrato-reposicao-celular.png)
- [Percentual negociado na proposta em celular](evidencias-5d/proposta-percentual-celular.png)

## Dependências externas e pendências

- **R2 privado e ClamAV**. A execução em ambiente implantado usa os parâmetros S3 do bucket privado Cloudflare R2 e o scanner ClamAV do ATS. O ensaio dos downloads e do upload usou armazenamento local privado. Falta repetir com o bucket e scanner de homologação.
- **Resend**. Configurar `RESEND_API_KEY` e `EMAIL_FROM` com remetente verificado. As mensagens comerciais foram testadas com Resend simulada. A aceitação pelo provedor não comprova entrega final. Uma falha ambígua do provedor requer conferir o histórico e o painel do provedor antes de abrir nova tentativa.
- **WhatsApp**. O teste valida a mensagem e a URL gerada, sem transmissão. O histórico registra o encaminhamento preparado.
- **Agendamento**. O agendador existente pode chamar `POST /api/cron/comercial` com `Authorization: Bearer <CRON_SECRET>`. A configuração do agendador e a verificação do ambiente implantado permanecem pendentes. A central permite conferir lançamentos e aplicar a renovação aceita manualmente.
- **Políticas da RGA**. Confirmar valores de referência, regras fiscais estimadas, cláusulas de cancelamento, vigência, cobrança de reposição e termos dos planos com a administração. A emissão fiscal e a assinatura eletrônica certificada ficam fora desta etapa.
- **Pós-admissional**. A participação e a data efetiva estão vinculadas para integração futura. A alteração do início já registrado e os termos de aditivo com recálculo de parcelas exigem desenho adicional.
- **Cobertura residual**. O painel financeiro materializa os recebimentos do período para agregação. Convém medir o volume na homologação antes de ampliar o histórico consultado. A auditoria de navegação e os percursos documentados não substituem a aceitação de cada configuração e integração externa com seus responsáveis.

Nenhum merge, deploy, ajuste de segredos ou alteração de infraestrutura integra esta entrega.
