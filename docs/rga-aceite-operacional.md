# Matriz de aceite operacional da RGA

A matriz reúne a atualização do PR #63 e as evidências locais dos ciclos 5A a 5F em 29/11/2026. A situação se refere ao fluxo completo descrito no plano revisado. Os testes locais usam registros fictícios. Para elevar uma linha a **Validada em homologação**, registrar a revisão do Cloud Run, o perfil utilizado, a operação executada e o resultado observado. **Aprovada para produção** exige aceite expresso da RGA.

| Entrega | Funcionalidade | Situação | Evidência disponível ou verificação pendente |
| --- | --- | --- | --- |
| 5A | Identidade, navegação, lista e Kanban | Validada localmente | Chromium local, desktop e celular, com painel lateral e filtro por vaga. |
| 5A | Inclusão coletiva do banco de talentos | Validada localmente | Inclusão individual e coletiva pela mineração, autorização vigente e vínculo idempotente. |
| 5A | Cadastro de empresas e vagas | Validada localmente | Empresa, vaga e vínculo ao contrato exercitados na integração. |
| 5A | Portal público de vagas | Validada localmente | Publicação e ocultação de rascunho verificadas localmente. |
| 5A | Consentimentos históricos | Implementada parcialmente | PR #17. Prévia e confirmação testadas em PostgreSQL local. Lote real aguarda evidência e autorização |
| 5A | Visualização de currículo | Validada localmente | PDF fictício privado, Texto CV integral e isolamento entre organizações. |
| 5A | Sincronização do Banco de Talentos | Validada localmente, execução publicada pendente | Processamento incremental, prévia selada, retomada, OCR atualizado sem mudança cadastral e motivos de divergência. |
| 5A | Busca convencional e mineração a partir de texto ou vaga | Validada localmente | Seis vagas sintéticas, evidência verificável, fallback, cotas, exclusão por autorização e isolamento. |
| 5A | Recuperação privada dos documentos do Drive | Implementada parcialmente | PR #20. Confirmação individual e em lote com fontes simuladas. Faltam transferência aprovada e conferência no R2 real |
| 5A | Conciliação de vagas, empresas e histórico de seleção | Implementada parcialmente | PR #21. Conciliação por ID da vaga, cargo e empresa testada. Reconstrução das seleções aguarda correspondências comprovadas |
| 5B | Ficha provisória e entrevista por competências | Validada localmente | Três entrevistas fictícias. A ficha oficial aguarda conferência com o modelo vigente da RGA. |
| 5B | DISC provisório e acompanhamento | Validada localmente | Convite, cálculo, revisão e parecer interno com dados fictícios. |
| 5B | DISC nativo para uso real | Validação publicada pendente | Chave documentada com autorização da RGA. Confirmar a versão efetiva no Cloud Run e publicar convite sintético. |
| 5B | Parecer, comparação, apresentação e retorno | Validada localmente | Três finalistas, pareceres em PDF, envio registrado, retorno e aprovação separados da contratação. |
| 5B | Referências profissionais | Validada localmente | Autorização, tentativas, questionário, conclusão, revogação e isolamento. |
| 5C | Funil e acompanhamento operacional | Validada localmente | Lista, Kanban, filtros por empresa, vaga e responsável, movimentação em lote, histórico e indicadores. |
| 5C | Vagas, anúncios e fontes registradas | Validada localmente | Empresa vinculada, publicação, candidatura em celular, PNG e impressão PDF. |
| 5C | Modelos WhatsApp e orientações sobre documentos | Validada localmente | Modelos por organização, prévia e registro manual. O canal de recebimento de documentos depende da administração. |
| 5C | Agenda de entrevistas e tarefas | Validada localmente | Agendamento com hora de Brasília e pendências na central existente. |
| 5D | Propostas, contratos e precificação | Validada localmente | Seletor de percentual, aceite imutável e total preservado com centavos. |
| 5D | Financeiro por vaga, faturamento, NF e cobranças | Validada localmente | Lançamentos e exportação de caixa, cobrança simulada e nota privada. |
| 5D | Garantia e reposição | Validada localmente | Prazo do contrato a partir do início efetivo e vínculo único com a contratação. |
| 5E | Ficha admissional e controle de documentos | Validada localmente | Admissão distinta da contratação, checklist e PDF privado. |
| 5E | Desempenho e acompanhamento em 30/90 dias | Validada localmente | Avaliações em 30, 45, 60 e 90 dias, devolutivas e histórico. |
| 5F | Jornada integral da consultoria | Validada localmente, aceite RGA pendente | Simulação integrada e testes do PR #63. Publicação, conferência de dependências e aceite expresso pendentes. |

A simulação integrada usou uma conta administrativa local, uma fonte de planilha simulada e um PDF fictício. O navegador confirmou a importação cadastral, a prévia em lote de currículos e a criação da versão privada. [Prévia cadastral em desktop](evidencias-5a/rga-m5a-preview-desktop.jpg) · [Confirmação de currículo no celular](evidencias-5a/rga-m5a-preview-mobile.jpg)

## DISC nativo e parecer

| Funcionalidade | Situação | Evidência ou condição de aceite |
| --- | --- | --- |
| Convite e questionário nativo | Implementada, mas não testada em homologação | Link com expiração e rascunho no servidor. Confirmação de publicação pendente |
| Pontuação e interpretação | Implementada parcialmente | Instrumento provisório restrito a registros fictícios na organização de teste. Uso real depende da validação explícita da RGA |
| Central DISC e preenchimento do parecer | Implementada parcialmente | Pontuações, revisão e emissão reaproveitam a ficha e o editor. Administração de provedores e recálculo auditado permanecem pendentes |

A jornada local com PostgreSQL descartável e Chromium confirmou o convite em desktop, os dez grupos respondidos em tela de 390 × 844, a revisão, o preenchimento do parecer e o download do PDF versionado. [Questionário no celular](evidencias-disc/questionario-mobile.jpg) · [Revisão no desktop](evidencias-disc/revisao-desktop.jpg)

### Complemento de auditoria
Interpretação local gerada no envio, revisão textual editável com controle de concorrência, auditoria da interpretação e seleção do DISC nativo revisado para preenchimento do parecer sem sobrescrever o DISC legado. Seções de instrumentos, referências e verificações complementares incluídas. Integração dos SVGs RGA na navegação, incluindo Central DISC. A chave histórica teve autorização documentada. A publicação efetiva da versão segue pendente. Validação da versão consolidada permanece pendente.

Administração de IA com modelos autorizados, cotas por organização e globais, cache de interpretação, histórico de tentativas, teste sintético, circuito temporário e prévia PDF de rascunho. Recálculo administrativo cria registro separado com nova chave aprovada. Testes adicionais incluídos, sem execução independente nesta revisão.

## Produtividade operacional — 5C

Anúncios estruturados a partir dos dados da vaga, prévia editável, texto, PNG e impressão/PDF; sete modelos de WhatsApp, agendamento preenchido e registro de envio manual. Assistente direto separado do DISC, com configuração explícita de provedor/credencial, cotas persistidas, fontes locais e teste sintético. A validação operacional permanece pendente; conferir personalização dos modelos, rastreamento de origem de anúncios e a busca na revisão publicada. A chave Groq não foi configurada na infraestrutura durante esta alteração. Consulte `docs/rga-prod-5c.md`.

## Texto CV e mineração

A operação padrão encerrou a geração de resumos, a fila, as ações de criação e o uso de resumos na busca. Resumos anteriores permanecem no histórico protegido. Em 29/11/2026, a prévia de leitura conciliou 2.171 de 2.223 transcrições na planilha com texto idêntico no ATS. A revisão dos casos restantes, a implantação e a execução autorizada estão no [relatório final do módulo 5](rga-fechamento-final-modulo-5.md).

## Fechamento operacional dos ciclos 5B e 5C

A revisão mais recente da jornada, a situação por funcionalidade, as evidências locais e o roteiro para a Rayane estão no [relatório de fechamento operacional](rga-fechamento-5b-5c-operacional.md).

## Ciclo 5D — Comercial, financeiro e garantia

| Funcionalidade | Situação | Evidência |
| --- | --- | --- |
| Empresa, oportunidade, proposta, PDF e aceite | Validada localmente | Percursos autenticados em desktop e celular, seleção de percentual por proposta e cálculo preservado no contrato aceito. |
| Contrato, PDF privado e vaga existente | Validada localmente | Download autenticado, cadastro da vaga pelo fluxo existente e vínculo sem cadastro duplicado. |
| Contas a receber, pagamento parcial e quitação | Validada localmente | Lançamentos conciliados no PostgreSQL e exportação dos recebimentos. |
| Nota fiscal registrada e PDF privado | Validada localmente | Upload e download em armazenamento local, com bloqueio na rota genérica de arquivos. |
| Contratação, início efetivo, garantia e reposição | Validada localmente | Participação do funil, prazo contratual e vaga substituta exercitados em desktop e celular. |
| Planos, renovação e histórico de franquia | Validada localmente no servidor | Suíte com ciclos, acúmulo, excedente, renovação aceita, multa e reprocessamento. |
| Indicadores, filtros e CSV | Validada localmente | Indicadores em desktop e celular e CSV com valores de caixa. |
| Isolamento e permissões Comercial/Financeiro | Validada localmente no servidor | Teste de acessos independentes, organização alheia, tarefas e documentos. |
| R2 e ClamAV de homologação | Pendente de validação externa | O fluxo de documentos foi exercitado com armazenamento privado local. |
| Resend, WhatsApp e agendamento em homologação | Pendente de validação externa | Simulação do provedor, link de encaminhamento de teste e operação recorrente local. |

Relatório, inventário e evidências em [Fechamento 5D](rga-fechamento-5d-comercial.md).

## Consolidação do módulo 5

O [relatório final](rga-fechamento-final-modulo-5.md) atualiza a [matriz consolidada anterior](rga-fechamento-modulo-5.md), que registra os PRs reunidos, a evidência local, as migrações e as verificações ainda necessárias na revisão publicada. A aplicação do DISC na Central por profissional usa a [chave confirmada nos cabeçalhos e no formulário](rga-disc-chave-historica.md).

A [auditoria da integração de 30/11](rga-modulo-5-aceite-integracao.md) registra o novo ensaio com 58 migrações, 1.120 testes, percursos sintéticos e o bloqueio da imagem Docker. O aceite pela RGA continua pendente.
