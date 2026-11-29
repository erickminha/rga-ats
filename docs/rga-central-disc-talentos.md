# Central DISC por profissional

## Registros externos do PR #40

A rota /disc abre a busca de profissionais com autorização vigente, inclusive sem participações. O fluxo anterior permanece em /disc?modo=vagas.
Registros externos: instrumento, evidência da autorização específica, link HTTPS opcional do fornecedor, solicitação, confirmação manual de envio, cancelamento, resultado conferido e validade. WhatsApp e e-mail abrem canais manuais; não são prova de entrega. O ATS não gera links de fornecedores nem aplica a chave provisória em candidatos reais. PDF interno autenticado. Reaproveitamento explícito em participação ativa da mesma pessoa apenas com validade comprovada, sem sobrescrever DISC existente. A cópia na seleção utiliza o campo DISC existente para a composição manual do parecer e tem autorização específica da seleção. Anonimização e retirada de consentimento do banco removem registros independentes; cópias autorizadas para a seleção seguem a retenção do processo.
Migração aditiva; nenhuma criação de vaga ou candidato fictício e nenhum envio real. Testes focados incluídos; executar npm ci, prisma validate, typecheck, suíte com banco descartável, build e validar navegador autenticado antes do aceite. A integração automática com fornecedores fica pendente.

## Diretriz de evolução
Consultar [ADR de evolução metodológica do DISC](rga-disc-evolucao-metodologica.md) antes de alterar o motor ou liberar avaliações nativas. Esta diretriz não aprova o instrumento experimental nem substitui a chave oficial.

## Questionário nativo por profissional

A Central DISC oferece convites individuais, prazo, renovação, revogação, salvamento parcial, revisão e PDF privado. A autorização do banco é verificada durante o preenchimento, a revisão e o acesso ao relatório. A retirada do consentimento remove as avaliações independentes. A referência do instrumento, os vetores e a configuração aprovada estão na [auditoria da chave histórica](rga-disc-chave-historica.md).

## Evidências locais

O PostgreSQL 16 descartável recebeu todas as migrações com o procedimento do projeto. A suíte completa executou 1.111 testes em 106 arquivos após a introdução do convite independente. A reexecução focada posterior verificou 15 testes em dois arquivos, incluindo a comparação entre a chave documentada e as somas do script histórico. Prisma, TypeScript e build passaram na revisão do código.

No Chromium, a equipe gerou um convite pelo banco de talentos em 1440 × 900. A pessoa fictícia abriu o link em 390 × 844, salvou o primeiro valor, recarregou o questionário e terminou os dez grupos. A equipe concluiu a revisão, conferiu D=40, I=30, S=20 e C=10 e abriu o PDF autenticado. A sessão anônima foi redirecionada para entrada sem obter o PDF. O teste de banco confirmou a remoção da avaliação após retirada de consentimento, sem participação artificial.

- [Questionário em celular](evidencias-disc-nativo/questionario-mobile.png)
- [Avaliação revisada em desktop](evidencias-disc-nativo/resultado-desktop.png)

A conferência na revisão publicada e o transporte real por Resend ou WhatsApp aguardam homologação da RGA.
