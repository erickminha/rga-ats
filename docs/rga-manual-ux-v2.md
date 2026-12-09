# RGA ATS — Manual de UX e produtividade v2
**Diretriz de produto e missão de implementação para Codex**
09/12/2026 · Destino: homolog · Base observada: 3204dab820195d2b86772e4b4cfd6b0fd3271bf8

## 1. Mandato
A RGA necessita de uma evolução perceptível de experiência, não de mais uma rodada de sombras, bordas, ícones e espaçamentos. O PR #69 (Manus) preservou fluxos e alterou principalmente apresentação. Seu relatório registra limitações de testes autenticados, antes/depois equivalente e viewports. A entrega não satisfaz o aceite de produto. Aproveitar o que é útil, não desfazer por princípio. Este manual complementa docs/rga-ux-design-system.md e docs/rga-ux-operacao.md e prevalece em decisões de UX conflitantes. Não altera regras de segurança ou metodologia de avaliação.

A usuária de referência é Rayane, recrutadora que opera várias empresas, vagas e candidatos ao longo do dia. O sistema deve permitir concluir tarefas com rapidez, manter contexto e demonstrar que a ação ocorreu. A aparência deve ser profissional e institucional, com clara diferença de organização, legibilidade e eficiência; preservar a identidade RGA.

### Premissas obrigatórias
- Menos cliques, menos telas intermediárias, menos digitação e menos espera. Um clique deliberado em ação reversível deve executá-la; permitir desfazer quando a operação realmente puder ser revertida, respeitando regras e histórico. Não transformar toast em segundo clique obrigatório.
- Confirmação somente para ação irreversível, compartilhamento sensível, emissão final que exige revisão, cancelamento com efeitos materiais, envio de comunicação ou transição de risco. Usar confirmação específica, não "tem certeza?" genérico. Inclusão no funil não exige confirmação.
- Manter contexto: ao voltar, conservar busca, vaga, filtros, ordenação, paginação e seleção compatíveis. Não recarregar a página inteira por mutação simples. Usar navegação e atualização do servidor existentes, com feedback e prevenção de duplicidade.
- Uma ação principal por contexto; ações frequentes expostas com texto, secundárias em menu. Não esconder operações essenciais atrás de hover, submenu ou ícone sem rótulo. Não duplicar CTA sem motivo.
- Dados essenciais primeiro; detalhes sob demanda. Usar espaço para informação e tarefa, não decoração. Interface em português brasileiro, mensagens específicas, datas DD/MM/AAAA, horário explícito onde pertinente.
- Responsividade real, acessibilidade, permissões e isolamento multi-organização; nenhum dado de candidato real em evidência pública. Não alterar pontuação, classificação, parecer, privacidade, integração ou regras de negócio por conveniência visual. Não criar contagens, resultados, dados ou estados simulados no ambiente real.

## 2. Antes de codificar: diagnóstico executável
Ler os documentos de UX anteriores, PR #69, backlog operacional e docs/rga-prompt-disc-assistente-20261209.md. Atualizar a base para origin/homolog e coordenar com o Codex que trabalha nas correções DISC, IA, inclusão direta e Word/PDF. Não sobrescrever alterações concorrentes. Usar branch ux/rga-produtividade-v2, ou branch equivalente exclusiva. Identificar rotas, componentes, server actions, query params, permissões e dependências compartilhadas. Reproduzir os fluxos autenticados com fixtures sintéticas representativas (várias vagas, empresas, candidatos, entrevistas, pendências e estados). Registrar baseline de cliques, trocas de tela, digitação e tempo por jornada com mesma tarefa e dispositivo. Não contar digitação como clique; registrar separadamente. Não medir apenas estética. Sem baseline comprovado, marcar pendente, não inventar.

## 3. Sistema visual obrigatório
Usar Brand Book já versionado: azul #1581C9, azul de ação #116DA9, roxo #6C336E, amarelo #F9C82B, cinza #F5F5F5, tinta #161D27; Poppins e Lato locais, logo institucional cadastrado. Usar tokens existentes ou consolidar tokens em camada única. Não substituir marca, logo ou biblioteca sem autorização.
- Layout desktop: menu lateral estável, conteúdo com largura útil, cabeçalho enxuto com título/contexto e ação principal; breadcrumb quando há hierarquia; navegação móvel adaptada, sem menu duplicado ou links inacessíveis.
- Hierarquia: títulos de página 24–28px, seção 18–20px, corpo 14–16px, metadados 12–13px legíveis; espaçamento em múltiplos de 4/8px; densidade de tabela regulada pelo conteúdo. Não aumentar cabeçalhos a ponto de esconder a operação.
- Controles: altura confortável (alvo 40px desktop e 44px touch); foco visível, estados hover/disabled/loading, ação primária azul, secundária neutra; alerta destrutivo distinto. Status sempre texto + cor, não cor isolada. Contraste alvo WCAG 2.2 AA (4,5:1 texto normal, 3:1 texto grande e componentes pertinentes). Validar teclado, ordem de foco, nomes acessíveis e zoom 200%.
- Componentes reutilizáveis: PageHeader, ActionBar, FilterBar, DataTable, EmptyState, StatusChip, loading/skeleton, feedback, drawer/painel de detalhe, menu de ações. Evitar CSS duplicado, divergência de comportamento, wrappers desnecessários. Usar Lucide existente. Sem nova biblioteca, fonte remota, animações pesadas ou serviço pago sem justificativa.
- Formulários: agrupamento por finalidade, campos essenciais primeiro, rótulos persistentes, exemplos curtos, validação junto ao campo, opcionais identificados, estado salvo/não salvo claro, manutenção de valores em erro. Autosave apenas para rascunhos quando seguro, nunca para emitir/enviar; evitar perda de dados.
- Listas: cabeçalho fixo quando útil, filtros visíveis e removíveis, busca com debounce quando apropriado, coluna principal identificável, ações frequentes acessíveis, paginação/virtualização existente. Em mobile, priorizar informação e ações; não exigir rolagem horizontal para executar tarefa essencial. Kanban pode rolar horizontalmente com alternativa Lista.

## 4. Arquitetura operacional
Organizar menu por trabalho, não por implementação técnica. Proposta inicial, a validar contra rotas reais e permissões:
- Operação: Painel, Vagas, Funil, Banco de talentos, Entrevistas, Tarefas.
- Avaliações: Central DISC e acesso aos pareceres existentes no contexto do candidato; se houver central de pareceres existente, expor sem duplicar rota. Não criar módulo vazio.
- Gestão: Empresas, Relatórios, Configurações; Assistente IA acessível globalmente. Comercial/Financeiro somente quando funcional e autorizado.
Preservar links e deep links existentes, busca global, ações de voltar e navegação por teclado. Não expor menu não autorizado. Não remover funcionalidade por não caber no layout.

## 5. Jornadas e critérios de aceite
As metas abaixo são orçamentos de interações a partir do contexto indicado, não medições atuais. Contar ações deliberadas, não a digitação dos campos necessários. Nunca sacrificar validação, revisão, consentimento ou segurança para atingir número. Se a meta não for tecnicamente possível, explicar e apresentar a melhor alternativa.

| Jornada | Reformulação exigida | Meta/aceite |
|---|---|---|
| Dashboard /dashboard | Foco em trabalho do dia: vagas em andamento, entrevistas, tarefas, avaliações/pareceres pendentes com links para recortes reais. Retirar duplicidade de indicadores; distinguir pessoas de participações. | Abrir fila de trabalho em 1 clique a partir do indicador; números conciliados com origem. |
| Vagas /postings e /postings/[id] | Lista única pesquisável, filtros por empresa/status, resumo e ações no contexto. Detalhe com abas ou seções claras: visão geral, candidatos/funil, critérios e dados da vaga. Cadastro dividido por blocos essenciais/opcionais, sem wizard artificial. | Abrir vaga em 1 clique na lista; acessar funil em até 1 clique no detalhe; salvar cadastro com um submit após preencher. |
| Banco /contacts e mineração | Priorizar nome, cargo pretendido, cidade/UF, origem/atualização e situação na vaga; abrir ficha/CV em contexto quando seguro. Filtros persistentes, evidência da busca e seleção clara. Incluir na vaga escolhida diretamente. | Incluir em 1 clique após vaga selecionada, sem confirmação; feedback e contador atualizados; voltar à lista com mesmos filtros. Seleção em lote quando existente. |
| Funil /pipeline e /pipeline/operacao | Kanban e lista coerentes, cartões compactos com nome e próximos passos, etapa/contagem visível, arrastar quando permitido e ação alternativa acessível. Painel contextual de candidato sem perder coluna/filtro. | Abrir ficha em 1 clique; mover etapa comum com uma ação, salvo transição protegida; persistência após reload; retirada posterior sem exclusão do cadastro. |
| Ficha /candidates/[id] | Cabeçalho compacto com candidato, vaga e etapa; ações profissionais de contato/CV; seções claras de resumo, histórico, entrevista, DISC e parecer. Expor próximas ações e pendências; dados ausentes sinalizados. | Abrir currículo, solicitar DISC ou abrir parecer em 1 clique na ficha, quando autorizado; retorno mantém contexto. |
| Central DISC /disc | Vaga, busca e status de avaliação no mesmo fluxo; mostrar estado e motivo do bloqueio, prazo e histórico; ação principal de gerar/renovar link conforme autorização. | Após escolher vaga/candidato, gerar link em 1 clique quando não houver renovação que invalide convite; copiar em 1 clique. Não contornar os gates metodológicos. Coordenar com correção funcional. |
| Parecer | Editor com seções ordenadas conforme modelo vigente, pré-preenchimento explicável, estado rascunho/salvo/emitido e revisão humana; Word/PDF claros junto à versão; preservar histórico. | Abrir editor em 1 clique na ficha; baixar formato em 1 clique após salvar/emitir; revisão final obrigatória preservada. Validar fidelidade ao modelo em tarefa própria. |
| Assistente IA e mineração | Campo de pergunta claro, exemplos profissionais clicáveis, resposta visível, carregamento, cancelar se suportado, erro e fallback local. Evidências de resultados e link à ficha autorizada, sem inventar perfis. | Enviar pergunta com um submit/Enter, resposta ou erro explícito; refinar sem perder busca. Nunca resposta em branco. |
| Entrevistas e tarefas | Agenda/lista com data, vaga, responsável, status, próxima ação; filtrar hoje/pendentes; criar a partir do contexto da ficha quando suportado. | Acessar agenda de hoje em 1 clique do painel; concluir tarefa reversível em 1 clique; agendamento exige dados necessários e confirmação de envio quando aplicável. |
| Empresas /clients | Nome, contato institucional, vagas e pendências relevantes; detalhe com navegação direta para vagas e ações existentes. | Acessar vagas da empresa em 1 clique no detalhe; manter contexto. |
| Portal cliente /share/[token], DISC público e candidatura | Experiência simples, institucional, mobile-first, escopo e identidade claros, links inválidos/expirados tratados. Mostrar progresso real, não induzir respostas DISC. | Jornada completa em 390×844; sem login indevido, vazamento entre empresas ou ações inacessíveis; preservar revisão/autorização. |

## 6. Estados obrigatórios e desempenho
Toda tela de dados deve ter estado carregando, vazio inicial, nenhum resultado por filtro, erro recuperável e sucesso, quando aplicável. Toda mutação deve ter pending, resultado e prevenção de reenvio. Erro deve explicar o que fazer, sem revelar logs ou segredos. Se a atualização otimista falhar, restaurar estado e notificar; evitar confirmação adicional. Desfazer deve chamar operação real permitida e não apagar trilha. Evitar fetch duplicado, N+1, payloads grandes, leitura integral de CV por lista, re-renderizações desnecessárias e novas chamadas externas automáticas. Reutilizar paginação/cache. Medir tempos antes/depois no mesmo ambiente/fixtures, separar latência externa. Meta: não piorar tempo p95 observado por jornada em mais de 10% sem justificativa; reduzir cliques totais nas jornadas prioritárias que hoje excedem as metas em pelo menos 25% quando viável, documentando cada exceção. Não fabricar benchmark.

## 7. Fases de implementação
1. UX-01 — diagnóstico, mapa de jornadas, shell/navegação, componentes e baseline; apresentar comparativos de estrutura e plano de alterações de fluxos, não apenas CSS.
2. UX-02 — produtividade central: Vagas, Banco, Funil e Ficha. Integrar inclusão direta e persistência do contexto; verificar concorrência com pacote de correção atual.
3. UX-03 — trabalho diário: Painel, Entrevistas, Tarefas, Empresas; integrar interface de Assistente, DISC e Parecer ao trabalho existente sem refazer correções paralelas.
4. UX-04 — portais externos, acessibilidade, responsividade, regressão, desempenho e aceite. Executar jornada ponta a ponta.

Manter commits agrupados por fase, preferir PRs pequenos revisáveis em vez de reescrita total. Se um agente executar tudo, fornecer PR consolidado com commits separados e checklist; não marcar fase concluída antes das evidências. Não abrir quatro PRs conflitantes. Não publicar fases incompletas em produção apenas para mostrar progresso. Não trabalhar módulos futuros neste ciclo.

## 8. Matriz de homologação e evidências
- Testar browser real autenticado via Playwright ou ferramenta equivalente (usar estrutura existente, ou justificar adição apenas de ferramenta de teste); 1440×900 desktop, 1024×768 tablet e 390×844 mobile, zoom 200%, tema escuro se já suportado, teclado e perfil de acesso restrito.
- Mesmos fixtures, rota, viewport, tarefa e estado para antes/depois; capturas relevantes, sem dados reais. Para cada jornada prioritária, incluir vídeo/trace ou sequência de screenshots que demonstre ação, persistência e retorno, além da tabela de cliques e tempos. Não usar imagem estática como prova de operação. Se ferramenta indisponível, registrar bloqueio e não autoaprovar.
- Testes de isolamento, autorização servidor, duplicidade, erro/retry, concorrência, preservação de seleção/filtros, atualização após reload, arraste e alternativa por teclado, download Word/PDF, links revogados, IA sem provedor, retorno correto. Sem disparos reais.
- Executar npm ci, npm run typecheck, npm test com PostgreSQL descartável, npm run build, git diff --check e CI de segurança. Não enfraquecer testes, tolerar nova falha ou excluir cobertura para passar. Sem acesso de escrita a Neon produtivo, sem segredos em código/logs. Preservar cloudbuild.yaml, cache, tags ativo/rollback/build-cache, IAM, políticas de limpeza e proteção de branch.

### Tabela obrigatória de entrega (preencher com medições)
| Jornada | Cliques antes/depois | Tempo antes/depois | Evidência antes/depois | Teste funcional | Resultado |
| --- | --- | --- | --- | --- | --- |
| Incluir candidato | a medir | a medir | links | a executar | pendente |
| Voltar à lista preservando busca | a medir | a medir | links | a executar | pendente |
| Operar funil | a medir | a medir | links | a executar | pendente |
| Gerar convite DISC | a medir | a medir | links | a executar | pendente |
| Baixar parecer Word/PDF | a medir | a medir | links | a executar | pendente |
| Consultar assistente | a medir | a medir | links | a executar | pendente |

## 9. Critério eliminatório, entrega e deploy
Não aceitar entrega cujo resultado principal seja alteração de CSS, sombras, bordas, screenshots ou documentação. Exigir mudanças perceptíveis de organização das telas e redução mensurável de atrito nos fluxos. Não declarar "UX concluída" somente por CI verde. O Codex deve reportar arquivos, mudanças de comportamento autorizadas, comparativos, métricas, testes, riscos e pendências. Merge após gates técnicos e revisão de integração com o pacote operacional. Deploy único autorizado ou informar hash e link do gatilho se não houver acesso. Conferir revisão Cloud Run efetivamente servida e smoke das jornadas. Aceite de produto final: Eric e Rayane conseguem realizar as tarefas sem regressão e percebem melhora prática. Registrar aceite ou pontos pendentes no backlog; não encerrar com base em autoavaliação. 
