# Refinamento operacional BL-020 a BL-024 — pacote inicial

Base: 78098833c7e8fe6df27b979b7aab2d310b8c2e23. Branch isolada, sem mudança de infraestrutura ou migração. Backlog de aceite original: docs/homologacao-operacional-rga.

## Alterações iniciais

- BL-020: painel de contexto de vaga e refinamento explícito; interpretação de termos sob demanda pelo provedor configurado, orçamento compartilhado do assistente e Groq, fallback local; busca e evidências existentes. Não transmite registros de candidatos. Entrada livre deve ser exclusivamente profissional, sem nomes ou dados pessoais. Verificar tratamento de linguagem natural, sinônimos, negacões, limite de termos, preservação da seleção e privacidade em teste.
- BL-021: melhoria inicial de hierarquia, título, destaques e rodapé da arte, sem remover PNG/JPEG, logo ou fundo. Não houve aprovação visual; quatro modelos profissionais ainda precisam ser inspecionados e refinados em amostras reais.
- BL-022: cabeçalho e detalhamento por vaga, contagens de participações, pessoas entrevistadas e entrevistas. Preserva escopos. Referência Apps Script não inspecionada; fidelidade, identidade visual, evolução temporal e próximos passos precisam de validação/complementação.
- BL-023: ação verifica persistência antes do retorno explícito ao funil; erro visível e prevenção de clique concorrente. Testes adicionados ao fluxo de serviço. Causa original ainda não comprovada; reproduzir no navegador, testar contagens, histórico, efeitos colaterais e permissões.
- BL-024: central padrão passa a destacar convites nativos por vaga; histórico externo continua acessível, botão gerar link e WhatsApp destacados; respeita autorização da metodologia, simulação e confirmação de envio. Conferir configuração e permissões em ambiente autorizado, cobertura dos estados, reemissão, navegação, relatório e jornada da Rayane.

## Bloqueios de publicação

Não executar deploy de hash desta branch. Typecheck, testes completos e build ainda não executados/verificados nesta sessão. Testar desktop e mobile com dados fictícios e PostgreSQL isolado; verificar segurança, orçamento de IA, regressões, confirmação de envio, reversão da contratação, isolamento do cliente, imagens e comparação com referência. Não usar segredos, banco de homologação para testes destrutivos ou disparos reais. Não incorporar PR #63. Só integrar a homolog após evidência dos critérios de aceite técnico; aprovação operacional continua pendente.


## Segunda auditoria — 04/12/2026

- Revisão estática do diff: reforço na confirmação de renovação DISC, inclusive após recarga e fora do filtro atual; acesso direto ao convite nativo pelo histórico externo e mensagem de bloqueio de simulação. Não altera chave aprovada nem permissões.
- Mineração: vocabulário profissional fechado para termos enviados ao provedor, termos desconhecidos permanecem locais, filtros de atributos sensíveis e solicitações negativas; testes unitários adicionados. Três verificações isoladas da lógica pura (normalização, vocabulário fechado, UF) executadas com adaptação mecânica de anotações TypeScript para JavaScript, aprovadas. Isso não substitui Vitest, typecheck ou build.
- Reversão: revisão do contrato da ação e persistência prevista; não reproduzida em navegador. A interface ainda depende de confirmação operacional.
- Artes e acompanhamento: revisão estática, sem evidência visual ou confronto com a referência externa; não declarar redesign aprovado.
- GitHub sem resultados de CI na consulta; checkout por git no ambiente de execução falhou por falta de resolução de github.com. Sem dependências ou PostgreSQL isolado, não foi possível executar a suíte completa.

**Status: PR em rascunho, bloqueado para integração e publicação até validação técnica.** Não acionar Cloud Build com SHA desta branch. Próximo passo no ambiente autenticado que dispõe de checkout e dependências: npm ci; npm run typecheck; npm test com PostgreSQL descartável; npm run build; testes de interface e segurança. Corrigir resultados, registrar evidências e só então integrar em homolog e fornecer o SHA de merge para o gatilho manual.

## Validação técnica final — 05/12/2026

- **BL-020 — Mineração.** O refinamento pode ser removido no painel com um clique. Em Chromium a 1440 e 390 px, foram exercitados o contexto da vaga, o início sem preencher critérios adicionais, a interpretação local e a remoção do refinamento. A suíte cobre o vocabulário profissional permitido, o tratamento de solicitações negativas e a segregação da busca. A validação de navegador usou o processamento local.
- **BL-021 — Artes.** O título ocupa múltiplas linhas e a altura acompanha seu conteúdo. Os quatro modelos foram inspecionados em Chromium a 1440 e 390 px com vaga de título longo, logotipo e fundo fictícios. PNG e JPEG foram baixados nos dois tamanhos de tela.
- **BL-022 — Acompanhamento.** A referência Apps Script foi consultada e apresenta status e lista por candidato. O acompanhamento do ATS mostra a evolução por vaga com recorte das cinco últimas datas de entrevistas concluídas, sob os escopos de compartilhamento existentes e com contagens distintas de pessoas e atividades. O link fictício foi exercitado a 1440 e 390 px. A comparação visual com a referência permanece sujeita ao aceite do responsável.
- **BL-023 — Contratação.** A reversão fictícia pela ficha abriu o Kanban e o cartão continuou visível após recarga. A consulta ao banco local confirmou a etapa de destino, status ativo, data de contratação limpa e evento com a justificativa. Testes de integração cobriram autorização, justificativa, contagem de vagas preenchidas e histórico.
- **BL-024 — DISC.** A central distingue link gerado de resposta pendente após envio por e-mail ou registro manual do WhatsApp. O navegador em 390 px verificou emissão simulada, confirmação de renovação após recarga, preservação do convite quando a confirmação é recusada e abertura do novo link. O banco local confirmou um convite cancelado, um ativo e zero e-mails ou eventos de envio. A suíte cobre isolamento, expiração, retomada, conclusão e revisão humana. O fluxo real com a metodologia autorizada e o aceite da recrutadora continuam para homologação operacional.

Executados `npm ci`, geração do Prisma, `npm run typecheck`, `npm test` e `npm run build`. Suíte completa aprovada com **1.114 testes em 106 arquivos** e migrações aplicadas do zero no PostgreSQL 17 descartável. A primeira rodada revelou uma falha na comparação de nomes com acentos na sugestão de duplicatas. A correção reutiliza `public.rga_fold` e passou na repetição da suíte. Os testes de navegador usaram uma segunda base local com dados fictícios e bloquearam navegação externa. A prévia com fundo fictício usou o armazenamento local do servidor de desenvolvimento.

Diferença da branch de homologação auditada sem mudanças no Dockerfile, Cloud Build, workflows ou migrações. A integração do PR #66 é técnica. O gatilho fica a cargo do responsável e os cinco itens continuam sujeitos ao aceite operacional em homologação.
