# Homologação operacional RGA ATS — 03/12/2026

Base consultada: `homolog`, commit `d91d780c5b7e54466ba68a9dda6f75822ee46090`. Revisão publicada ainda não confirmada. Executar um passo por vez, com confirmação do responsável, no perfil correspondente e com dados fictícios. Não enviar mensagens a pessoas reais, nem expor vagas fictícias a candidatos reais. Não alterar código nem implantar nesta rodada.

## Controle de aceite

| ID | Teste | Situação |
|---|---|---|
| H01 | Recrutadora: abertura de vaga, vínculo com empresa e anúncio institucional; PNG, texto, link de candidatura | REPROVADO na qualidade visual do anúncio; WhatsApp aprovado anteriormente; revalidação e segurança pendentes |
| H02 | Cliente: link de acompanhamento da vaga, atualização de etapas e permissões | REPROVADO na experiência do cliente; BL-022 pendente; referência visual fornecida pelo responsável |
| H03 | Candidato: cadastro fictício no banco, extração e sincronização pelas planilhas, consentimento, currículo e duplicidade | Não testado |
| H04 | Recrutadora: busca e inclusão na vaga, triagem, agendamento, entrevista, ficha e histórico | REPROVADO no teste H04.4 (mineração assistida); primeira impressão 8/8, busca individual 4/4 e currículo/resumo 6/6 marcados; funil e movimentação até contratado aprovados pelo responsável; pré-seleção e controles de inclusão não verificados em detalhe |
| H05 | Candidato: link DISC e resposta com instrumento autorizado para teste; recrutadora: revisão humana | REPROVADO na geração e envio do convite (BL-024); resposta e relatório não testados |
| H06 | Recrutadora: parecer editável, referências e verificações complementares quando legalmente cabíveis, revisão, emissão e versionamento | Não testado |
| H07 | Cliente: compartilhamento autorizado de parecer/finalistas, retorno do gestor, aprovação/reprovação; contratação e encerramento separados | Parcialmente aprovado: movimentação para contratado; reversão REPROVADA (BL-023); apresentação, retorno e encerramento pendentes |

## Backlog inicial

| ID | Tipo | Achado e critério de aceite | Situação |
|---|---|---|---|
| BL-001 | Melhoria | `src/components/rga-productivity.tsx`: PNG utiliza texto e cores RGA, mas não desenha o logotipo gráfico oficial. Conferir em tela; incorporar marca institucional com legibilidade. | Lacuna confirmada em código e relato operacional; logo automático da organização, sem upload por vaga |
| BL-002 | Evolução | Link de acompanhamento já existe em `src/app/(app)/postings/[id]/page.tsx` e `src/app/share/[token]/page.tsx`. Validar triagem, entrevistas realizadas, etapa com gestor, decisões, reprovações e encerramentos. Mostrar contagens e informações pertinentes; nomes somente quando autorizados e necessários; preservar expiração/revogação e ocultar notas internas. | Parcialmente existente; teste pendente |
| BL-003 | Homologação / eventual melhoria | `src/components/opinion-editor.tsx`: editor interno antes do PDF versionado já existe. Testar revisão humana, edição e persistência, inclusão manual de referências e verificações pertinentes, reemissão e compartilhamento. Avaliar DOCX se a edição interna não atender. Não publicar resultado de IA sem aprovação humana. | Existente no código; teste pendente |

## Complemento de backlog — retorno H01

| ID | Prioridade proposta | Requisito e critério de aceite |
|---|---|---|
| BL-004 | P1 | Salário fixo em campo único em BRL; retirar salário mínimo/máximo e moeda da interface da RGA. Preservar compatibilidade histórica e API, não converter faixas silenciosamente. Valor base para cálculo percentual do pagamento da recrutadora, sem presumir percentual, regras ou automatizar pagamento. |
| BL-005 | P1 | Horário/escala em lista suspensa configurável com opções usuais, vazio permitido e opção personalizada; prazo de candidatura opcional, sem inventar data ou bloquear publicação quando ausente. |
| BL-006 | P1 | Quatro modelos gráficos iniciais selecionáveis, prévia, modelo padrão por organização configurável pela recrutadora autorizada, fundo/template PNG personalizável e exportação JPEG/PNG. Marca oficial automática (BL-001), texto legível, link genérico do banco em texto e arte (avaliar QR). |
| BL-007 | P0 | Todos os anúncios devem usar exclusivamente o link genérico aprovado: https://tinyurl.com/rga-banco-talentos . Não direcionar novas candidaturas ao formulário nativo enquanto fluxo de destino, anexos e segurança não estiverem homologados. Centralizar URL em configuração; substituir CTA de candidatura nativa das divulgações e páginas públicas RGA, preservando histórico e sem apagar dados. |
| BL-008 | P1 | WhatsApp: texto já funcionou em teste. Oferecer compartilhamento de texto e JPEG juntos quando dispositivo/navegador suportar compartilhamento de arquivos; fallback explícito para baixar arte e anexar manualmente. Não prometer anexo via wa.me nem exigir API paga. |
| BL-009 | P0 | Candidatura nativa foi aceita sem currículo segundo teste do responsável; campo de arquivo não obrigatório no componente apply-form. Bloquear submissão sem documento válido se o fluxo for reativado; validar também no servidor, upload concluído, associação ao candidato, acesso autorizado, falhas e duplicidade. Identificar destino real (banco/armazenamento) e conciliar registro de teste, sem excluir automaticamente. |
| BL-010 | P0 | Risco de abuso automatizado no formulário público: responsável não encontrou validação visível; ausência de defesa no ambiente não comprovada. Auditar proteção existente, implementar/validar Turnstile com verificação server-side, rate limits, limites de upload, idempotência e monitoramento. Testes controlados em ambiente isolado, sem bombardear produção. |
| BL-011 | P2 | Avaliar incorporar Google Forms oficial do banco na página pública RGA; usar URL de incorporação oficial somente se suportada; formulários com upload podem exigir login e impedir incorporação. Manter link externo aprovado como fallback; preservar consentimento e fluxo de planilhas vigente. |

### Resultado operacional H01
- Cadastro e geração de divulgação executados pelo responsável; compartilhamento WhatsApp funcionou.
- H01: aprovado com ressalvas para cadastro/divulgação textual, bloqueado para adoção integral do formulário nativo até resolver BL-007/009/010.
- Próximo teste solicitado: selecionar registro de homologação já cadastrado, sem publicar seu nome ou outros dados pessoais no GitHub. Se já vinculado pela candidatura nativa, abrir a participação existente, não duplicar. H02 e H03 permanecem pendentes; confirmar currículo e autorização antes de reaproveitar.
- Não houve mudança no código ou configuração publicada; P0 significa prioridade proposta para correção antes de adoção real.

## Registro por teste

Revisão publicada, perfil, operação, esperado versus observado, tempo, cliques, digitação repetida, dependência de planilha, evidência sem dados pessoais e classificação: aprovado / aprovado com ressalvas / bloqueado / não testado. Não publicar tokens, documentos pessoais ou credenciais. Priorizar redução de trabalho da recrutadora e eliminação de controles paralelos. Nenhuma etapa aprovada sem confirmação operacional.

## Referências

- [Matriz de aceite](rga-aceite-operacional.md)
- [Guia de recrutamento](guia-recrutamento-rga.md)
- [Fechamento 5B/5C](rga-fechamento-5b-5c-operacional.md)
- [Plano revisado](rga-plano-revisado.md)

## H01 — execução inicial

Entrar como recrutadora, criar vaga fictícia de Assistente Administrativo em cliente de teste, salvar rascunho, abrir Gerar anúncio da vaga, validar prévia. Só publicar caso o ambiente de teste não exponha a oportunidade a pessoas reais. Depois revisar texto e exportar PNG, conferir marca e campos; não divulgar externamente. Aguardar relato do responsável.


## H04 — reprovação operacional da mineração (03/12/2026)

Relato: tela de seleção abre com o título da vaga preenchido na pesquisa e muitos filtros expostos, etapa inicial e confirmação antes de escolher alguém. Busca por nome parcial retornou homônimos, mas não o cadastro de homologação; busca pelo termo distintivo "homologação" não retornou o esperado. Objetivo principal não alcançado. Receio de comunicação involuntária com pessoas reais. Nenhum candidato real deve ser usado para testar. H04 permanece reprovado, etapas posteriores bloqueadas para aceite integral.

### Diagnóstico estático (branch homolog)
- `src/app/(app)/contacts/busca/page.tsx`: `raw.q ?? posting?.title` injeta título da vaga na consulta inicial; filtros adicionais e formulário de inclusão competem com a busca.
- `src/server/talent-search.ts`: busca genérica com LIKE em texto agregado e currículos; ordenação exclusivamente por updatedAt/id, paginação de 30; não consulta diretamente TalentCvText, fonte usada pela mineração local de `src/server/rga-assistant.ts`. Causa da ausência do cadastro específico não comprovada; investigar no ambiente, sem dados pessoais no Git.
- `src/server/talent-reuse.ts` e `src/app/(app)/talent-search-actions.ts`: inclusão cria Opportunity, StageTransition e Event opportunity.created; não chama sendEmail nem cria e-mail programado nessa rotina. A seleção na interface é local. A rotina de cron de e-mails entrega mensagens já agendadas e lembretes/relatórios; automações e webhooks externos do ambiente ainda não conferidos. Não garantir ausência de efeito externo sem auditoria de configuração.

### Plano P0 — reformular mineração antes de homologar seleção

| ID | Entrega | Critério de aceite |
|---|---|---|
| BL-012 | Busca de identidade confiável | Investigar cadastro de teste, persistência do portal e associação organização/vaga, filtros e paginação, sincronização, status e indexação. Busca por nome, nome parcial, nome completo, e-mail e telefone normalizado, com acentos/maiúsculas/espaços; priorizar nome exato, prefixo/palavras do nome, depois outros campos. Homônimos distinguíveis por informações profissionais e contato mascarado. Sem IA para busca de identidade. Mostrar motivo de ausência/restrição, não ocultar falha; não duplicar nem contornar consentimento. |
| BL-013 | UX de mineração — tela inicial limpa | Título "Mineração de candidatos", vaga em contexto separado, pesquisa destacada vazia, placeholder útil, ação Buscar, ação Encontrar candidatos para esta vaga (IA/assistente). Sem filtros ativos implícitos. Filtros opcionais por botão Mais filtros/adicionar filtro, chips removíveis, limpar todos. Exibir total real ou indicar paginação; preservar busca, seleção e posição ao navegar. Remover escolha de etapa e confirmação da tela inicial. |
| BL-014 | Mineração assistida integrada | Reusar mecanismo existente de mineração local e TalentCvText, sem reativar resumo automático Groq. Buscar texto integral, perfil e versões de CV, com critérios profissionais da vaga; distinguir evidência de experiência, interesse e simples menção. Mostrar motivo e trechos da aderência, lacunas e dados não informados; IA opcional sob demanda, cache/cotas, sem enviar currículo integral ou PII ao provedor sem autorização. Nunca inventar evidência, usar critérios sensíveis, rejeitar ou incluir automaticamente. |
| BL-015 | Navegação e seleção rápida | Lista compacta ordenada por relevância, painel lateral com currículo/documento e texto, nome/cargo/localidade, evidências, anterior/próximo sem perder contexto. Ação Adicionar à pré-seleção por candidato, ação coletiva após seleção, contador e revisão final. Etapa inicial adequada à vaga por padrão, alterável só na confirmação. Informar já vinculado, falta de autorização ou currículo, manter trilha e prevenir duplicidade. |
| BL-016 | Comunicação silenciosa e segurança | Nenhuma mensagem, agendamento, convite, DISC ou notificação externa disparada por busca, abrir perfil, pré-seleção ou inclusão no funil. Auditar listeners/webhooks e configurações; teste de integração com caixa de saída vazia, inclusive seleção/desfazer, inclusão em lote e falha. Comunicação explícita separada com prévia e confirmação do destinatário. Usar dados fictícios e ambiente isolado. |

### Referência de produto
Catho Empresas: https://www.catho.com.br/empresas/ ; Recrutamento Perfeito: https://paraempresas.catho.com.br/recrutamento-perfeito-da-catho/ ; gestão de candidatos: https://www.catho.com.br/ajuda/empresas/gestao-de-candidatos/ . Materiais públicos descrevem busca ativa, refinamento de filtros, compatibilidade e gerenciamento de currículos. Não houve acesso à interface autenticada da Catho; usar princípios, não alegar réplica visual nem copiar marca.

### Ordem sugerida para Codex
1. Diagnóstico reproduzível da busca e do cadastro ausente, testes de identidade e ranking, conciliação com TalentCvText; validar no banco isolado e depois na homologação.
2. Redesenho da tela e navegação, com filtros progressivos; manter capacidades avançadas disponíveis sem poluir.
3. Integrar mineração assistida existente, evidência e seleção silenciosa; teste de e-mail/webhook e permissões.
4. Re-homologar com recrutadora, nome conhecido, busca por competência, homônimos, navegação e inclusão. Meta proposta: localizar pessoa conhecida em até 10 segundos e pré-selecionar em até 3 ações após busca; medir tempo, cliques e retrabalho, sem sacrificar identidade/consentimento. Não avançar aceite até sucesso real, não implantar sem autorização.


### Complemento aprovado do conceito de mineração — 03/12/2026
O responsável aprovou o conceito de "Sugestões para esta vaga", solicitando três refinamentos adicionais. Aprovação do conceito visual não altera reprovação H04.

| ID | Prioridade | Critério de aceite |
|---|---|---|
| BL-017 | P0 | Botão Resumo do currículo expande caixa discreta no próprio cartão, 3–5 linhas ou bullets curtos, fácil leitura, recolhível, baseada em evidências do texto CV existente; sem chamadas automáticas de IA em massa, sem dados inventados. |
| BL-018 | P0 | Botão Currículo abre o original Google Drive autorizado em nova aba, preservando pesquisa e seleção; fallback privado R2/ATS ou aviso de indisponibilidade. Sem tornar arquivos públicos ou modificar permissões. |
| BL-019 | P0 | Data original de cadastro/candidatura em texto pequeno; distinguir entrada no banco de candidatura à vaga, não usar data de sincronização como substituta. Recência apenas sinal secundário/desempate, não excluir melhor profissional antigo nem presumir disponibilidade. |

### Pacote de implementação Codex
[Prompt consolidado H01–H04](prompt-codex-homologacao-h01-h04.md): BL-001 a BL-019, execução priorizada P0, P1, P2, testes, evidências, PR para homolog e autorização de deploy preservada. BL-002/003 permanecem pontos de verificação/regressão até as respectivas homologações, sem antecipar novos módulos. Estado: instruções registradas; correções ainda não executadas ou homologadas.

## Implementação e evidências para re-homologação

Base de implementação `d91d780` em `homolog`. Os documentos deste ciclo foram recuperados da revisão `fab1f92`. O commit de código `49eb9a6` inclui a migração aditiva, as interfaces e os testes de regressão. **H01 continua com ressalvas e H04 continua reprovado até nova validação humana da revisão publicada.** H02, H03, H05, H06 e H07 continuam pendentes de aceite.

| Item | Resultado desta revisão | Evidência e condição para aceite |
|---|---|---|
| BL-001 | Implementado, identidade visual pendente de conferência | A arte usa o logotipo da organização e, na ausência dele, o ícone RGA existente em `public/brand/rga`. A consulta em homolog identificou a organização sem logotipo configurado. A administração pode cadastrar a marca gráfica aprovada uma vez nas configurações da organização. |
| BL-002 | Regressão técnica do fluxo existente | `rga-privacy`, `rga-recruiting-operation` e `rga-professional-opinion` exercitam escopo, compartilhamento, revogação e documento por participação. Cabe ao cliente conferir contagens, etapas e conteúdo autorizado em H02. |
| BL-003 | Regressão técnica do parecer existente | `rga-professional-opinion` e `rga-operational-references` cobrem revisão, versões, acesso e referências. A avaliação do editor pela recrutadora permanece em H06. |
| BL-004 | Implementado e testado localmente | O navegador gravou R$ 3.500,50 como 350050 em `Posting.fixedSalaryCents`. A edição histórica usa os campos de faixa já existentes. A migração não faz conversão retroativa. |
| BL-005 | Implementado e testado localmente | Cadastro com escala personalizada de 08h às 17h e prazo vazio. O banco preservou a escala e não criou data. A lista aceita configuração em `RGA_WORK_SCHEDULES`, com as opções separadas por barra vertical. |
| BL-006 | Implementado e testado localmente | Quatro modelos, prévia, fundo PNG com limites de tamanho e dimensões, escolha do padrão por organização, JPEG e PNG. Chromium conferiu o padrão após recarga, com leitura privada do fundo. A impressão e a cópia continuam disponíveis. |
| BL-007 | Implementado e testado localmente | Página pública, anúncio, compartilhamento e feeds utilizam o destino institucional. A URL padrão é https://tinyurl.com/rga-banco-talentos . Configuração central em `rga-workspace.ts`, com substituição HTTPS administrativa por `RGA_TALENT_BANK_URL`. |
| BL-008 | Implementado e testado localmente | O texto continua disponível por WhatsApp. Os testes de navegador exercitaram JPEG com texto por Web Share simulado e o fallback de download/cópia. A entrega no aplicativo e os dispositivos das recrutadoras dependem de conferência humana. |
| BL-009 | Implementado e investigado | O servidor bloqueia o fluxo RGA por padrão. Na modalidade nativa, exige arquivo e valida o conteúdo. A transação associa arquivo, contato e participação, com compensação de upload. A investigação agregada está abaixo. |
| BL-010 | Implementado, configuração publicada pendente | `applications.ts`, `apply-form.tsx` e `rga-access-pipeline.test.ts`. Verificação Turnstile no servidor, finalidade e hostname fixos, prazo de resposta, limites persistidos, tamanho e validação do documento. Testes usam verificador simulado. |
| BL-011 | Avaliado, mantido link externo | Uma leitura sem autenticação do destino oficial retornou HTTP 401 com indicação de login Google. O percurso incorporado com upload e consentimento não pôde ser validado. O link externo mantém a origem oficial e a sincronização existentes. |
| BL-012 | Implementado e testado localmente | Identidade normalizada e priorizada, pesquisa sem IA, telefone, e-mail, paginação estável e autorização da transcrição. `rga-talent-search.test.ts` inclui marcador fictício, nome acentuado, variações e menção em currículo de terceiro. |
| BL-013 | Implementado e testado localmente | Verificadas consulta inicial vazia, filtros recolhidos, ação de busca e revisão posterior. Capturas em três larguras estão abaixo. |
| BL-014 | Implementado e testado localmente | A tela reutiliza `askProfessionalProfiles`, lê `TalentCvText`, textos privados e campos profissionais. A ação assistida incorpora critérios da vaga e retorna fontes e lacunas localmente. Sem chamadas automáticas ao Groq e sem alteração de cotas ou sincronização. |
| BL-015 | Implementado e testado localmente | Os cartões permitem adicionar/desfazer, navegar pelos detalhes e revisar o lote. A seleção persiste entre páginas. `availableStageWhere` e `reuseTalents` conferem a etapa e o vínculo no servidor. |
| BL-016 | Implementado e testado localmente | Inclusão registra `talent.reused` na auditoria interna. O despachante exclui esse evento, inclusive para webhooks que recebem todos os tipos. Testes conferem ausência de e-mail, link de agenda, DISC e entrega do evento. |
| BL-017 | Implementado e testado localmente | Caixa expansível de altura limitada. Usa resumo existente ou trechos profissionais do texto autorizado, com aviso de indisponibilidade. Chromium verificou a expansão no próprio cartão. |
| BL-018 | Implementado, autorização do Drive real pendente de aceite | O botão utiliza a ação autenticada que resolve o original no Drive. Há prévia privada do arquivo interno e acesso à ficha para recuperação. `rga-drive.test.ts` usa fontes simuladas. |
| BL-019 | Implementado e testado localmente | A consulta interpreta datas da origem de importação e trata a data ausente como desconhecida. Cadastro nativo e candidatura identificada na vaga têm rótulos distintos. O desempate por recência nas sugestões é opcional e posterior à aderência. |

### Reconciliação da candidatura

Consulta somente de leitura na branch Neon `homolog`, com janela de 03/12/2026 no horário de Brasília, organização RGA, origem APPLIED e marcador informado. Houve uma candidatura naquele dia. O contato contém o marcador no nome e está associado à vaga, com autorização vigente para armazenamento. O cadastro estava identificável, sem bloqueio de retenção, e a participação não tinha currículo associado. O predicado textual da busca antiga correspondeu ao registro na consulta atual. A persistência e a ausência do anexo estão confirmadas. Os parâmetros da tela e a revisão publicada no instante do relato não foram registrados, o que impede atribuir uma causa única à falha original.

A submissão nativa grava Contact, Opportunity e ConsentRecord. Quando existe arquivo aceito, StoredFile aponta para o armazenamento privado e Opportunity.applicationResumeId identifica a versão usada na participação. A entrada oficial por formulário/planilha percorre o importador e a sincronização existentes. A investigação preservou o registro. Foram observados zero endpoints de webhook ativos para a organização naquele momento. Configurações externas ao ATS permanecem sujeitas à conferência administrativa.

### Execução e evidências

| Verificação final | Resultado observado |
|---|---|
| `npm ci` e geração do Prisma Client | Concluídos com o lockfile do projeto |
| `npm run typecheck` | Concluído |
| `npm test` | 1.111 testes aprovados em 106 arquivos, com migrações e integração em PostgreSQL descartável |
| `npm run build` | Compilação de produção, TypeScript e geração de rotas concluídos |
| Inclusão pelo Chromium | Duas pessoas fictícias escolhidas em páginas diferentes, duas participações e dois eventos internos. Zero EmailMessage, SchedulingLink, NativeDisc e WebhookDelivery na base do navegador |

PostgreSQL 17 descartável na interface de loopback, separado do Neon. A suíte aplica as migrações do zero. O navegador usou outra base local, conta fictícia e dados sintéticos. Medida local da busca pelo marcador até a abertura da revisão de uma pessoa, com Chromium e sessão já autenticada: 657 ms em 1440 px, 711 ms em 390 px e 867 ms em 320 px. A pré-seleção exigiu um clique em Adicionar após a pesquisa. Os tempos representam essa massa de teste.

[Mineração em 1440 px](evidencias-homologacao-operacional/mineracao-1440.jpg) · [390 px](evidencias-homologacao-operacional/mineracao-390.jpg) · [320 px](evidencias-homologacao-operacional/mineracao-320.jpg) · [Prévia do anúncio fictício](evidencias-homologacao-operacional/anuncio.jpg)

### Re-homologação H01 e H04

1. Após uma publicação autorizada, registrar o SHA servido, o perfil e o dispositivo. Em H01, criar rascunho fictício com valor fracionário e sem prazo. Conferir a arte, a marca, o padrão após recarga, os downloads e o link oficial. Para conferir divulgação, usar somente uma vaga em ambiente isolado de candidatos reais.
2. Em H04, abrir a mineração pela vaga e pesquisar o marcador do teste. Conferir o vínculo existente e verificar o histórico. Para exercitar nova inclusão, usar candidatos fictícios autorizados, selecionar em páginas diferentes, desfazer uma escolha e revisar a etapa. Conferir o resumo, a data de origem, o currículo e a ausência de fila de comunicação.
3. Registrar o observado, o tempo e os cliques. A recrutadora e o responsável pela homologação decidem o aceite.

O fluxo nativo RGA fica bloqueado por padrão. Uma eventual reativação exige decisão administrativa, `RGA_NATIVE_APPLICATIONS=true`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` e `TURNSTILE_HOSTNAME`. O Turnstile valida tokens de uso único. O cabeçalho opcional `RGA_TRUSTED_CLIENT_IP_HEADER` deve vir de um proxy que sobrescreva valores enviados pelo cliente. As cotas de organização, vaga e e-mail continuam ativas. A configuração do scanner, armazenamento privado, IAM do Drive e credenciais publicadas exige conferência no ambiente autorizado. A migração deste PR também precisa integrar o procedimento normal de publicação.

### Ajustes finais do PR #64

As sugestões consultam cargo, critérios profissionais e requisitos da vaga no índice local dos currículos. O banco aplica os filtros antes de ordenar por aderência, preferência local em vagas presenciais e híbridas, data de origem e identificador. Vagas remotas dispensam preferência geográfica. A navegação oferece lotes de 12 com a ação “Carregar mais candidatos”.

Validação técnica com dados fictícios em PostgreSQL local: TypeScript e build concluídos, 1.112 testes aprovados em 106 arquivos. Em Chromium, a busca inicialmente vazia, filtros recolhidos, carregamento do próximo lote, busca por identidade, expansão de resumo e pré-seleção foram exercitados em 1440, 390 e 320 px. A simulação com o PR #63 encontrou conflitos em seis arquivos, que exigirão conciliação na integração futura daquele PR. A homologação operacional aguarda revisão publicada e aceite humano.


## Re-homologação operacional H04 — 04/12/2026

Responsável informou deploy concluído após integração dos PRs #64 e #65. HEAD consultado: `78098833c7e8fe6df27b979b7aab2d310b8c2e23`; revisão/SHA efetivamente servido ainda não verificado de forma independente.

### H04.1 — Primeira impressão: APROVADO (8/8)

Confirmação explícita do responsável no ambiente publicado:
- [x] Barra de pesquisa inicialmente vazia.
- [x] Filtros recolhidos.
- [x] Sugestões de candidatos aparecem automaticamente.
- [x] Candidatos sugeridos apresentam aderência à vaga, segundo avaliação do responsável.
- [x] Interface limpa e agradável.
- [x] Botão Resumo do currículo presente.
- [x] Botão Currículo presente.
- [x] Data de cadastro exibida discretamente.

Aceite parcial de apresentação/UX inicial. Ainda não comprova funcionamento dos botões, exatidão das datas, busca por identidade, navegação e seleção ou comunicação silenciosa em produção. H04 não está encerrado.

### H04.2 — Busca pelo candidato conhecido: APROVADO (4/4)

Pesquisar o marcador HOMOLOGAÇÃO na vaga de teste; confirmar identidade do registro esperado, posição nos resultados e vínculo existente. Não selecionar pessoas reais, não duplicar a participação, não enviar mensagens. Aguardar confirmação antes de passar a outro teste.

Registro exclusivamente documental na branch de homologação operacional; nenhuma alteração de código ou novo deploy.


Resultado informado pelo responsável em 04/12/2026: registro esperado encontrado rapidamente pela busca do marcador, com vínculo existente identificado e sem filtros adicionais. Todos os quatro critérios atendidos. Não houve medição cronometrada reportada. Não divulgar identidade pessoal no GitHub.

### H04.3 — Consulta ao currículo e resumo: 6/6 marcados no checklist

O registro de homologação localizado não possuía currículo associado na investigação anterior. Não usar sua ausência como evidência de falha do botão. Voltar às sugestões da vaga e consultar, sem selecionar ou contatar, um profissional autorizado com currículo disponível. Validar expansão/recolhimento compacto do resumo, fidelidade ao documento, abertura autorizada do original no Drive (ou fallback privado conforme origem), preservação da tela e ausência de mensagens. Não compartilhar PII em evidências. Aguardar aceite antes de inclusão.


O checklist da interface foi marcado integralmente pelo responsável; nenhuma evidência visual independente foi recebida.

### H04.4 — Mineração assistida por IA: REPROVADO (P0)

Relato do responsável: ao pressionar Encontrar candidatos com IA, a impressão foi de busca simples, sem interação nem contexto; o botão não apresenta valor perceptível. Experiência ruim. Auditoria de código: `src/app/(app)/contacts/busca/page.tsx` usa `assistida=1` e o mesmo `askProfessionalProfiles(..., { mining: true })` das sugestões iniciais; `src/server/rga-assistant.ts` usa SQL e evidências locais com mensagem genérica, sem diálogo ou interpretação generativa nessa operação. Busca local continua útil e deve ser preservada.

### BL-020 — Assistente contextual de mineração (P0, proposta a validar)

- Distinguir claramente busca convencional, sugestões automáticas locais e mineração assistida. Abrir painel compacto, integrado à mesma tela, com contexto real da vaga (cargo, requisitos, competências, modalidade, localidade); exibir o entendimento dos critérios e permitir refinamento em linguagem natural, sem formulário obrigatório. Permitir iniciar imediatamente com os critérios já cadastrados.
- Interpretar pedidos profissionais e converter em critérios estruturados verificáveis; mostrar critérios aplicados, alteráveis/removíveis. Recuperar candidatos por evidências locais de `TalentCvText` e perfis autorizados, explicar por candidato correspondências, contexto e lacunas; não confundir interesse com experiência, não inventar competências, não usar atributos sensíveis, não afirmar adequação definitiva nem excluir automaticamente.
- Mostrar estados reais de processamento, resultados, ausência de evidência e falhas; sem animação que simule IA. Preservar pesquisa, paginação e pré-seleção, cartões compactos, currículo original e data de origem. Interface responsiva; nenhuma comunicação ou movimentação automática.
- Se utilizar Groq, chamar sob demanda para interpretação de critérios profissionais (preferencialmente apenas texto da vaga e solicitação sem PII), não enviar currículos em massa, reutilizar contexto/cache quando seguro, aplicar cotas configuradas e fallback local claramente identificado em caso de indisponibilidade/429. Não reativar geração automática de resumos. Almejar uma chamada por solicitação explícita, não por candidato ou abertura de tela. Não presumir limites efetivamente configurados no Cloud Run.
- Testes de interação, refinamento contextual, aderência/evidência, privacidade, fallback e preservação dos itens aprovados; aceite humano necessário. Proposta ainda não aprovada como desenho definitivo. Pré-seleção e inclusão pendentes. Não executar merge/deploy ou mudança de código a partir deste registro documental.


### H04.5/H04.6 — Pré-seleção e funil (04/12/2026)

Responsável informou que o funil funciona bem. No checklist H04.5 foram marcados os três primeiros itens: adicionar candidatos, atualizar contador, manter seleção ao navegar. Não inferir aceite dos três itens não marcados (remoção, organização, ausência de inclusão/contato automático), nem confirmar a inclusão final com dados fictícios sem evidência. Registrar avaliação positiva do funil; H04.4 permanece reprovado, BL-020 pendente.

### BL-021 — Redesign profissional das artes de divulgação (P1, pendente; bloqueia aceite visual H01)

Reabertura da qualidade visual de BL-001/BL-006. Relato do responsável após deploy: anúncio muito simples, nada profissional, reprovado. Não considerar a existência de quatro modelos suficiente para aceite. Proposta: desenvolver modelos institucionais com hierarquia tipográfica, composição e espaçamento profissionais, identidade oficial RGA, destaque para cargo e benefícios, CTA claro ao banco oficial, legibilidade em celular, exportação sem cortes em PNG/JPEG, formatos adequados para redes sociais e WhatsApp, opção de fundo personalizável e padrão por organização. Validar logo oficial configurado, contraste, textos curtos/longos, prévia e arquivos exportados; apresentar amostras visuais para aceite humano. Não expor identidade do cliente sem autorização. Preservar fluxo de anúncio e candidatura já aprovado. Sem mudança de código/deploy nesta etapa; acumular no pacote de melhorias com BL-020.

### H02 — Acompanhamento da empresa: próximo teste

Confirmado em homolog que `src/app/(app)/postings/[id]/page.tsx` usa ShareLinkButton com escopo posting e client; o segundo exige empresa vinculada ativa para criação. `src/components/share-link-button.tsx` gera link sob demanda, permite copiar, abrir e revogar; `src/app/share/[token]/page.tsx` apresenta dados compartilháveis e indicadores. Não foi verificada a existência de token ativo da vaga de teste. Abrir primeiro link específico em janela anônima, conferir totais, etapas, atualização, identificação e ausência de dados/observações internas; não enviar a clientes reais. Depois avaliar visão consolidada da empresa, expiração/revogação e escopo. Não antecipar aceite.


### H02 — Acompanhamento da empresa: REPROVADO (04/12/2026)

Responsável reprovou a experiência do link do cliente e indicou como referência o acompanhamento existente em Google Apps Script: https://script.google.com/macros/s/AKfycbxLiMEGOvQpBUPaxk2AheNcQHXchBLLGhU7mWCeEunU7cM3LzIxN8D-6nlTHnP0gp4lgg/exec . A página não pôde ser aberta nesta sessão; não afirmar que seu layout ou funcionalidades foram inspecionados. Solicitar captura ou HTML autorizado para especificar fidelidade à referência. Aceite de segurança/escopo/expiração e visão consolidada ainda não confirmado.

### BL-022 — Redesign do acompanhamento do cliente (P0, pendente; reabre BL-002)

Objetivo: substituir a experiência atual, limitada a totais e funil agregado, por acompanhamento profissional inspirado no web app indicado pelo responsável, após inspeção real da referência. Propostas preliminares, não requisitos já validados: identidade visual RGA, identificação clara da empresa e da vaga, visão consolidada das vagas com detalhe individual, situação e evolução do processo, contagens por etapa e marcos relevantes, atualizações reais com datas, apresentação responsiva e linguagem apropriada ao cliente. Diferenciar atividades realizadas de estados atuais e não confundir número de entrevistas com número de pessoas entrevistadas. Preservar segregação por organização/empresa/vaga, acesso de leitura por link com expiração/revogação, não expor notas internas, dados pessoais desnecessários nem candidatos de outras empresas. Sem alterar permissões ou mandar links a clientes reais durante testes. Validar a interface com o responsável, usar dados fictícios nas evidências, preservar itens aprovados e acumular com BL-020/021 em entrega futura. Não implementar ou implantar nesta etapa. H02 permanece reprovado até re-homologação humana.


### H04/H07 — Funil e contratação de teste: aprovação parcial (04/12/2026)

Responsável informou que percorreu o funil e moveu o cadastro de homologação para Contratado, com boa experiência e sem novas solicitações de melhoria neste fluxo. Aprovar a movimentação até contratado conforme relato; não presumir teste de cada ação intermediária (agendamento, entrevista, referências, DISC, parecer), ausência de comunicações, efeitos financeiros ou pós-admissionais, retorno do cliente ou encerramento da vaga. Não divulgar identidade do cadastro no repositório. Manter BL-020, BL-021 e BL-022 pendentes e sem novo deploy. H03, H05 e H06 continuam sem aceite, H07 parcial. Próximo teste proposto: H05 DISC com cadastro fictício separado, sem envio a pessoas reais, seguido de parecer e apresentação. Ao final conferir fechamento da vaga, preservação do histórico e tratamento do cadastro de teste, sem exclusão ou alterações financeiras automáticas. Encerramento definitivo condicionado ao aceite dos fluxos e re-homologação das reprovações.


### BL-023 — Reversão de contratação não retorna cartão ao funil (P0, pendente — 04/12/2026)

Relato operacional: após marcar cadastro de homologação como contratado, responsável tentou retornar à etapa anterior, preencheu justificativa e o cartão não retornou. Reversão reprovada; contratação inicial continua aprovada. Causa exata não confirmada em execução. Código: `correctHireAction` chama `moveStage` com `correctHire: true` e revalidação; servidor exige administrador e justificativa, prevê status ACTIVE, etapa anterior, hiredAt nulo e ajuste de requisição com histórico. Investigar resposta da ação, validação/permissões, estágio válido, persistência em transação, invalidadores/cache das listas/kanban e filtros da tela. Reproduzir com dados fictícios, verificar feedback explícito de sucesso/erro, cartão na etapa destino após operação e após recarga, sem duplicação, histórico com justificativa, consistência de contagens e efeitos financeiros/admissionais/garantia quando aplicáveis; não reverter efeitos externos silenciosamente nem emitir comunicação involuntária. Testar correção por administrador, rejeição de acesso indevido e repetição. Acumular com BL-020/021/022; nenhuma intervenção no banco nem deploy agora. Prosseguir H05 com outro cadastro fictício se necessário.


### H05.1 — Central DISC: REPROVADO (04/12/2026)

Responsável não conseguiu disponibilizar o DISC para o próprio cadastro de teste e considerou a experiência impraticável para a recrutadora. Auditoria do código: `/disc` abre TalentDiscCentral, voltada a registros de instrumentos externos; `/disc?modo=vagas` abre avaliações nativas por participação e exibe DiscInvite condicionalmente a autorização da metodologia, participação ativa e regras de simulação. `issueDiscAction` e `native-disc-controls.tsx` já preveem link individual, mensagem e abertura do WhatsApp. Não foi confirmada a configuração efetiva do ambiente nem a causa única da dificuldade. Resposta do candidato, interpretação e relatório não homologados.

### BL-024 — Central DISC operacional, geração e envio simplificado (P0, pendente)

- Unificar a experiência de trabalho sem exigir que a recrutadora entenda a distinção técnica entre DISC nativo e instrumento externo; preservar histórico e procedência de ambos, com indicação clara do instrumento autorizado utilizado. CTA primário Solicitar DISC na central, e ação contextual na ficha e no funil, seleção fácil de profissional e participação/vaga quando necessária. Não exigir redigitação de dados existentes.
- Gerar convite individual seguro para o candidato correto, com prazo e estado; após geração, apresentar link copiável, mensagem pronta editável com link e botão Enviar pelo WhatsApp (abrir conversa no telefone validado já cadastrado, com texto pré-preenchido e confirmação humana, sem disparo automático). Fallback copiar mensagem/link quando telefone ausente. Não confundir abrir WhatsApp com envio confirmado; permitir registrar envio manual real.
- Painel compacto de pendências (não solicitado/convite gerado/aguardando resposta/em preenchimento/aguardando revisão/concluído/expirado/cancelado), busca por candidato e vaga, ações de reenvio/cópia/reemissão segura, cancelamento, revisão humana, relatório e acesso ao histórico; preservar escopo/permissões e não sobrescrever avaliações anteriores. Evitar duplicidade de convites ativos; tokens hash-only, não persistir texto de token em claro nem expor em logs; se não for recuperável, explicar e oferecer reemissão com invalidação apropriada.
- Tornar visível a causa de bloqueios e o caminho administrativo de configuração. Não contornar autorização/licença/validação da metodologia, regras de simulação ou consentimento; teste fictício com instrumento autorizado e sem comunicação real. Verificar configurações necessárias separadamente, sem expor segredos. Não usar simulação como resultado real, nem DISC como critério automático de exclusão/contratação. Preservar revisão humana e proteção dos dados comportamentais.
- Critério de aceite proposto: Rayane consegue localizar candidato conhecido, gerar link e abrir mensagem no WhatsApp sem ajuda técnica, idealmente em até três ações após localização; testes de candidato em celular, expiração, reemissão, permissões, feedback de erro, revisão e emissão de relatório; não alegar entrega WhatsApp sem confirmação. Validar fluxo completo e usabilidade com responsável. Acumular com BL-020 a BL-023, sem alteração de código ou deploy nesta rodada.


## Auditoria de entrega PR #66 — 05/12/2026

PR #66 encerrado e integrado, HEAD de homolog confirmado em `1c49c28cd6aaee0822a4c6a1fc94d92d77daa57a`. A validação final registrada no PR e em `docs/refinamento-operacional-bl020-bl024.md` relata npm ci, typecheck, build, 1.114 testes em 106 arquivos, PostgreSQL 17 descartável e Chromium 1440/390 px. Não há resultados de CI disponíveis pelo GitHub nesta consulta; os testes não foram repetidos independentemente. Não houve alteração de Dockerfile, Cloud Build, workflows ou migrações no diff, nem incorporação do PR #63. Implantação efetiva no Cloud Run ainda não confirmada.

| Item | Situação de entrega | Aceite restante |
|---|---|---|
| BL-020 | Integrado; painel contextual, critérios removíveis, interpretação sob demanda e fallback local | Testar Groq real (navegador do Codex usou modo local), utilidade das evidências e experiência de busca. |
| BL-021 | Integrado; quatro modelos revisados, títulos multilinha e exportação PNG/JPEG testada conforme relato | Aprovação da qualidade gráfica com identidade oficial RGA. |
| BL-022 | Integrado parcialmente em relação à referência; indicadores por vaga, etapas e datas de entrevistas | Referência consultada pelo Codex contém status/lista por candidato; painel entregue permanece agregado e não replica lista/status individuais. Não expor PII sem autorização. Validar diferença com responsável antes de dar baixa. |
| BL-023 | Integrado; reversão persistida, histórico e cartão após recarga confirmados nos testes relatados | Repetir operação no cadastro fictício no ambiente de homologação. |
| BL-024 | Integrado; geração e renovação de convite, WhatsApp preparado e estados de envio | Teste real com metodologia autorizada e configuração vigente; validação de navegador foi simulada, sem disparos. Confirmar jornada da recrutadora e relatório; não contornar bloqueios. |

Resultado: cinco frentes receberam implementação e estão integradas, porém não declarar backlog integralmente zerado. BL-022 tem diferença funcional identificada e BL-020/024 dependem de validação da integração real. Os demais aguardam aceite humano. Próximo passo: implantação manual do SHA de homolog acima (não SHA da branch de trabalho), conferir revisão Ready e tráfego; re-homologar itens um a um, começando pela reversão de contratação e DISC. Sem alteração de código ou deploy nesta auditoria.


### Re-homologação após PR #66 — 06/12/2026

Responsável relata execução do build do hash de homolog e reprova arraste de Contratado para Entrevista presencial: “Movendo para Entrevista presencial didn't save and was undone. Try again.” BL-023 permanece aberto para UX do Kanban. Auditoria: reversão administrativa por ficha (CorrectHireForm/correctHireAction) é distinta da movimentação normal por arraste, que não passa correctHire e servidor recusa sair de HIRED. Orientar testar ação de correção explícita na ficha com justificativa; se funcionar, melhorar Kanban para indicar bloqueio e oferecer o fluxo autorizado de correção, sem retirar controle administrativo, sem disparos e sem ignorar efeitos decorrentes da contratação. Não presumir que a ação explícita falhou nesta rodada.

BL-024 segue bloqueado operacionalmente: interface informa que metodologia DISC autorizada não está configurada. Código exige chave aprovada para convites reais (RGA_DISC_APPROVED_KEY); modo simulado exige organização de teste RGA_DISC_TEST_ORG_ID e cadastro com e-mails exclusivamente .invalid. Não falsificar chave aprovada, não liberar candidatos reais, não misturar resultados simulados com parecer real. Testar com organização isolada e cadastro fictício; configuração efetiva do Cloud Run não acessível nesta auditoria. Nenhuma variável de ambiente, dado ou código alterado. H05/H06 ainda não homologados.


### H05.2 — Preenchimento DISC concluído (06/12/2026)

Responsável informou conclusão do DISC. Consulta somente de leitura à base homolog confirmou avaliação simulada submetida, resultado presente, não cancelada e ainda sem revisão humana. Registrar sucesso da geração/preenchimento/submissão simulados, sem inferir aprovação visual, envio real, metodologia autorizada ou qualidade do relatório. Próximo passo: Concluir revisão na Central DISC e abrir Parecer · Rascunho na ficha fictícia. Código de CandidateProfile prevê prefill da avaliação simulada revisada apenas com configuração de teste e e-mails .invalid, com indicação SIMULAÇÃO — sem validade para seleção real. Validar preenchimento, edição, referências autorizadas, recomendação humana, prévia PDF e versionamento; não enviar resultado fictício a cliente real. H05.3/H06 aguardam aceite. Sem mudança de código ou dados.


### H05.3/H06 — Reprovados (06/12/2026)
- BL-025 (P0): ficha DISC vazia após questionário simulado; corrigir estados/revisão/integração com ficha e parecer. Padrão repetitivo de respostas: alerta de inconclusão, reteste e revisão humana, sem inferir personalidade/fraude nem excluir automaticamente. Validar limites metodológicos.
- BL-026 (P0): parecer preencheu somente três campos; recuperar modelo vigente e mapeamento do script legado, preencher campos profissionais disponíveis e gerar DOCX ou Google Docs editável, permitindo complementações humanas autorizadas. Referências profissionais e eventual verificação complementar com proteção de dados, necessidade e base legal, sem uso indiscriminado de antecedentes.
- BL-027 (P0): PDF reprovado; reproduzir estrutura e logos oficiais do modelo vigente, documento editável e versão final PDF coerentes, aceite visual.
- Rayane: consulta somente de leitura na base homolog confirmou ADMIN ativa, com poderes administrativos existentes. Não alteramos seu perfil. Convites reais continuam condicionados a RGA_DISC_APPROVED_KEY e instrumento efetivamente autorizado; não confundir falta de configuração com falta de permissões. Modo de simulação não é liberação real. Solicitação de disponibilização ampla registrada, bloqueada até comprovação da metodologia e configuração válida. O prompt está em docs/prompt-codex-homologacao-disc-parecer.md nesta branch. Dois exemplos históricos de parecer foram lidos no Drive, mas template vigente, fonte integral do Apps Script e chave autorizada ainda não confirmados.


### Auditoria e integração consolidada #67/#68 — 06/12/2026
PR #67 integrado em 2eb34ab9df4f4d5d7850a472fc64adbb08937092. PR #68 auditado no head 8b9b2edadad05d55bc51161144ea7a0277b876f4: diff restrito a DISC, fonte elegível do parecer, testes, relatório e screenshots; manifesto por item, versões imutáveis por organização, bloqueio de convites reais sem chave autorizada, simulação isolada, sinal de repetição/revisão e não aproveitamento automático do legado. Merge sem conflitos autorizado pelo responsável, confirmado em c300da64b664b4facb7bb3b7dca0d8171cb9d6bd. Evidência do Codex: #67 1.115 testes; #68 1.118 em 107 arquivos, typecheck, build e PostgreSQL descartável, Chromium desktop/mobile, sem disparos reais. Sem CI registrado, não repetimos a suíte/build independentemente. Nenhuma migração ou infraestrutura alterada pelos dois PRs. Parecer DOCX/PDF com template RGA reportado, aceite visual/operacional pendente; reimportação textual, não presumir reprodução de qualquer edição externa. DISC real permanece bloqueado: autoria/edição, licença, gabarito e evidências não comprovados; não configurar chave fictícia. H05/H06 e BL-023/024 aguardam validação humana; não declarar backlog zerado. Deploy manual pelo responsável, nenhuma alteração Cloud Run/Neon/segredos nesta integração.


### Prioridades operacionais — Rayane e páginas externas (06/12/2026)
Responsável prioriza início da validação operacional do DISC pela Rayane (ADMIN), com aceite final da experiência de uso. Homologação no ambiente implantado com registros fictícios e sem uso seletivo de resultados experimentais; parecer metodológico independente permanece necessário antes de emitir convites a candidatos reais. PR #68 não comprova procedência, autoria, edição, licença e gabarito autorizado. Não cadastrar chave fictícia nem confundir aceite da recrutadora com evidência psicométrica. Nenhuma alteração de segredo, autorização, banco ou deploy nesta etapa.
BL-022: página externa de acompanhamento por link precisa de acabamento executivo, distinto da tela interna Empresas. Rodada 4 Manus, após rodada 3, inclui exclusivamente esta página e a interface pública do DISC do candidato, com prioridade P0, sem mudança de cálculo, permissão, dados ou contrato de acesso. Critérios e evidências em docs/prompt-antigravity-rga-design-system.md. Manter PR #69 isolado; integração e deploy condicionados ao aceite independente.


### Aceite condicional de homologação — Manus #69 e Codex #67/#68 (06/12/2026)
Auditoria independente estática do head Manus eb0a2bf99f231eaa9da2264be4034bdc969f82fb, com inspeção dos screenshots autenticados de ficha, Kanban e formulário de vaga e diffs das páginas externas. Nota ponderada 6,7/10: UX 21/30, identidade/iconografia 10/15, cobertura 9/15, responsividade/acessibilidade 8/15, segurança/integridade 14/15, testes/evidências 5/10. Responsável alterou limiar de integração para nota >6; aceite limitado à homologação, não substitui critérios anteriores de qualidade/aceite operacional. PR #69 integrado com os #67/#68 em 2aca3af494bc8994c52870c05aa4c7aa375fac0d. Nenhuma mudança em lógica do motor DISC, permissões, dados, dependências, infra ou endpoints. Páginas externas receberam refinamento específico, sem evidência visual ou execução de navegador com tokens; DnD, mobile, tema, perfil restrito, isolamento por cliente, fluxo DISC e parecer ainda exigem smoke test. Manus reportou typecheck/build PASS, 637 aprovados, 480 ignorados, 1 falha reproduzida no baseline, npm audit com 36 vulnerabilidades (11 moderadas, 21 altas, 4 críticas) na árvore inalterada; investigar exposição e priorizar correção separada, sem afirmar segurança produtiva. Sem CI registrado e sem execução independente da suíte. Não liberar método DISC real nem inventar chave. Deploy manual pelo responsável; PR #63 e demais PRs abertos não incluídos. Próximo: verificar revisão servida, links fictícios, layout e ações em desktop/mobile antes do envio externo; rollback para revisão anterior caso regressão. SaaS adiado; após homologação, prioridade módulo comercial/financeiro para Rayane.
