# Épico 1/4 — Portal da empresa, painel e recrutamento

## Prompt para o Codex
Implemente este épico no repositório erickminha/rga-ats. O objetivo é a RGA demonstrar o produto em uma reunião e validar a adesão antes de habilitar clientes. Entregue páginas navegáveis e interações reais sobre dados fictícios, não só um plano ou telas estáticas.

### Contrato comum aos quatro épicos
- Parta de homolog atualizada em branch própria. Leia instruções do repositório, procure o plano diretor 6.1–6.10 e implementações existentes. Registre no PR o que foi reaproveitado e conflitos. Preserve o ATS, portal de candidatos, permissões e fluxos atuais. Não renumere o plano.
- Prévia exclusivamente interna em /demo-rh, atrás de RGA_RH_DEMO_ENABLED=true no servidor (desligada por padrão) e autorização administrativa RGA já existente. Negar por padrão, inclusive URL direta e requisições RSC. Se não existir papel seguro, restringir a ambiente local de desenvolvimento autenticado e documentar. Nunca criar atalho de login. Perfis da demonstração são simulações, sem alterar a sessão real.
- Use somente fixtures sintéticas tipadas e estado em memória por sessão de demonstração, com reset. Nenhum dado real, nova consulta ao Neon além da autenticação existente, gravação, migração, envio, upload externo, IA, cron, polling ou integração paga. Sem mudanças em Cloud Run, Scheduler, CI ou deploy. Não usar credenciais de produção. Não disponibilizar acesso externo.
- Siga os componentes e padrões visuais do RGA, textos em pt-BR, datas brasileiras e valores em reais. Priorize celular para colaborador e desktop para RH. Teclado, foco visível, erros de formulário, estados vazios e feedback. Não deixar botões sem ação. Evitar pré-carregar listas pesadas. Não alterar prefetch global do ATS.
- Testar regras e fluxos com Vitest e ferramentas existentes, incluir casos negativos de escopo, executar verificações do projeto e build local com configuração segura. Registrar comandos, resultados e bloqueios reais. Verificar 360px e 1440px, anexar capturas sintéticas e roteiro reproduzível. Um PR por épico para homolog, com resumo, arquivos, testes, critérios marcados e instruções de reversão. Sem merge nem deploy automático.

### Comece aqui
Ordem 01 → 02 → 03 → 04. Use feat/rh-demo-01. Se os prompts ainda não estiverem em homolog, leia-os na branch docs/rga-rh-demo-4-epicos-20261218. Entregue a base funcional e o primeiro roteiro comercial, sem implementar os outros módulos antecipadamente.

### Jornada e páginas
1. Crie entrada administrativa “Demonstrar portal RH”, selo permanente “Demonstração • dados fictícios”, seletor de duas empresas, visão RH/colaborador e persona. Explique que a recarga descarta alterações. Reset com confirmação. Ao trocar de empresa, limpar detalhes, filtros e persona incompatíveis. Preservar as alterações de cada empresa separadamente.
2. Em /demo-rh/empresa, mostrar resumo de vagas, admissões previstas, férias, pendências, agenda e atalhos. Cada indicador deriva das listas e abre o recorte correspondente ou um detalhe local. Em /demo-rh/colaborador, criar início mínimo com identificação fictícia e comunicados. Só mostrar links implementados.
3. Em /demo-rh/empresa/vagas, criar busca, filtros, ficha por vaga, etapas, prazo, responsável da RGA e finalistas sintéticos. Excluir anotações internas e currículo real. Simular pedido de vaga com cargo, quantidade, prazo e requisitos. Registrar aprovação de finalista ou devolutiva justificada para a consultoria, histórico e confirmação. Bloquear duplicidade. Não gerar admissão automática.
4. Criar layout App Router sem herdar consultas operacionais. Centralizar fixtures tipadas, relógio de referência testável, seletores por empresa e pessoa, estado, menu extensível e contratos para equipes, benefícios, solicitações, documentos, pesquisas e avaliações. Documentar em docs/rh-demo/README.md para os próximos PRs. Dados fictícios no navegador não constituem isolamento para produção.

### Aceite
- [ ] Flag desligada ou usuário não autorizado não recebe a prévia, inclusive por URL direta.
- [ ] Solicitar vaga em A, filtrar, registrar devolutiva e conferir totais. B permanece intacta. Reset restaura a origem.
- [ ] Visão pessoal não permite operações de RH. ID fora do escopo retorna indisponível.
- [ ] Comparar navegação e rede do ATS com flag desligada. Sem carga adicional de negócio. Registrar no PR como abrir a demo e reproduzir a jornada.
