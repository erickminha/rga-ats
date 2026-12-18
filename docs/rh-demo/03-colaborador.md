# Épico 3/4 — Portal do colaborador, holerites e documentos

## Prompt para o Codex
Implemente este épico no repositório erickminha/rga-ats. O objetivo é a RGA demonstrar o produto em uma reunião e validar a adesão antes de habilitar clientes. Entregue páginas navegáveis e interações reais sobre dados fictícios, não só um plano ou telas estáticas.

### Contrato comum aos quatro épicos
- Parta de homolog atualizada em branch própria. Leia instruções do repositório, procure o plano diretor 6.1–6.10 e implementações existentes. Registre no PR o que foi reaproveitado e conflitos. Preserve o ATS, portal de candidatos, permissões e fluxos atuais. Não renumere o plano.
- Prévia exclusivamente interna em /demo-rh, atrás de RGA_RH_DEMO_ENABLED=true no servidor (desligada por padrão) e autorização administrativa RGA já existente. Negar por padrão, inclusive URL direta e requisições RSC. Se não existir papel seguro, restringir a ambiente local de desenvolvimento autenticado e documentar. Nunca criar atalho de login. Perfis da demonstração são simulações, sem alterar a sessão real.
- Use somente fixtures sintéticas tipadas e estado em memória por sessão de demonstração, com reset. Nenhum dado real, nova consulta ao Neon além da autenticação existente, gravação, migração, envio, upload externo, IA, cron, polling ou integração paga. Sem mudanças em Cloud Run, Scheduler, CI ou deploy. Não usar credenciais de produção. Não disponibilizar acesso externo.
- Siga os componentes e padrões visuais do RGA, textos em pt-BR, datas brasileiras e valores em reais. Priorize celular para colaborador e desktop para RH. Teclado, foco visível, erros de formulário, estados vazios e feedback. Não deixar botões sem ação. Evitar pré-carregar listas pesadas. Não alterar prefetch global do ATS.
- Testar regras e fluxos com Vitest e ferramentas existentes, incluir casos negativos de escopo, executar verificações do projeto e build local com configuração segura. Registrar comandos, resultados e bloqueios reais. Verificar 360px e 1440px, anexar capturas sintéticas e roteiro reproduzível. Um PR por épico para homolog, com resumo, arquivos, testes, critérios marcados e instruções de reversão. Sem merge nem deploy automático.

### Dependência
Após 02 integrado, use feat/rh-demo-03. Reutilize os seletores e as transições do RH. Priorize uso com uma mão no celular. Raiz /demo-rh.

### Jornada e páginas
1. /colaborador — início com próximo evento, pendências, atalhos, comunicados e solicitações recentes. /colaborador/perfil e /colaborador/beneficios exibem dados próprios, vigência e participação pessoal. Correção de cadastro gera pedido para RH sem editar o vínculo diretamente.
2. /colaborador/ferias — saldo, histórico, escolha de intervalo, resumo de dias e confirmação. /colaborador/solicitacoes acompanha andamento, resposta e contraproposta. Trocar para visão RH, decidir no fluxo do 02 e voltar à persona para ver o resultado. Impedir autoaprovação, reenvio e visualização de pedidos alheios.
3. /empresa/documentos e /colaborador/holerites — RH escolhe competência, destinatário e modelo sintético, revisa e publica; colaborador filtra mês/ano, visualiza, imprime ou baixa demonstrativo local com marca “EXEMPLO SEM VALOR OFICIAL”. Usar valores coerentes e nenhum identificador real. Permitir substituir versão com confirmação. Sem seletor de arquivo real, URL pública ou serviço de armazenamento. Revogar URLs temporárias ao trocar de contexto.
4. /colaborador/empresa e /colaborador/documentos — missão, visão, valores, políticas, manual e comunicados. RH simula rascunho, público por equipe, publicação e nova versão. Registrar ciência simulada por versão com data e resumo para RH. Diferenciar ciência de assinatura. Exibir avisos no portal sem e-mail.

### Aceite
- [ ] Fluxo completo de pedido e decisão entre perfis com histórico consistente e saldo atualizado.
- [ ] Publicar holerite para A. B não o encontra por busca, detalhe, URL, histórico do navegador ou download na UI. Limpar visualização ao trocar de persona. Explicar limites da simulação local.
- [ ] Nova versão exige nova ciência. Rascunhos e comunicados de equipe alheia ficam ocultos. Testar mês sem arquivo e pessoa sem benefício.
- [ ] Verificar impressão, navegação por teclado, voltar do navegador, reset e ausência de requisições externas. Documentar que produção exigirá autorização por documento no servidor e armazenamento privado.
