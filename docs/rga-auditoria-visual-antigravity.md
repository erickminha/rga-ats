# Auditoria visual transversal — RGA ATS

## Base e isolamento

- Repositório: `erickminha/rga-ats`
- Branch de origem lida: `docs/homologacao-operacional-rga`
- Branch de trabalho: `design/rga-visual-refinement`
- Base de homologação: `2eb34ab9df4f4d5d7850a472fc64adbb08937092` (`origin/homolog`)
- Escopo: apresentação visual apenas; sem alteração de lógica, eventos, dados, permissões, integrações, infraestrutura, dependências ou contratos.
- Áreas excluídas: DISC, avaliação DISC, ficha/controles nativos DISC, parecer profissional/editor/geração de documentos e seus fluxos.

## Plano curto antes da edição

1. Consolidar a camada visual RGA do workspace em `src/app/globals.css`, mantendo tokens oficiais, foco visível, estados existentes e responsividade.
2. Refinar superfícies, tabelas, formulários, cartões do funil e ações usando somente classes e DOM já existentes.
3. Conferir as rotas operacionais existentes por inventário estático e validação de build/testes; não criar funcionalidades.
4. Executar typecheck, testes e build; revisar o diff integral contra a base e abrir PR em draft, sem merge/deploy.

## Inventário inicial por prioridade

| Prioridade | Área/rotas | Diagnóstico | Tratamento |
|---|---|---|---|
| P0 | Dashboard, vagas, funil/lista, formulários de vaga | Dashboard é a referência RGA; demais telas tinham padrões mistos de superfícies, tabelas e densidade | Tokens/classes visuais compartilhados, sem alteração de lógica |
| P1 | Banco de talentos/busca, empresas, entrevistas, tarefas, configurações | Rotas existentes; sessão autenticada/dados fictícios não disponíveis neste ambiente | Refinamento CSS escopado ao workspace |
| P2 | Relatórios, importações, newsletters e demais rotas operacionais | Verificação por árvore, build e suíte de testes | Nenhuma funcionalidade nova; somente camada visual compartilhada |

## Implementação realizada

- `src/app/globals.css`: camada visual refinada e escopada a `.rga-workspace`, sem alterar DOM, eventos, estados, contratos ou navegação. Inclui superfícies RGA com elevação discreta, tabelas com cabeçalho/linhas mais legíveis, campos e foco visível, ações secundárias, estados de hover, cartões do funil e adaptação mobile.
- Nenhuma alteração em componentes ou arquivos de DISC/parecer.
- Nenhum arquivo proibido foi alterado.
- A transformação de hover foi deliberadamente evitada nos cartões do funil para preservar drag-and-drop e posicionamento.

## Antes/depois e evidências

As evidências foram capturadas localmente em 1440×900, 1024×768 e 390×844, sem dados pessoais:

- Antes — [desktop](/home/ubuntu/rga-ats/docs/evidencias/rga-visual/antes/desktop.png), [tablet](/home/ubuntu/rga-ats/docs/evidencias/rga-visual/antes/tablet.png), [mobile](/home/ubuntu/rga-ats/docs/evidencias/rga-visual/antes/mobile.png)
- Depois — [desktop](/home/ubuntu/rga-ats/docs/evidencias/rga-visual/depois/desktop.png), [tablet](/home/ubuntu/rga-ats/docs/evidencias/rga-visual/depois/tablet.png), [mobile](/home/ubuntu/rga-ats/docs/evidencias/rga-visual/depois/mobile.png)

A rota `/system` não ficou acessível sem autenticação neste ambiente e redirecionou para `/login`; portanto, os pares capturados comprovam baseline de não regressão do login e responsividade pública, mas não substituem a auditoria visual autenticada das rotas internas. Não foram usadas contas, credenciais ou dados reais. A comparação autenticada das telas operacionais deve ser feita na auditoria independente com dados fictícios.

## Rotas auditadas estaticamente

A árvore de `src/app/(app)` foi inventariada. As rotas operacionais existentes incluem dashboard, vagas e formulário de vaga, funil/lista/operação, banco de talentos/busca/sincronização, empresas, entrevistas, tarefas, indicações, relatórios, busca, configurações/importações e newsletters. Os estilos foram escopados ao workspace e reutilizam classes presentes, sem criar funcionalidades.

Não foram alteradas nem visualmente reestruturadas nesta missão as rotas/componentes disputados de DISC, avaliação DISC, ficha/controles nativos DISC, revisão/parecer profissional e geração de documentos.

## Validação

- `npm ci`: concluído; lockfile sem alterações.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado; 69 páginas estáticas geradas e rotas compiladas.
- `npm test`: 68 arquivos aprovados, 38 ignorados, 635 testes aprovados e 479 ignorados; 1 falha ambiental/preexistente em `src/server/text/__tests__/host.test.ts`, que esperava `ran out of heap` mas recebeu `Memory grew by more than 512 MB`. Nenhum teste foi alterado.
- `git diff --check`: aprovado; diff sem whitespace errors.

## Pendências funcionais separadas

O ambiente desta execução não ofereceu sessão autenticada nem banco descartável populado; não foi possível testar interações autenticadas de filtros, cadastro/edição, Kanban/DnD, permissões, diálogos ou estados de dados. A falha de memória do teste de `text-extract` deve ser encaminhada ao Codex; não foi corrigida nesta missão. A auditoria independente deve confirmar contraste, zoom, teclado, claro/escuro e a integridade visual de DISC/parecer antes do aceite.
