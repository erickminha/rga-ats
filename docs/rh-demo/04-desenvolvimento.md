# Épico 4/4 — Clima, desempenho, perfil comportamental e validação comercial

## Prompt para o Codex
Implemente este épico no repositório erickminha/rga-ats. O objetivo é a RGA demonstrar o produto em uma reunião e validar a adesão antes de habilitar clientes. Entregue páginas navegáveis e interações reais sobre dados fictícios, não só um plano ou telas estáticas.

### Contrato comum aos quatro épicos
- Parta de homolog atualizada em branch própria. Leia instruções do repositório, procure o plano diretor 6.1–6.10 e implementações existentes. Registre no PR o que foi reaproveitado e conflitos. Preserve o ATS, portal de candidatos, permissões e fluxos atuais. Não renumere o plano.
- Prévia exclusivamente interna em /demo-rh, atrás de RGA_RH_DEMO_ENABLED=true no servidor (desligada por padrão) e autorização administrativa RGA já existente. Negar por padrão, inclusive URL direta e requisições RSC. Se não existir papel seguro, restringir a ambiente local de desenvolvimento autenticado e documentar. Nunca criar atalho de login. Perfis da demonstração são simulações, sem alterar a sessão real.
- Use somente fixtures sintéticas tipadas e estado em memória por sessão de demonstração, com reset. Nenhum dado real, nova consulta ao Neon além da autenticação existente, gravação, migração, envio, upload externo, IA, cron, polling ou integração paga. Sem mudanças em Cloud Run, Scheduler, CI ou deploy. Não usar credenciais de produção. Não disponibilizar acesso externo.
- Siga os componentes e padrões visuais do RGA, textos em pt-BR, datas brasileiras e valores em reais. Priorize celular para colaborador e desktop para RH. Teclado, foco visível, erros de formulário, estados vazios e feedback. Não deixar botões sem ação. Evitar pré-carregar listas pesadas. Não alterar prefetch global do ATS.
- Testar regras e fluxos com Vitest e ferramentas existentes, incluir casos negativos de escopo, executar verificações do projeto e build local com configuração segura. Registrar comandos, resultados e bloqueios reais. Verificar 360px e 1440px, anexar capturas sintéticas e roteiro reproduzível. Um PR por épico para homolog, com resumo, arquivos, testes, critérios marcados e instruções de reversão. Sem merge nem deploy automático.

### Dependência
Após 03 integrado, use feat/rh-demo-04. Concluir a demonstração integrada, inclusive a passagem entre perfis. Raiz /demo-rh. Não habilitar operação real.

### Jornada e páginas
1. /empresa/clima — montar pesquisa curta com escala de 1 a 5, pergunta opcional, público, prazo, prévia e ciclo rascunho/aberto/encerrado. /colaborador/clima permite responder uma vez. Separar controle de participação das respostas no modelo. Usar resultados agregados fictícios, sem nomes, comentários individuais ou cruzamentos identificáveis. Ocultar recortes com menos de 5 respostas, inclusive por filtro e diferença entre grupos. Tratar esse limite como escolha demonstrativa, sem prometer anonimato técnico.
2. /empresa/desempenho e /colaborador/desempenho — ciclo com competências, rubrica, metas, autoavaliação, avaliação do gestor simulado, conversa de devolutiva e publicação. Ocultar rascunho do gestor. Mostrar evolução por competência com alternativa textual e criar PDI com ação, responsável, prazo e avanço. Sem ranking automático ou decisões de emprego.
3. /colaborador/perfil-comportamental — exemplo fictício de comunicação, colaboração, forças e desenvolvimento. RH só vê a síntese expressamente compartilhada na simulação. Permitir revogar o compartilhamento. Respeitar restrições do DISC existente, sem reproduzir instrumentos, calcular escores, emitir laudo ou consumir cotas.
4. /empresa/indicadores — participação, conclusão de avaliações, PDIs e próximos passos com filtros, denominadores e links às pendências. Integrar painel do 01 e atalhos do 03. Preparar cenário reiniciável com duas empresas, equipes pequenas e grandes, gestor e colaborador. Não criar métricas falsas apresentadas como uso real.

### Aceite final
- [ ] Cobrir pesquisa encerrada, duplicidade, grupo pequeno, ausência de respostas, mudança de empresa e revogação de compartilhamento.
- [ ] Autoavaliação → devolutiva publicada → PDI concluído atualiza ambas as visões. Rascunhos permanecem privados na interface.
- [ ] Percorrer os quatro épicos em celular e desktop. Verificar links, totais, reset, escopo e regressão do ATS. Registrar rede e tempos locais, sem inferir CU-h.
- [ ] Entregar docs/rh-demo/roteiro-comercial.md com roteiro de 10 minutos, persona, cliques e resultado esperado por etapa, perguntas sobre utilidade, frequência, preço e interesse em piloto. Incluir ficha de feedback em branco e matriz demonstrado × pendente.
- [ ] Documentar pré-requisitos separados para produção: identidade, autorização no servidor por empresa e pessoa, proteção de documentos, privacidade, auditoria, retenção, recuperação e medição de custos. Nenhum convite, coleta ou ativação real.
