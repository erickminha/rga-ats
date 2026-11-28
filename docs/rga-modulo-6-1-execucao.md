# Especificação de execução — 6.1 | Fundação dos portais de RH

Status: planejado. Parte do [plano diretor](rga-modulo-6-plano-diretor.md). Branch sugerida: feat/rga-6-1-portais-rh. Base homolog atualizada no início. Não iniciar módulos posteriores nem interferir nas entregas paralelas do módulo 5.

## Missão

Desenvolver exclusivamente a fundação funcional de administração RGA, portal da empresa e portal do colaborador. Preservar ATS, recrutamento, compartilhamento, financeiro e infraestrutura atuais. Estudar Horilla e Frappe HR (fixar commits, arquivos, licenças e decisões), sem instalar sistemas separados.

Auditar schema, `src/lib/session.ts`, `src/lib/auth.ts`, usuários, permissões, empresas, portais, recuperação de senha, links compartilhados, navegação, arquivos e eventos. Verificar PRs concorrentes antes de editar. A autorização atual por Organization não é suficiente para dados de empresas clientes.

## 6.1.1 — Arquitetura e segurança

Modelos propostos (adaptar se houver equivalentes): HrCompanySettings (ativação e módulos), HrMembership (usuário/empresa/papel), HrEmployee (identidade funcional mínima), HrInvitation (token protegido, expiração, revogação, uso único). Relacionamentos com integridade entre organização, empresa e titular. Não transformar automaticamente ClientCompany em Organization; não usar Contact como cadastro funcional. Nenhum novo acesso genérico de recrutamento para clientes. Perfis: administrador RGA, consultor RGA atribuído, administrador de empresa, gestor com escopo explícito, colaborador, DP/contabilidade restrito. Negar por padrão; nenhuma escalada via formulário, API ou identificador. Revalidar vínculo ativo e permissões em cada operação, cache e download. Identidade e sessão existentes podem ser reaproveitadas somente se o isolamento for comprovado. Suspensão RH separada do ATS. Configurar habilitação de módulos para o 6.10. Auditar permissões e mudanças.

Aceite: duas empresas fictícias e segunda organização; tentativas cruzadas por URL, ID, ação, API, cache, lista, exportação e arquivo são negadas; usuário externo não acessa ATS interno.

## 6.1.2 — Portal da empresa

Navegação e layout separados, login, empresa ativa, logo/identidade visual, dados cadastrais, painel com contagens reais, gestão de usuários, colaborador mínimo, convites, ativação/desativação, auditoria e configurações autorizadas. Administrador cadastra e convida colaborador; gestor somente escopo atribuído. DP não recebe acesso a avaliações ou outros dados sem permissão. Não criar botões mortos ou métricas fictícias.

Aceite: administrador de empresa fictícia gerencia colaboradores e convites pelo navegador sem comandos técnicos; nenhuma empresa externa pode se atribuir a si mesma nem alterar seus privilégios indevidamente.

## 6.1.3 — Portal do colaborador

Aceitar convite individual, credenciais, login, recuperação de senha, perfil, empresa e dados funcionais básicos, atualização de contato permitida, canais RH, preferências e logout. Mobile-first. Tokens criptograficamente seguros, hash no banco, expiração, revogação, uso único atômico; não revelar dados em URL, logs ou erros. Desativação impede novos acessos e invalida sessões pertinentes. Não mostrar como disponíveis holerites, benefícios, férias, documentos, avaliações, treinamento, comunicados ou atendimento ainda não implementados.

Aceite: colaborador fictício aceita convite no celular, consulta apenas o próprio perfil, altera somente campos autorizados; convites expirados, revogados ou consumidos falham. Recuperação de senha não expõe existência de conta.

## 6.1.4 — Administração RGA e aceite

Seção Gestão de RH: empresas habilitadas, ativação/suspensão, consultor responsável, colaboradores ativos, usuários, convites pendentes, módulos disponíveis, histórico, auditoria e indicadores reais. Reutilizar cadastro ClientCompany, não cobrar automaticamente ainda. Suspender produto RH sem afetar serviços de recrutamento separados.

Aceite: RGA habilita empresa fictícia, atribui consultor, acompanha convites e suspende acesso; revogação efetiva e ATS preservado.

## Segurança, validação e entrega

Minimização e finalidade, responsabilidades LGPD entre RGA e cliente, retenção/exportação/encerramento, auditoria sem PII em logs. R2 privado; verificar autorização de StoredFile e impedir que o escopo Organization sozinho permita download de documentos funcionais. Nenhuma IA sobre documentos funcionais por padrão. Não testar com dados reais ou enviar mensagens reais. Sem alteração de segredos, DNS, IAM ou produção.

Testes: duas empresas e duas organizações, habilitação, convite administrador/colaborador, login, recuperação, perfil, tentativa cruzada de dados e ATS, revogação/expiração/reuso/concorrência de convites, desativação e suspensão, conservação de recrutamento. PostgreSQL descartável. Executar npm ci, npx prisma validate, npm run typecheck, npm test, npm run build. Desktop e celular. Evidências sem dados reais.

Quatro commits/etapas identificáveis, PR para homolog somente após integração coordenada e testes. Entregar docs/rga-modulo-6-1-arquitetura.md e docs/rga-modulo-6-1-aceite.md com decisões, modelos, permissões, fluxos, migrações, licenças, testes e bloqueios. Atualizar o plano diretor e a matriz de aceite conforme evidências. Não declarar etapa concluída por compilação ou por existência de interface.
