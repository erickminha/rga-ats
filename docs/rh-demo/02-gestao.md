# Épico 2/4 — Gestão de pessoas, benefícios e férias

## Prompt para o Codex
Implemente este épico no repositório erickminha/rga-ats. O objetivo é a RGA demonstrar o produto em uma reunião e validar a adesão antes de habilitar clientes. Entregue páginas navegáveis e interações reais sobre dados fictícios, não só um plano ou telas estáticas.

### Contrato comum aos quatro épicos
- Parta de homolog atualizada em branch própria. Leia instruções do repositório, procure o plano diretor 6.1–6.10 e implementações existentes. Registre no PR o que foi reaproveitado e conflitos. Preserve o ATS, portal de candidatos, permissões e fluxos atuais. Não renumere o plano.
- Prévia exclusivamente interna em /demo-rh, atrás de RGA_RH_DEMO_ENABLED=true no servidor (desligada por padrão) e autorização administrativa RGA já existente. Negar por padrão, inclusive URL direta e requisições RSC. Se não existir papel seguro, restringir a ambiente local de desenvolvimento autenticado e documentar. Nunca criar atalho de login. Perfis da demonstração são simulações, sem alterar a sessão real.
- Use somente fixtures sintéticas tipadas e estado em memória por sessão de demonstração, com reset. Nenhum dado real, nova consulta ao Neon além da autenticação existente, gravação, migração, envio, upload externo, IA, cron, polling ou integração paga. Sem mudanças em Cloud Run, Scheduler, CI ou deploy. Não usar credenciais de produção. Não disponibilizar acesso externo.
- Siga os componentes e padrões visuais do RGA, textos em pt-BR, datas brasileiras e valores em reais. Priorize celular para colaborador e desktop para RH. Teclado, foco visível, erros de formulário, estados vazios e feedback. Não deixar botões sem ação. Evitar pré-carregar listas pesadas. Não alterar prefetch global do ATS.
- Testar regras e fluxos com Vitest e ferramentas existentes, incluir casos negativos de escopo, executar verificações do projeto e build local com configuração segura. Registrar comandos, resultados e bloqueios reais. Verificar 360px e 1440px, anexar capturas sintéticas e roteiro reproduzível. Um PR por épico para homolog, com resumo, arquivos, testes, critérios marcados e instruções de reversão. Sem merge nem deploy automático.

### Dependência
Após 01 integrado, use feat/rh-demo-02. Leia o README da demo e amplie o mesmo estado, sem duplicar a navegação. Todas as rotas abaixo ficam em /demo-rh/empresa.

### Jornada e páginas
1. /pessoas — diretório com busca, equipe, situação, cargo e gestor. Ficha por pessoa com vínculo, admissão, histórico e atalhos. Simular admissão a partir de finalista aprovado no 01, revisando campos antes de confirmar e impedindo duplicidade. Permitir edição e inativação reversível, sem apagar histórico. Refletir no painel.
2. /beneficios — catálogo de alimentação, transporte e saúde com regras fictícias, vigência, parcela empresa, parcela colaborador e situação. Atribuir por pessoa ou equipe com prévia e confirmação. Encerrar vínculo sem excluir histórico. Calcular totais mensais em centavos por benefício e centro de custo. Sem desconto em folha.
3. /ferias — calendário mensal e lista por equipe, saldo demonstrativo, ausências previstas e solicitações pendentes. Criar pedido, aprovar, recusar com justificativa ou propor datas. Validar intervalo, saldo e sobreposição individual. Alertar conflito de equipe sem bloqueio automático. Usar dias corridos inclusivos e datas sem alteração por fuso. Não apresentar regras simuladas como cálculo legal.
4. /solicitacoes — caixa de entrada do RH com origem, responsável, prazo, filtros, detalhe e linha do tempo. Compartilhar as transições com a visão pessoal do 03. Disponibilizar solicitações sintéticas para testar antes do 03. Atualizar calendário, contadores e histórico no mesmo evento.

### Aceite
- [ ] Converter finalista uma vez, atribuir benefício e conferir total sem duplicação. Nova pessoa não aparece em outra empresa.
- [ ] Benefício encerrado deixa de compor o total da competência posterior. Testar arredondamento, lote repetido e valor negativo.
- [ ] Pedido de 3 dias aprovado desconta exatamente 3 uma única vez. Recusa não desconta. Cobrir virada de mês, conflito, saldo insuficiente e tentativa de aprovar duas vezes.
- [ ] Alterações permanecem ao navegar entre páginas da mesma demonstração e desaparecem no reset. Documentar o contrato usado pelo 03.
