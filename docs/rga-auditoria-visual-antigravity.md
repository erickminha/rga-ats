# Auditoria visual transversal — RGA ATS | Rodada 2

## Escopo e isolamento

- Repositório: `erickminha/rga-ats`
- Base incorporada: `origin/homolog` em `c300da64b664b4facb7bb3b7dca0d8171cb9d6bd`
- Branch de trabalho: `design/rga-visual-refinement`
- PR: #69, mantido em draft; sem merge, deploy, release ou Cloud Build.
- Escopo: apresentação visual, hierarquia, legibilidade, densidade, responsividade e consistência; sem alteração de lógica, regras, eventos, permissões, dados de produção, integrações, infraestrutura, dependências ou contratos.
- Áreas preservadas: DISC, avaliação DISC, ficha/controles nativos DISC, parecer profissional, editor e geração de documentos.

A validação foi feita em PostgreSQL 16 local descartável (`rga_ats_local`), sem acesso ao Neon, com uma organização fictícia, contas ADMIN/LIMITED_TEAM_MEMBER/TEAM_MEMBER, três vagas, três empresas, oito talentos, seis etapas de funil, três entrevistas, pool estático, nota e tarefa. As contas de teste foram criadas diretamente no banco local com o mesmo hash/fluxo de credenciais usado pelo produto e autenticadas pelo formulário normal.

## Matriz da Rodada 2

| Rota | Estado autenticado | Problema observado antes | Refinamento aplicado | Evidência |
|---|---|---|---|---|
| `/postings` | 3 vagas: rascunho, publicada e interna; filtros e busca | Cabeçalho e tabela com hierarquia plana, excesso de ruído visual e overflow pouco claro | Cabeçalho editorial compartilhado; tabela com wrapper sem recorte do conteúdo, tokens de superfície, cabeçalho e hover legíveis | [antes](evidencias/rga-visual/rodada-2/antes/postings.webp) · [depois](evidencias/rga-visual/rodada-2/depois/postings.webp) |
| `/pipeline` | 7 participações em 6 etapas; modo lista | Estrutura densa e sem reforço editorial consistente | Cabeçalho compartilhado, tokens de cartões/estágios e foco/hover escopados; DnD preservado | [depois capturado](evidencias/rga-visual/rodada-2/depois/pipeline.webp) |
| `/contacts` | 8 talentos, tags, pool e observação longa | Tabela/lista com baixa separação visual e contexto fraco | Cabeçalho editorial, superfícies e campos adaptáveis; textos longos permanecem navegáveis | [antes](evidencias/rga-visual/rodada-2/antes/contacts.webp) · [depois](evidencias/rga-visual/rodada-2/depois/contacts.webp) |
| `/clients` | 2 empresas ativas e 1 inativa | Cards e filtros sem uma gramática editorial uniforme | Cabeçalho, superfícies, estados e controles alinhados ao workspace | [antes](evidencias/rga-visual/rodada-2/antes/clients.webp) · [depois](evidencias/rga-visual/rodada-2/depois/clients.webp) |
| `/interviews` | 2 futuras e 1 concluída | Agenda funcional, mas com hierarquia discreta | Cabeçalho, agrupamento de estados e superfícies compartilhadas | [antes](evidencias/rga-visual/rodada-2/antes/interviews.webp) · [depois](evidencias/rga-visual/rodada-2/depois/interviews.webp) |
| `/tasks` | 1 tarefa pendente, formulário e filtros | Formulário e resumo com pouca diferenciação | Cabeçalho, campos, cards, foco e responsividade compartilhados | [depois capturado](evidencias/rga-visual/rodada-2/depois/tasks.webp) |
| `/dashboard` | Métricas, funil e agenda preenchidos | Referência visual já aprovada | Preservado como referência; tokens novos não alteram seu fluxo | Sessão autenticada validada no navegador sandbox |
| `/settings`, `/search`, `/review`, `/reports` | Rotas compiladas e inventariadas | Sem alteração funcional | Camada escopada ao workspace; áreas DISC/parecer preservadas | Verificação de build; captura pendente |

### Nota sobre dimensões

Os screenshots autenticados disponíveis nesta execução foram produzidos pelo navegador sandbox em viewport efetiva de **893×768**. A ferramenta de navegador usada nesta sessão não expôs controle de viewport para gerar honestamente 1440×900, 1024×768 e 390×844. Portanto, não há PNG/WebP artificialmente rotulado como desktop/tablet/mobile. A cobertura de 1440/1024/390 deve ser complementada em uma execução com controle de viewport; esta limitação não invalida os pares autenticados existentes.

## Alterações implementadas

1. `src/components/page-header.tsx`: cabeçalho editorial compartilhado com marcador institucional, breadcrumb textual “Workspace RGA”, título com escala responsiva, subtítulo com largura legível e ações alinhadas; props e comportamento inalterados.
2. `src/app/(app)/postings/screen.tsx`: classes semânticas apenas na tabela e no wrapper (`rga-data-table-wrap`, `rga-data-table`, `rga-data-table__row`), mantendo links, filtros, menus, publicação e contratos existentes.
3. `src/app/globals.css`: camada escopada ao workspace com tokens derivados de `--color-*`, grid extremamente sutil no canvas, cabeçalho editorial, foco visível, superfícies, tabela com overflow externo, estados de hover e adaptação mobile. As cores anteriormente fixas em tabela, campos, estágios e estados foram substituídas por `color-mix`/tokens para compatibilidade com claro/escuro.

Não foram adicionadas dependências. Não houve alteração em `src/lib`, `src/server`, Prisma, autenticação, handlers, componentes DISC, pareceres ou integrações.

## Testes e validação

- `npm ci`: executado anteriormente na preparação da branch; lockfile sem alteração.
- `npx prisma migrate deploy`: concluído no PostgreSQL local descartável; 53 migrações aplicadas.
- Seed fictício: concluído; dados não reais e isolados localmente.
- Login ADMIN pelo formulário normal: aprovado em `http://127.0.0.1:3005`.
- Sessão autenticada: dashboard, vagas, funil, talentos, empresas, entrevistas e tarefas carregaram com dados fictícios.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado; compilação das rotas concluída, 69 páginas estáticas geradas.
- `npm test`: 68 arquivos aprovados, 38 ignorados; 637 testes aprovados e 480 ignorados. Permanece 1 falha em `src/server/text/__tests__/host.test.ts`: o ambiente retornou `Memory grew by more than 512 MB` onde o teste espera `ran out of heap`. Nenhum teste, limite ou código de extração foi alterado.
- `git diff --check`: executado após a atualização deste relatório, sem erros de whitespace.

## Interações e limites

A sessão autenticada confirmou navegação e renderização de filtros, busca, links, formulário de tarefa, ações de vaga, listagem de talentos, agenda e permissões visíveis para ADMIN. Não foram executadas mutações destrutivas nem mensagens, e nenhum dado real foi acessado. DnD, edição completa, teclado, zoom, dark mode e a conta LIMITED_TEAM_MEMBER ainda precisam de uma rodada manual/automatizada com viewport controlável para evidência formal.

## Auditoria do diff

Arquivos alterados nesta Rodada 2:

- `src/app/globals.css`
- `src/app/(app)/postings/screen.tsx`
- `src/components/page-header.tsx`
- `docs/rga-auditoria-visual-antigravity.md`
- `docs/evidencias/rga-visual/rodada-2/antes/*.webp`
- `docs/evidencias/rga-visual/rodada-2/depois/*.webp`

Arquivos de DISC, parecer profissional, autenticação, banco, integrações e infraestrutura não foram alterados. O script de seed permaneceu fora do repositório em `/tmp/seed-rga-round2.cjs`.
