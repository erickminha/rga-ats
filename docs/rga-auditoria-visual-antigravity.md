# Auditoria visual transversal — RGA ATS | Rodada 3

## Escopo, base e isolamento

- Repositório: `erickminha/rga-ats`
- Base/merge-base: `origin/homolog` em `c300da64b664b4facb7bb3b7dca0d8171cb9d6bd`.
- Branch: `design/rga-visual-refinement`; PR #69 permanece draft, sem merge, deploy, release ou Cloud Build.
- Missão: evolução de apresentação por jornada, sem alteração de lógica, dados, regras, eventos, permissões, contratos, integrações ou infraestrutura.
- Áreas protegidas: DISC, parecer profissional, autenticação, banco, API, server actions, componentes funcionais compartilhados sob responsabilidade de outros agentes.
- Ambiente: PostgreSQL 16 descartável local, fixtures sintéticas e conta ADMIN fictícia autenticada pelo formulário normal. Nenhum Neon, segredo real, PII ou serviço produtivo foi acessado.

## Diagnóstico e intervenção por jornada

| Jornada/rota | Problema real observado | Intervenção visual da Rodada 3 | Evidência autenticada | Resultado |
|---|---|---|---|---|
| `/candidates/[id]` (ficha) | Identidade, contexto da vaga, status e ações competiam no mesmo agrupamento; ficha longa precisava de um ponto focal mais claro. | Superfície de identidade com acento institucional e contexto/status separado visualmente, preservando `CandidateStatusControls`, currículo, compartilhar, tags, links, histórico e áreas DISC/parecer. Arquivo: `src/components/candidate-profile.tsx`. | [ficha depois](evidencias/rga-visual/rodada-3/depois/candidate-profile.webp) | PASS visual na renderização ADMIN; interação funcional não destrutiva. Antes equivalente da ficha não foi capturado nesta rodada. |
| `/postings` | Toolbar misturava navegação, chips, filtros e busca; tabela densa precisava de uma região de operação identificável. | Toolbar responsiva com superfície e busca flexível, mantendo todos os chips, tabs, query params e ações. Arquivo: `src/app/(app)/postings/screen.tsx`. | [vagas depois](evidencias/rga-visual/rodada-3/depois/postings.webp) · [antes rodada 2](evidencias/rga-visual/rodada-2/antes/postings.webp) | PASS visual autenticado; par antes/depois tem viewport histórica de 893×768. |
| `/postings/[id]` | Resumo e cinco contagens eram uma superfície contínua com pouca hierarquia numérica. | Cabeçalho/resumo com acento de contexto e métricas em células visuais, sem alterar contagens, links, forms, `details`, permissões ou áreas de avaliação. Arquivo: `src/app/(app)/postings/[id]/page.tsx`. | Inspecionado autenticadamente; screenshot específica do detalhe não foi capturada nesta sessão. | PASS de inspeção; evidência formal do detalhe está BLOQUEADA. |
| `/postings/new` | Formulário longo tinha campos visualmente uniformes e exigia leitura vertical. | Preservação da estrutura e dos controles compartilhados; a jornada foi inspecionada autenticadamente para não introduzir wrappers que alterassem formulário. | [formulário depois](evidencias/rga-visual/rodada-3/depois/posting-new.webp) | PASS de não regressão visual; não foi adicionada lógica nem novo campo. |
| `/pipeline?view=kanban` | Colunas e cartões tinham pouca affordance de arraste, estado vazio e cabeçalho de coluna. | Colunas com altura mínima/cabeçalho sticky e cartões draggable com cursor/estado visual; DnD, `dataTransfer`, drop zones, confirmações e regras de etapa preservados. Arquivo: `src/components/recruiting-board.tsx` e `globals.css`. | [Kanban depois](evidencias/rga-visual/rodada-3/depois/pipeline-kanban.webp) · [antes rodada 2](evidencias/rga-visual/rodada-2/depois/pipeline.webp) | PASS de renderização autenticada; DnD não foi mutado. Persistência pós-reload e papel restrito permanecem pendentes de execução formal. |
| `/contacts` / banco | Tabela densa precisava de uma indicação de overflow intencional sem perder seleção e carregamento incremental. | Hook visual de tabela de talentos com scrollbar e pista de leitura lateral; seleção, paginação, cache, virtualização e bulk actions preservados. Arquivo: `src/components/contacts-table.tsx`. | [antes rodada 2](evidencias/rga-visual/rodada-2/antes/contacts.webp) | PASS de escopo; screenshot carregada da lista não foi duplicada nesta rodada por carregamento prolongado do servidor local. |
| `/clients` | CTA separado do cabeçalho e filtros/resultados pouco associados. | CTA existente movido para o slot visual de ações do `PageHeader`; href, permissão, texto e ícone preservados. Arquivo: `src/app/(app)/clients/page.tsx`. | [empresas depois](evidencias/rga-visual/rodada-3/depois/clients.webp) · [antes rodada 2](evidencias/rga-visual/rodada-2/antes/clients.webp) | PASS visual autenticado. |
| `/interviews` | Linhas da agenda comprimiam identificação e status; vazio parcial era texto solto. | Linha com hook de foco/hover responsivo e vazio parcial em superfície tracejada. Arquivo: `src/app/(app)/interviews/screen.tsx`. | [entrevistas depois](evidencias/rga-visual/rodada-3/depois/interviews.webp) · [antes rodada 2](evidencias/rga-visual/rodada-2/antes/interviews.webp) | PASS visual autenticado. |

A auditoria paralela também identificou riscos adicionais documentados para futura iteração: truncamento de nomes/e-mails longos no banner de duplicidades, formulário de vaga sem agrupamento visual suficiente, tabela do banco com rail oculto em mobile, ações hover-only no rail, feedback de erro/pending em formulários, e densidade de notetaker/feedback. Eles não foram convertidos em mudanças funcionais nesta rodada.

## Iconografia, acessibilidade e responsividade

A rodada reutiliza a iconografia Lucide/SVG existente em ações já rotuladas e não adiciona dependências, raster, fontes externas ou novos ícones ambíguos. O CSS permanece escopado a `.rga-workspace`, usa tokens RGA e reforça `:focus-visible`, contraste, superfícies, estados de tabela/Kanban, `min-width` e scroll intencional. Não foram ocultadas colunas, ações, campos ou mensagens. A inspeção autenticada confirmou a sessão ADMIN, navegação, filtros, formulário, ficha, lista Kanban, empresas e entrevistas.

A ferramenta de navegador sandbox não expõe controle de viewport. As capturas novas foram preservadas com a dimensão efetiva retornada pela ferramenta, não rotuladas artificialmente como 1440×900, 1024×768 ou 390×844. Portanto, a matriz obrigatória de três viewports, zoom 200%, modo escuro e papel `LIMITED_TEAM_MEMBER` permanece **BLOQUEADA**, não declarada como cumprida. As capturas são evidência de renderização, não prova isolada de comportamento.

As seis capturas novas foram verificadas com Pillow e têm exatamente **893×768 px**, em RGB: `candidate-profile.webp`, `clients.webp`, `interviews.webp`, `pipeline-kanban.webp`, `posting-new.webp` e `postings.webp`.

## Arquivos da Rodada 3

Código alterado, exclusivamente visual:

- `src/app/globals.css`
- `src/app/(app)/clients/page.tsx`
- `src/app/(app)/interviews/screen.tsx`
- `src/app/(app)/postings/[id]/page.tsx`
- `src/app/(app)/postings/screen.tsx`
- `src/components/candidate-profile.tsx`
- `src/components/contacts-table.tsx`
- `src/components/recruiting-board.tsx`

Evidências novas:

- `docs/evidencias/rga-visual/rodada-3/depois/clients.webp`
- `docs/evidencias/rga-visual/rodada-3/depois/candidate-profile.webp`
- `docs/evidencias/rga-visual/rodada-3/depois/interviews.webp`
- `docs/evidencias/rga-visual/rodada-3/depois/pipeline-kanban.webp`
- `docs/evidencias/rga-visual/rodada-3/depois/posting-new.webp`
- `docs/evidencias/rga-visual/rodada-3/depois/postings.webp`

Não foram alterados `src/server/`, `src/lib/` de lógica, `src/app/api/`, `prisma/`, configurações de build/deploy, dependências, lockfile, testes existentes, DISC, parecer ou infraestrutura.

## Gate técnico

- `npm ci`: executado na preparação da branch; lockfile sem alteração.
- `npx prisma migrate deploy`: concluído no PostgreSQL local descartável; 53 migrações aplicadas.
- Fixtures: sintéticas, reproduzíveis pelo script fora do repositório `/tmp/seed-rga-round2.cjs`.
- Login ADMIN: aprovado pelo fluxo normal em `http://127.0.0.1:3005`.
- `npm run typecheck`: **PASS** após as mudanças da Rodada 3.
- `npm test`: **1 falha preexistente reproduzida**, 68 arquivos aprovados, 38 ignorados; 637 testes aprovados, 480 ignorados, 1 falha em `src/server/text/__tests__/host.test.ts`. No HEAD da Rodada 3 e em worktree limpo de `origin/homolog` (`c300da6`) o teste recebe `Memory grew by more than 512 MB` onde espera `ran out of heap`. Nenhum teste, limite ou código de extração foi alterado.
- `npm run build`: **PASS**; Next.js compilou e gerou 69 páginas.
- `git diff --check`: **PASS**; sem erros de whitespace.

## Critérios eliminatórios e risco residual

Não há alteração funcional, segredo, dado real, integração externa nova, merge ou deploy. Typecheck e build passaram; a única falha da suíte foi reproduzida no baseline homolog, portanto é preexistente e deve ser submetida ao aceite explícito do responsável. Permanecem bloqueios honestos para a aprovação visual final: não há comparativos equivalentes novos para todas as rotas; viewport 1440/1024/390, zoom, tema escuro, teclado completo, DnD persistente e papel restrito não foram formalmente cobertos nesta sessão. A auditoria independente deve considerar esses limites; esta branch não declara autoaprovação nem nota final.

## Auditoria do diff

O diff da Rodada 3 foi revisado contra o merge-base `c300da64b664b4facb7bb3b7dca0d8171cb9d6bd`. A única mudança estrutural é o uso do slot de `actions` do cabeçalho para renderizar o mesmo link de cadastro de empresa; href, texto, permissão e ícone são idênticos. As demais mudanças são classes/seletores visuais. Não houve merge, deploy, release, alteração de PRs Codex ou acesso a ambientes produtivos.

## Rodada 4 — experiências externas do cliente e do candidato

### Escopo e arquivos

A Rodada 4 ficou restrita às duas jornadas externas solicitadas. O acompanhamento de cliente recebeu uma camada de apresentação executiva em `src/app/share/[token]/page.tsx`, com cabeçalho contextual, marca Source autorizada, indicadores existentes, evolução por vaga, etapas, entrevistas/datas e funil ativo com iconografia vetorial contextual. O questionário recebeu refinamento mobile-first em `src/app/avaliacao-disc/page.tsx`, `src/components/candidate-disc-form.tsx` e `src/app/globals.css`, incluindo marca, hierarquia, progresso, grupos, controles touch-friendly, foco, feedbacks e ações.

Não foram alterados `src/app/avaliacao-disc/actions.ts`, `src/lib/native-disc`, `src/app/share/view/page.tsx`, `src/app/share/page.tsx`, endpoints de documentos, `src/server/`, `prisma/`, tokens/fragmentos/cookies, cálculo de indicadores, ordem/número de itens, textos metodológicos, escala 4–1, duplicidade, rascunho, revisão, submissão ou gates. O escopo `shortlist` e a apresentação do parecer compartilhado permaneceram visualmente isolados.

### Matriz de evidências e acessibilidade

| Jornada | Estado normal | Vazio/erro disponível | Viewports exigidos | Resultado da evidência |
|---|---|---|---|---|
| Acompanhamento `/share/[token]` | Painel com métricas, vagas, etapas e funil | Link inválido/expirado/revogado e isolamento por empresa permanecem protegidos pelo fluxo existente | 1440×900, 1024×768, 390×844 | BLOQUEADO: a ferramenta de navegador desta sandbox não expõe controle de viewport nem foi possível publicar tokens fictícios nas evidências |
| DISC `/avaliacao-disc#fragmento` | Instruções, progresso, grupo, selects e ações | Carregando, erro, inconclusão/reteste e concluído receberam superfícies visuais; regras de estado permanecem no fluxo existente | 1440×900, 1024×768, 390×844 | BLOQUEADO pelos mesmos limites de viewport/token; não declarar screenshot como uma das dimensões exigidas |

O CSS externo usa foco visível de alto contraste, selects com área mínima de toque, botões com altura confortável, quebra mobile das ações e redução de densidade sem ocultar dados. A iconografia é Lucide/SVG já disponível no projeto, sempre acompanhada por rótulo textual; nenhum ícone, cor ou exemplo induz resposta DISC. A inspeção estática não encontrou overflow intencional no documento mobile, mas zoom 200%, teclado completo, contraste medido por ferramenta automatizada e teste de navegador dos tokens não foram formalmente executados nesta rodada e permanecem pendentes para auditoria independente.

### Gate técnico e risco residual da Rodada 4

- `npm ci`: **PASS**; 694 pacotes instalados, lockfile sem alteração. O npm reportou 36 vulnerabilidades já presentes na árvore (11 moderadas, 21 altas e 4 críticas); nenhuma dependência foi adicionada pela Rodada 4.
- `npm run typecheck`: **PASS**.
- `npm test`: **637 aprovados, 480 ignorados, 1 falha em 107 arquivos**; a falha em `src/server/text/__tests__/host.test.ts` é a divergência baseline já reproduzida: esperado `ran out of heap`, recebido `Memory grew by more than 512 MB`. Nenhum teste, limite ou código de extração foi alterado.
- `npm run build`: **PASS**; Prisma Client regenerado, Next.js compilado, TypeScript concluído e 69 páginas estáticas/dinâmicas geradas.
- `git diff --check`: **PASS** antes da documentação.

Não houve acesso ao Neon, dados reais, credenciais reais, telemetria, dependência nova, merge ou deploy. O risco residual é de evidência operacional: a matriz de três viewports, estados autenticados com token fictício, preenchimento completo/duplicado, submissão/retomada DISC, reteste inconclusivo, teclado, zoom 200% e tentativa entre empresas precisam de execução pela auditoria independente ou por uma ferramenta de navegador que permita esses controles. Esta seção não declara nota 9/10 nem autoaprovação; ela registra o acabamento implementado e os bloqueios honestos.
