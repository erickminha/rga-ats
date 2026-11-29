# Fechamento do módulo 5 do RGA ATS

A [revisão definitiva do módulo 5](rga-fechamento-final-modulo-5.md) atualiza a sincronização do Texto CV, o Assistente RGA e os critérios de homologação deste registro.

## Integração

A revisão reúne a auditoria, a Central DISC, as centrais de tarefas, pareceres e comunicação, o fluxo comercial do PR #55 e a admissão e desempenho do PR #62. A base de integração foi `homolog` em `e314cb2`. Os commits posteriores ao PR #42 nessa base documentavam o módulo 6. As alterações desse planejamento foram preservadas.

[PR de integração #63](https://github.com/erickminha/rga-ats/pull/63) · [Inventário de arquivos alterados](https://github.com/erickminha/rga-ats/pull/63/files)

| Frente | PRs e evidências |
| --- | --- |
| Auditoria e restauração | [#43](https://github.com/erickminha/rga-ats/pull/43) |
| Interpretação e DISC independente | [#44](https://github.com/erickminha/rga-ats/pull/44), [#45](https://github.com/erickminha/rga-ats/pull/45) |
| Pareceres, tarefas e comunicação | [#46](https://github.com/erickminha/rga-ats/pull/46), [#47](https://github.com/erickminha/rga-ats/pull/47), [#53](https://github.com/erickminha/rga-ats/pull/53) |
| Comercial, financeiro e garantia | [#55](https://github.com/erickminha/rga-ats/pull/55) |
| Comunicados, relatórios, indicações e portal do cliente | [#58](https://github.com/erickminha/rga-ats/pull/58) |
| Admissão, garantia e desempenho | [#62](https://github.com/erickminha/rga-ats/pull/62) |

Os PRs #54 e #57 ficaram como histórico após a adoção do fluxo comercial do #55. A integração conserva um único modelo de proposta, contrato, recebível, garantia e reposição. A Central de Tarefas mantém o controle de acesso comercial ao ler, alterar, repetir e notificar tarefas vinculadas ao comercial.

## DISC nativo

O [formulário histórico](https://docs.google.com/forms/d/e/1FAIpQLScUn4ac69ECabILw3Yp5SOrgSydXZi_YorXadRCld6Z2AnrYw/viewform) e os cabeçalhos da planilha confirmam dez grupos, com as opções intercaladas por dimensão. O Apps Script somava faixas de dez colunas que misturavam dimensões. A RGA autorizou a soma por dimensão e a indicação explícita de empates. O [documento da chave](rga-disc-chave-historica.md) contém a versão, o mapeamento, a referência da autorização e os vetores fictícios. Uma avaliação completa totaliza 100 pontos, com 10 a 40 em cada dimensão.

A avaliação é autorrelatada e sua interpretação exige revisão humana. O cálculo determinístico, a interpretação de contingência local e os provedores opcionais permanecem separados. O DISC pode compor o parecer autorizado e a equipe continua responsável pelas decisões profissionais. A configuração real depende da revisão de homologação, do endereço público dos convites e da publicação da chave naquele ambiente.

## Matriz de aceite

Níveis usados nesta revisão. **1** ausente, **2** parcial, **3** implementada com aceite publicado pendente, **4** validada em homologação publicada e **5** aprovada operacionalmente pela RGA. A coluna de evidência distingue os testes locais da validação da revisão publicada.

| Ciclo | Funcionalidade | Nível | Evidência e pendência |
| --- | --- | ---: | --- |
| 5A | Sincronização paginada, incremental, retomada, importação de Texto CV e preservação de alterações manuais | 2 | Suítes locais com fontes de teste. Execução na revisão publicada, identidade do serviço e exceções históricas pendentes. |
| 5A | Deduplicação por identidade e conciliação histórica | 2 | Verificações por chave e prévia administrativa. A conciliação dos casos históricos ambíguos depende de prova de identidade e autorização. |
| 5A | Consentimento, revogação e anonimização | 3 | Regressões de isolamento e remoção em PostgreSQL descartável. |
| 5A | Currículo privado do Drive | 2 | Aplicação e controle de vínculo existentes. Abertura com a identidade de recrutamento e uma amostra autorizada pendentes. |
| 5A | Arquivos privados no R2 e verificação de arquivos | 2 | Upload e download privados exercitados localmente. Configuração do bucket conferida em leitura. Falta exercício integrado no Cloud Run com R2 e ClamAV. |
| 5A | Agendadores, logs, falhas e entrega de recuperação de senha | 2 | Testes de erros, cotas e transporte simulado. Agendamentos e entrega na revisão publicada pendentes. |
| 5A | Backup e restauração | 2 | Ensaio lógico com dados fictícios e metadados de recuperação no Neon. Ensaio operacional em destino isolado e conciliação de objetos pendentes. |
| 5B | Ficha, triagem, competências, modelos e referências | 3 | Fluxos existentes e regressões de seleção. Conferência da ficha e dos modelos institucionais pela RGA pendente. |
| 5B | DISC nativo independente, expiração, revogação, rascunho, interpretação, revisão, histórico, gráfico, PDF e reaproveitamento | 3 | Jornada e testes locais com chave documentada e dados fictícios. |
| 5B | Registro externo de DISC | 3 | Testes de autorização, validade e separação do fluxo nativo. A aplicação externa depende do instrumento ou fornecedor autorizado. |
| 5B | Parecer centralizado, pesquisa, filtros, pendências, versões, PDF, comparação e apresentação | 3 | Jornada local de emissão e apresentação. As evidências históricas cobrem a comparação de três finalistas. |
| 5B | Decisão, aprovação, contratação, desistência e encerramento | 3 | Aprovação e contratação separadas no navegador. Testes de movimentação, retenção, saídas e reabertura em PostgreSQL descartável. |
| 5C | Cadastro, publicação e divulgação de vagas, portal, origem e funil | 3 | Publicação disponível na ficha da vaga, geração de arte, candidatura móvel, origem, lista, Kanban e filtros. |
| 5C | Agenda, entrevistas e indicadores | 3 | Agendamento de entrevista e filas operacionais. |
| 5C | Tarefas, prioridade, checklist, recorrência, atrasos, lembretes, cancelamento, histórico e regras automáticas | 3 | Integração e regressões de isolamento, recorrência, repetição e lembrete simulado. |
| 5C | Central de comunicação, modelos e envios | 3 | E-mail com agenda em Brasília e registro de falhas. WhatsApp com confirmação humana. Transporte real precisa ser conferido em homologação. |
| 5D | Propostas e PDFs, aceite, contratos, preços, honorários e planos mensais | 3 | Fluxo comercial único no PR #55. |
| 5D | Contas a receber, recebimentos, cobranças, NF e indicadores | 3 | Testes de conciliação e jornada sintética de recebimento parcial e quitação. |
| 5D | Garantia e reposição | 3 | Início efetivo gera a cobertura contratual. A reposição fica vinculada ao contrato e segue cobrança ou isenção definida no aceite. |
| 5E | Admissão e checklist de documentos | 3 | Contratação e admissão efetiva separadas. Recebimento interno, conferência e download com controle de organização. |
| 5E | Desempenho, modelos, 30/45/60/90 dias, gestor, autoavaliação, relatório individual e histórico | 3 | Ciclos e links distintos. O relatório individual apresenta as devolutivas na ficha. |
| 5F | Jornada ponta a ponta e auditoria do menu | 3 | Verificação em Chromium local. Aceite da revisão publicada pendente. |

## Infraestrutura consultada em leitura

- Neon do projeto `rga-ats` com PostgreSQL 18, branch `homolog` disponível e janela de recuperação de seis horas. A consulta também confirmou a existência de branches de backup da homologação. Nenhuma consulta a cadastros ou escrita foi executada no Neon.
- Bucket R2 `rga-ats-homolog` com domínio público `r2.dev` desativado, sem domínios personalizados e regra de descarte de uploads multipart incompletos após sete dias.
- A conferência em Cloud Run depende do acesso à revisão implantada e ao Cloud Scheduler. O proxy do ambiente de testes bloqueou a conexão HTTPS ao endereço proposto de homologação. Permanecem pendentes a identidade do serviço para Sheets e Drive, os agendamentos de sincronização e notificações, a disponibilidade do ClamAV e a entrega real por Resend com destinatário autorizado. A execução local usou arquivos e credenciais apenas de teste.

## Verificação da integração

A jornada no Chromium usou o build de produção executado localmente por HTTPS, desktop de 1440 × 900, celular de 390 × 844, duas organizações fictícias e PostgreSQL 16 descartável. Pelo navegador, o roteiro cadastrou a empresa, gerou proposta e contrato em PDF, publicou a vaga e sua arte, registrou candidatura móvel com origem, fez triagem e agendou entrevista. O DISC independente foi parcialmente salvo e retomado no celular, produziu os escores 40/30/20/10, passou por revisão humana e foi reaproveitado com autorização no parecer. O roteiro emitiu a versão do parecer, apresentou um finalista no portal do cliente e registrou aprovação, contratação e início efetivo separadamente.

Na sequência, a equipe de teste conferiu um documento privado, registrou pagamento parcial e quitação, cobrança e nota fiscal, abriu a reposição sem nova cobrança e gerou as avaliações de 30, 45, 60 e 90 dias. A devolutiva do gestor e a autoavaliação de um ciclo foram enviadas de links distintos no celular e apareceram no relatório individual. O roteiro confirmou a recusa de acesso aos PDFs comerciais, admissionais e DISC por outra organização. Uma segunda passagem usou o build de produção executado localmente e abriu as 16 entradas pelos menus de desktop e celular, incluindo o menu Mais.

Em uma organização fictícia ainda sem cadastros operacionais, a auditoria no celular abriu o banco de talentos a partir do DISC e o formulário de candidatura a partir da Central de Comunicação. Também conferiu as ações iniciais de pareceres, admissão, comercial e tarefas.

O ensaio local do build exercitou o cliente S3 por HTTPS com três gravações assinadas e duas leituras, além de três trocas pelo protocolo `INSTREAM` do ClamAV. O armazenamento e o scanner eram simulados. A validação dos serviços reais permanece na matriz de aceite.

- [Tela financeira em desktop](evidencias-modulo-5/financeiro-desktop.png)
- [Admissão e desempenho em celular](evidencias-modulo-5/admissao-e-desempenho-celular.png)
- [Evidências da Central DISC](evidencias-disc-nativo/)

O PostgreSQL 16 da jornada recebeu 57 migrações. O ensaio de backup usou `pg_dump -Fc` e `pg_restore --exit-on-error` em outro banco descartável. Origem e destino registraram os mesmos totais para migrações (57), organizações fictícias (2), contratos (7), DISC revisados (4), admissões efetivas (4), documentos conferidos (4), ciclos de desempenho (12) e ciclos com as duas devolutivas (2). A checagem valida a restauração do banco e dos metadados. A restauração dos objetos do R2 continua no roteiro operacional.

Um segundo banco descartável partiu do esquema de `homolog` e recebeu um currículo com texto registrado, uma tarefa em andamento e um questionário DISC parcialmente respondido. As cinco novas migrações preservaram o texto, o vínculo da tarefa e o rascunho do questionário.

### Comandos executados

| Comando | Resultado |
| --- | --- |
| `npm ci` | Concluído com o arquivo de dependências do repositório. |
| `npx prisma validate` | Esquema válido. |
| `npm run typecheck` | Concluído sem erros. |
| `npm test` | 1.123 testes passaram em 109 arquivos, com PostgreSQL 18 descartável e 57 migrações. |
| `npm run build` | Build concluído e iniciado localmente com `npm start`. |

### Migrações acrescentadas a `homolog`

| Migração | Efeito |
| --- | --- |
| [`20261128160000_rga_commercial`](../prisma/migrations/20261128160000_rga_commercial/migration.sql) | Entidades comerciais, contratos, recebíveis e garantias. |
| [`20261128161000_rga_commercial_warranty_origin`](../prisma/migrations/20261128161000_rga_commercial_warranty_origin/migration.sql) | Vínculo de garantia e reposição com a origem contratual. |
| [`20261128190000_rga_independent_native_disc`](../prisma/migrations/20261128190000_rga_independent_native_disc/migration.sql) | DISC nativo vinculado ao contato e rastreabilidade de reaproveitamento. |
| [`20261128194000_rga_task_operations`](../prisma/migrations/20261128194000_rga_task_operations/migration.sql) | Checklist, recorrência e histórico operacional das tarefas. |
| [`20261129142000_rga_admission`](../prisma/migrations/20261129142000_rga_admission/migration.sql) | Admissão, checklist documental, modelos de desempenho e convites por perfil. |
