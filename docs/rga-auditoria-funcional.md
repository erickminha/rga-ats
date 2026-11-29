# Auditoria funcional do RGA ATS

Base `homolog`, commit `0795e8f`. Revisão local em 28 e 29/11/2026, com PostgreSQL 16 descartável, sessões autenticadas e dados fictícios. O escopo detalhado do ciclo comercial está no relatório `docs/rga-fechamento-5d-comercial.md`, entregue em outra branch.

## Ocorrências e correções

| Ocorrência | Causa | Correção e evidência |
| --- | --- | --- |
| Comunicados só eram acessíveis pela URL | A rota existia, mas o painel não oferecia uma entrada | Atalho **Comunicados** no painel. Em Chromium, o atalho levou ao cadastro e o rascunho apareceu com o mesmo assunto após recarregar. |
| O botão de teste podia anunciar envio sem transporte | A disponibilidade aceitava qualquer ambiente de desenvolvimento e a entrega retornava normalmente quando SMTP estava ausente | O teste e a fila requerem SMTP ou Resend com remetente. Sem transporte, o rascunho continua disponível, o usuário recebe a orientação de configuração e envios já enfileirados aguardam retomada. Com SMTP simulado local, as mensagens de teste e de lote foram recebidas pelo simulador. |
| Contadores e mensagens de comunicados misturavam inglês, entrega e processamento | A interface tratava cópias processadas como enviadas e tratava a aceitação SMTP como entrega à caixa de entrada | Assunto, rascunho, confirmação, progresso, falhas e contagens usam português. O resultado distingue cópias aceitas pelo provedor, ignoradas e com falha. |
| Criar relatório e exportar desapareciam em um espaço sem participações | O retorno antecipado da página descartava todo o cabeçalho e as ações | O estado vazio mantém o construtor e o CSV de participações. Em Chromium, a exportação devolveu um arquivo CSV em espaço vazio. |
| Ofertas em rascunho inflavam o indicador de envios | O relatório agregava todos os estados de `Offer`, mesmo registros sem data de envio | Consulta usa `sentAt` preenchido. O contador exibiu zero após inserir uma oferta fictícia em rascunho. O rótulo identifica ofertas a candidatos e o total de participações. |
| A agenda vazia não oferecia caminho para agendar e ocultava transcrições pendentes | O estado vazio substituía o bloco inteiro de reuniões e o cabeçalho não encaminhava ao fluxo de cadastro | A agenda apresenta o atalho ao funil para quem pode agendar e mantém a fila de transcrições disponível. Foi verificado o descarte de uma sugestão fictícia e o agendamento da primeira entrevista a partir do funil. |
| Portal do cliente exibia o consolidado sem identificar as vagas | A página buscava as vagas autorizadas para calcular os totais e omitia seus títulos | O link de empresa exibe as vagas publicadas já abrangidas pelo link e os totais de participação e contratação por vaga. |
| Indicações usavam o título “Enviada” e campos, vínculos e ação de registro em inglês | Cópia herdada da interface original e exibição do identificador de relacionamento | A lista e o formulário usam português, preservando os mesmos códigos de vínculo já salvos. |
| TypeScript falhava ao compilar uma asserção do DISC | A inferência do objeto retornado não expõe `D` como propriedade declarada | A asserção usa `toHaveProperty('D', '')` para verificar o mesmo comportamento da fixture. A implementação do DISC segue no ciclo 5A–5C. |

## Inventário

| Seção | Verificação |
| --- | --- |
| Dashboard | Carregamento autenticado, origem dos contadores no carregador e fluxo do novo atalho de comunicados. |
| Empresas | Lista e filtros lidos no código e abertura da rota com empresa fictícia. O cadastro completo foi exercitado no roteiro comercial. |
| Vagas | Lista, detalhe e estado de pareceres com uma vaga publicada fictícia. O cadastro vinculado foi exercitado no roteiro comercial. |
| Banco de talentos | Lista, busca, ações de vínculo e ficha. Links e origens de currículos externos dependem da configuração e dos dados do ciclo 5A. |
| Funil e acompanhamento | Abertura da lista e central operacional com participação fictícia. Alterações do funil e de triagem permanecem no escopo do ciclo 5B–5C. |
| Triagem | Abertura da fila de revisão e inspeção do estado inicial. |
| Agenda | Estado vazio com fila de transcrições, descarte confirmado, escolha de candidato no funil e agendamento manual em horário de Brasília. No celular, foram verificados o acesso administrativo e a ausência da entrevista e do atalho para o perfil entrevistador sem atribuição. Calendário externo e autoagendamento com notificações requerem validação na homologação. |
| Tarefas | Cadastro e filtro por título em Chromium. A suíte da base exercita edição, conclusão, reabertura e isolamento. O vínculo comercial foi exercitado no roteiro 5D. |
| Central DISC | Abertura e verificação da suíte existente. Evolução do serviço e instrumentos ficam com a frente 5A–5C. |
| Pareceres | Acesso a partir da ficha do candidato e à seção de finalistas da vaga. Exportação e envio por provedor dependem de cenário específico. |
| Relatórios | Estado vazio, construtor, CSV, indicador de oferta enviada e relatório com participação. |
| Indicações | Indicação registrada via formulário traduzido, com vínculo persistido, abertura da ficha e conferência na lista. |
| Comunicação | Atalho, prévia, rascunho persistido, estado sem configuração e teste de entrega por SMTP simulado. |
| Configurações | Entradas de organização, e-mail, integrações e dados acessíveis. Provedores reais ficaram fora do ambiente local. |
| Modelos de avaliação | Entrada autenticada para competências, pareceres e questionário de referências. Um modelo de competências foi cadastrado e conferido após recarregar. |
| Administração de usuários | Abertura da seção de equipe com perfil administrativo. Convites externos ficaram desabilitados no ambiente de teste. |
| Portal do candidato | Página de acompanhamento com candidatura fictícia e token local. |
| Portal do cliente | Página de compartilhamento por link com empresa, vaga fictícia e totais por vaga, verificada no celular. O aceite de shortlist com cliente precisa de homologação. |

## Verificações

- `npm ci`, `npm run typecheck` e `npm run build` na branch de auditoria. A execução de `npm test` passou 1.111 testes em 107 arquivos.
- Suite de comunicados com SMTP local, sem disparo para destinatários reais. Verificação de retomada da mesma fila após restabelecer o transporte.
- [Agenda sem entrevistas e com transcrição pendente](evidencias-auditoria-funcional/agenda-sem-entrevistas.png)
- [Rascunho de comunicado em desktop](evidencias-auditoria-funcional/comunicado-rascunho.png)
- [Relatórios em celular](evidencias-auditoria-funcional/relatorios-celular.png)
- [Portal do cliente em celular](evidencias-auditoria-funcional/portal-cliente-celular.png)
- Abertura de 21 rotas autenticadas em Chromium desktop e em largura de 390 px. Nenhuma das páginas verificadas expandiu o documento além da largura do celular. Foram abertas outras nove entradas autenticadas em desktop, entre busca, cadastros, auditoria, IA, importação e sincronização.

## Pendências

A revisão de rotas e dos percursos acima é local. Restam os percursos dependentes de dados reais autorizados e provedores de homologação, além dos cenários específicos nas seções indicadas. Não houve alterações na infraestrutura, nos serviços DISC, nos conectores do banco de talentos ou nos ambientes implantados.
