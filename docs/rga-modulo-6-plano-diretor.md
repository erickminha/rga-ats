# Plano diretor — Módulo 6 | RGA Gestão Integrada de RH

**Versão:** 1.0 — planejamento registrado em 28/11/2026.  
**Status:** escopo planejado, não homologado; 0/40 etapas com aceite registrado neste plano.  
**Base de planejamento:** homolog, commit `0795e8f`.  
**Documento de execução inicial:** [Módulo 6.1 — especificação](rga-modulo-6-1-execucao.md).  
**Dependência:** [Plano revisado do módulo 5](rga-plano-revisado.md) e [matriz de aceite operacional](rga-aceite-operacional.md).

## 1. Estratégia e escopo

Transformar a RGA em RH digital e consultoria recorrente para pequenas e médias empresas. O recrutamento é a porta de entrada; a utilidade contínua de benefícios, férias, holerites, documentos, comunicação e atendimento sustenta a relação comercial. Desempenho, clima e capacitação ampliam o valor. A fidelização deve decorrer da qualidade do serviço, não de impedir portabilidade ou encerramento contratual.

Dez módulos (6.1 a 6.10), quatro etapas cada, 40 entregas verificáveis. O módulo 5 permanece prioritário até o fechamento e aceite; desenvolvimento paralelo do 6.1 apenas em branch independente, com integração coordenada. Não duplicar serviços de admissão, desempenho, tarefas, comercial ou financeiro do módulo 5. Não construir folha de pagamento, eSocial, emissão fiscal ou cálculo tributário nesta fase: o DP/contador continua responsável; a RGA organiza o fluxo, recebe documentos e exporta informações.

## 2. Arquitetura

- Uma aplicação Next.js/React/TypeScript, Prisma/Neon, Cloud Run/Cloud Build, R2 privado e Resend; IA opcional, sem necessidade para operações administrativas. Não instalar vários HRMS.
- Três ambientes: administração interna RGA, portal da empresa cliente e portal individual do colaborador. Identidade visual e português brasileiro; mobile-first.
- Preservar Organization (tenant do ATS), ClientCompany (empresa cliente), User (identidade), Contact (profissional do ATS) e StoredFile (armazenamento). Acrescentar escopo de empresa e titularidade. Nunca promover usuário de cliente a recrutador ou conceder acesso a todos os registros de Organization.
- Autorizar no servidor cada leitura, mutação, download, exportação, tarefa de background e cache: organização + empresa + vínculo/permissão + titularidade. Proteger dados de RH dos acessos comerciais e de recrutamento. Invalidar acessos após desligamento ou suspensão; manter recrutamento separado.
- RGA e clientes devem definir responsabilidades de tratamento, finalidades, retenção e bases legais aplicáveis. Minimizar dados, restringir dados sensíveis, manter auditoria sem PII em logs, exportar dados mediante autorização. Não enviar documentos funcionais a IA por padrão.
- Referências abertas são inspiração, não autorização irrestrita de cópia. Fixar commits consultados e registrar licenças/atribuições; analisar compatibilidade AGPL/GPL/LGPL e excluir código empresarial proprietário. Não incorporar instrumento DISC não validado para seleção.

## 3. Marcos de produto e receita recorrente

| Marco | Entrega | Condição |
|---|---|---|
| Piloto controlado | 6.1–6.2 | Acesso, cadastro e isolamento validados |
| RH Digital | 6.3–6.6 | Benefícios, férias, documentos e atendimento homologados; contrato/serviço operacional |
| RH Integrado e Estratégico | 6.7–6.9 | Clima, desenvolvimento e indicadores validados |
| Escala comercial | 6.10 | Assinaturas e operação integradas ao 5D |

Planos, valores e limites são configuráveis e dependem de validação comercial. A comercialização inicial pode utilizar contratos já existentes no 5D; automatização completa em 6.10. Receita recorrente não é garantida; medir adoção, tempo de atendimento, custos e renovação.

## 4. Roadmap e checklist de aceite

Marcar uma caixa somente após registrar evidências e aceite do respectivo fluxo. Código escrito ou build aprovado, isoladamente, não constitui aceite operacional.

### 6.1 — Portais e controle de acesso

**Referência:** Horilla HR e arquitetura RGA.  
**Resultado:** Empresa habilitada com portal administrativo e acesso individual seguro.

- [ ] **6.1.1 — Arquitetura e permissões.** Vinculação a ClientCompany, perfis, escopo por organização e empresa, titularidade, módulos habilitados e convites seguros.
  - Aceite: Duas empresas fictícias; nenhum acesso cruzado em páginas, ações, APIs ou arquivos.
- [ ] **6.1.2 — Portal da empresa.** Login, identidade visual, painel com dados reais, gestão de acessos e cadastro funcional mínimo.
  - Aceite: Administrador cadastra colaborador, emite convite e administra seu acesso sem intervenção técnica.
- [ ] **6.1.3 — Portal do colaborador.** Aceite de convite, login, recuperação, perfil pessoal, autosserviço básico e canais do RH.
  - Aceite: Colaborador acessa pelo celular, consulta seus dados e altera apenas campos autorizados.
- [ ] **6.1.4 — Administração central.** Habilitação e suspensão do produto, consultor responsável, indicadores, auditoria e homologação.
  - Aceite: RGA administra empresa e suspende RH sem interromper recrutamento contratado separadamente.


### 6.2 — Gestão de colaboradores

**Referência:** Horilla HR e Frappe HR.  
**Resultado:** Cadastro central do quadro funcional, integrado ao ATS sem duplicidade.

- [ ] **6.2.1 — Cadastro funcional.** Matrícula, dados necessários, admissão, vínculo, jornada, salário quando autorizado e situação funcional.
  - Aceite: CRUD funcional, regras de unicidade e acesso restrito a dados remuneratórios.
- [ ] **6.2.2 — Estrutura organizacional.** Departamentos, cargos, unidades, gestores e organograma.
  - Aceite: Hierarquia válida, sem ciclos, com autorização por escopo.
- [ ] **6.2.3 — Histórico funcional.** Alterações salariais, promoções, transferências, afastamentos e desligamentos.
  - Aceite: Eventos datados e auditados; desligamento revoga acessos pertinentes sem apagar histórico obrigatório.
- [ ] **6.2.4 — Integração com ATS.** Conversão autorizada de contratado, importação em lote com prévia e prevenção de duplicidade.
  - Aceite: Importação idempotente; copiar somente dados necessários, sem expor histórico seletivo.


### 6.3 — Gestão de benefícios

**Referência:** Frappe HR.  
**Resultado:** Rotina mensal de controle de benefícios, integrada ao DP.

- [ ] **6.3.1 — Catálogo de benefícios.** VA, VR, VT, saúde, odontológico, educação e benefícios personalizados.
  - Aceite: Cadastro editável por empresa com regras de vigência.
- [ ] **6.3.2 — Vinculação individual.** Valores, elegibilidade, dependentes estritamente necessários, descontos e vigência.
  - Aceite: Vínculos e alterações preservam histórico; colaborador acessa somente os próprios benefícios.
- [ ] **6.3.3 — Controle mensal.** Inclusões, exclusões, alterações, fechamento por competência e exportação para DP.
  - Aceite: Fechamento idempotente, reabertura auditada e totais reconciliáveis.
- [ ] **6.3.4 — Portal e indicadores.** Consulta individual, custos por pessoa, departamento e empresa.
  - Aceite: Totais correspondem à competência e permissões; exportação autorizada.


### 6.4 — Férias e afastamentos

**Referência:** Horilla HR e Frappe HR.  
**Resultado:** Planejamento anual, solicitação, aprovação e acompanhamento.

- [ ] **6.4.1 — Controle de períodos.** Períodos aquisitivos e concessivos, saldos e regras brasileiras confirmadas pelo DP.
  - Aceite: Saldos e datas verificáveis; ajustes auditados, sem assumir cálculo legal não validado.
- [ ] **6.4.2 — Planejamento anual.** Calendário coletivo, cobertura das equipes e conflitos.
  - Aceite: Calendário funcional com escopo de gestor e alerta de sobreposição.
- [ ] **6.4.3 — Solicitação e aprovação.** Solicitação pelo colaborador, aprovação do gestor e conferência RH/DP.
  - Aceite: Fluxo com estados, justificativas, autorização e prevenção de duplicidade.
- [ ] **6.4.4 — Acompanhamento.** Alertas, histórico, afastamentos e exportação ao contador.
  - Aceite: Prazos e eventos rastreáveis; informações de saúde restritas.


### 6.5 — Holerites e gestão documental

**Referência:** Horilla HR e Frappe HR.  
**Resultado:** Publicação mensal e consulta individual segura, sem calcular folha.

- [ ] **6.5.1 — Arquitetura documental.** R2 privado, categorias, permissões individuais, retenção, verificação de arquivos e trilha de acesso.
  - Aceite: Negar acesso cruzado mesmo por ID ou URL; sem bucket público.
- [ ] **6.5.2 — Holerites.** Importação individual e em lote, associação por matrícula/identidade, competência e prévia.
  - Aceite: Nenhum documento entregue à pessoa errada; ambiguidades bloqueiam publicação.
- [ ] **6.5.3 — Documentos funcionais.** Contratos, termos, recibos, informes de rendimentos e declarações.
  - Aceite: Versionamento e classificação por titularidade e finalidade; download autenticado.
- [ ] **6.5.4 — Autosserviço documental.** Consulta, download, notificações, ciência de recebimento e auditoria.
  - Aceite: Colaborador consulta seu histórico; ciência não é assinatura certificada.


### 6.6 — Cultura, comunicação e atendimento de RH

**Referência:** Horilla HR; GLPI como referência a investigar.  
**Resultado:** Canal cotidiano de relacionamento entre RGA, empresa e colaboradores.

- [ ] **6.6.1 — Identidade organizacional.** Missão, visão, valores, história, organograma e identidade visual.
  - Aceite: Empresa publica conteúdo próprio; colaborador visualiza apenas o escopo autorizado.
- [ ] **6.6.2 — Biblioteca corporativa.** Manual, políticas, código de ética, versões e confirmação de leitura.
  - Aceite: Versões e ciência rastreáveis, sem sobrescrever histórico.
- [ ] **6.6.3 — Comunicação interna.** Comunicados segmentados, avisos, campanhas e calendário corporativo.
  - Aceite: Publicação e segmentação funcional, sem envio duplicado nem acesso cruzado.
- [ ] **6.6.4 — Central de atendimento.** Chamados de RH, categorias, prioridades, responsáveis, prazos e histórico.
  - Aceite: Chamado aberto, atribuído, respondido e encerrado; acesso restrito por finalidade.


### 6.7 — Clima organizacional e engajamento

**Referência:** Formbricks — somente núcleo aberto.  
**Resultado:** Diagnóstico periódico e acompanhamento das melhorias.

- [ ] **6.7.1 — Motor de pesquisas.** Questionários configuráveis, escalas, perguntas abertas e modelos.
  - Aceite: Instrumentos versionados, perguntas e validação efetivamente funcionais.
- [ ] **6.7.2 — Aplicação.** Campanhas, links, prazos, lembretes, pesquisas identificadas ou anônimas.
  - Aceite: Modo anônimo não vincula respostas a pessoas; controlar duplicidade sem reidentificar.
- [ ] **6.7.3 — Relatórios.** Satisfação, eNPS, distribuição, comparativos e proteção de grupos pequenos.
  - Aceite: Suprimir recortes que permitam reidentificação, inclusive por combinação de filtros.
- [ ] **6.7.4 — Planos de ação.** Melhorias, responsáveis, prazos e acompanhamento de novas pesquisas.
  - Aceite: Ação vinculada ao diagnóstico agregado e monitorada até conclusão.


### 6.8 — Desempenho e desenvolvimento profissional

**Referência:** HRPulsar e Frappe HR.  
**Resultado:** Desenvolvimento ao longo do vínculo, reaproveitando o módulo 5.

- [ ] **6.8.1 — Competências e metas.** Biblioteca, critérios por cargo, metas, indicadores e escalas.
  - Aceite: Modelos versionados e critérios objetivos, sem inferência automática de capacidade.
- [ ] **6.8.2 — Avaliações periódicas.** Autoavaliação, gestor, 90°, 180° e 360° configuráveis.
  - Aceite: Ciclo completo com papéis, prazos, revisão e confidencialidade.
- [ ] **6.8.3 — Perfil comportamental.** Reaproveitamento autorizado do DISC e aplicações aprovadas para desenvolvimento.
  - Aceite: Preservar versão e finalidade; não liberar instrumento experimental para decisões profissionais.
- [ ] **6.8.4 — PDI e feedback.** Planos individuais, metas, reuniões, evidências e acompanhamento.
  - Aceite: PDI com responsáveis, progresso, revisão e histórico.


### 6.9 — Treinamento e People Analytics

**Referência:** Frappe Learning e relatórios próprios.  
**Resultado:** Planejamento de capacitação e indicadores gerenciais.

- [ ] **6.9.1 — Levantamento de necessidades.** Diagnóstico com competências, avaliações e demandas.
  - Aceite: Necessidades priorizadas, vinculadas a objetivos de desenvolvimento.
- [ ] **6.9.2 — Gestão de treinamentos.** Catálogo, turmas, inscrições, presença, custos, carga horária e certificados.
  - Aceite: Ciclo de turma e certificado verificável, sem exigir LMS completo.
- [ ] **6.9.3 — Avaliação de capacitação.** Reação, aprendizagem, aplicação e histórico individual.
  - Aceite: Avaliações vinculadas à ação, com acompanhamento e resultados reais.
- [ ] **6.9.4 — People Analytics.** Quadro funcional, turnover, custos de benefícios, férias, desempenho e agregados.
  - Aceite: Métricas definidas, reconciliáveis e autorizadas; proteção de pequenos grupos.


### 6.10 — Assinaturas e operação recorrente

**Referência:** Comercial e financeiro próprios da RGA (módulo 5D).  
**Resultado:** Produto recorrente com administração comercial sustentável.

- [ ] **6.10.1 — Catálogo comercial.** Planos de RH, módulos, limites de colaboradores e serviços contratados.
  - Aceite: Parâmetros editáveis, sem preços fixos no código; permissões por plano.
- [ ] **6.10.2 — Assinaturas.** Contratos recorrentes, vigência, renovação, adicionais e financeiro do módulo 5.
  - Aceite: Termos aceitos preservados; recebíveis idempotentes, sem duplicar contratos.
- [ ] **6.10.3 — Operação da consultoria.** Carteira por consultor, horas contratadas, SLA, pendências e relatório mensal.
  - Aceite: Serviços prestados rastreáveis e relatório de utilização real.
- [ ] **6.10.4 — Ciclo de vida do cliente.** Onboarding, expansão, exportação, encerramento e homologação integral.
  - Aceite: Exportação segura e encerramento com retenção e revogação; jornada completa aprovada.

## 5. Referências de código aberto

| Projeto | Licença identificada / ressalva | Uso |
|---|---|---|
| [Horilla HR](https://github.com/horilla/horilla-hr) | LGPL-2.1; conferir arquivos reutilizados | 6.1, 6.2, 6.4, 6.5, 6.6 |
| [Frappe HR](https://github.com/frappe/hrms) | GPL-3.0; conferir compatibilidade | 6.2, 6.3, 6.4, 6.5, 6.8 |
| [GLPI](https://github.com/glpi-project/glpi) | Referência proposta; auditoria técnica e de licença pendente | 6.6 |
| [Formbricks](https://github.com/formbricks/formbricks) | Núcleo AGPL-3.0; excluir Enterprise e verificar restrições/atribuições | 6.7 |
| [HRPulsar](https://github.com/HRPulsar/hrpulsar) | Community AGPL-3.0; excluir Enterprise | 6.8 |
| [Frappe Learning](https://github.com/frappe/lms) | AGPL-3.0; conferir arquivos reutilizados | 6.9 |
| RGA ATS | Código existente AGPL-3.0 | Todos, sobretudo 6.10 |

Usar regras de negócio e arquitetura como referência; portar para a stack atual somente quando apropriado. Nenhuma execução ou benchmark desses projetos foi comprovada nesta definição.

## 6. Governança de entrega

- Branch e PR por módulo ou etapa, commits identificáveis; atualizar homolog antes de iniciar e coordenar schema, auth, navegação e serviços compartilhados com os agentes do módulo 5. Não sobrescrever trabalhos paralelos.
- Migrações aditivas, revisão de integridade, backup pré-migração e ensaio de restauração; não testar com banco Neon real. PostgreSQL descartável e dados fictícios; nenhum envio real, alteração de IAM/DNS/segredos ou deploy em produção sem autorização.
- Executar `npm ci`, `npx prisma validate`, `npm run typecheck`, `npm test` e `npm run build`; testes de integração, navegador desktop/mobile, perfis e isolamento negativo. Testar concorrência, idempotência e erros nos fluxos relevantes.
- Sem botões mortos, indicadores inventados ou telas sem ações iniciais. Recursos futuros não aparecem como ações disponíveis. Configuração externa ausente deve ter estado explícito.
- Estado por etapa: planejada → parcial → implementada sem validação → validada em homologação → aceita pela RGA. Registrar PR/commit, revisão Cloud Run, perfil, cenário, resultado, evidências, migrações, riscos e bloqueios. Não usar porcentagem de código como conclusão.
- Atualizar este checklist e a matriz de aceite conforme evidências. Alterações de escopo devem ser registradas em PR, preservando histórico. Gate final: jornada ATS → contratação → colaborador → benefícios/férias/documentos → atendimento → desenvolvimento → assinatura/financeiro → encerramento e exportação, com autorização e isolamento comprovados.

## 7. Próxima ação

Executar [6.1 — Portais e controle de acesso](rga-modulo-6-1-execucao.md). Não antecipar os outros nove módulos. Primeira meta comercial: concluir e homologar até 6.6, sem esperar todas as 40 etapas.

## 8. Prompts oficiais de execução

### Prompt 6.1 — Portais e controle de acesso

Prompt completo registrado para reutilização pelos agentes. A [especificação complementar](rga-modulo-6-1-execucao.md) mantém os requisitos adicionais de segurança e aceite. Preservar o histórico deste plano.

```text
# MISSÃO CODEX — Módulo 6.1 | Fundação da Gestão Integrada de RH RGA

## 1. Identificação

Repositório: https://github.com/erickminha/rga-ats

Branch base: homolog

Branch de desenvolvimento: feat/rga-6-1-portais-rh

Produto: RGA Gestão Integrada de RH

## 2. Objetivo estratégico

Evoluir o RGA ATS para uma plataforma integrada de gestão de recursos humanos destinada às empresas clientes da RGA Consultoria de RH.

O recrutamento e seleção continuarão funcionando normalmente. O novo produto permitirá que a RGA ofereça serviços recorrentes de gestão de colaboradores, benefícios, férias, holerites, documentos, cultura organizacional, clima, desempenho e capacitação.

Nesta missão, desenvolver exclusivamente a fundação dos portais, acessos e permissões, correspondente ao módulo 6.1.

Não implementar os módulos posteriores antecipadamente.

## 3. Referências obrigatórias

Analisar os seguintes projetos abertos:

https://github.com/horilla/horilla-hr

https://github.com/frappe/hrms

Priorizar as implementações de:

- Gestão multiempresa;
- Portal administrativo;
- Portal do colaborador;
- Controle de permissões;
- Convites e acessos;
- Estrutura organizacional;
- Isolamento dos dados.

Registrar versões ou commits consultados, arquivos estudados, decisões arquiteturais e licenças.

Não instalar esses sistemas integralmente.

Reimplementar ou adaptar somente o necessário dentro da arquitetura existente da RGA, respeitando as licenças aplicáveis.

## 4. Arquitetura obrigatória

Preservar:

- Next.js;
- React;
- TypeScript;
- Prisma;
- Neon PostgreSQL;
- Google Cloud Run;
- Cloud Build;
- Cloudflare R2;
- Resend;
- Sistema de autenticação existente.

Auditar especialmente:

- prisma/schema.prisma;
- src/lib/session.ts;
- src/lib/auth.ts;
- Serviços de usuários e permissões;
- Serviços de empresas clientes;
- Portais existentes;
- Recuperação de senha;
- Compartilhamento com clientes;
- Navegação;
- Armazenamento de arquivos;
- Auditoria de eventos.

O modelo atual possui Organization, ClientCompany, User, Contact e StoredFile.

Organization representa o ambiente organizacional.

ClientCompany representa as empresas clientes vinculadas à consultoria.

User representa os usuários do sistema.

Contact representa os profissionais cadastrados no ATS.

Essas entidades não devem ser confundidas.

Criar uma camada de acesso específica às empresas clientes, sem transformar automaticamente cada empresa em uma nova Organization e sem duplicar cadastros.

## 5. Etapa 6.1.1 — Arquitetura e segurança

### Objetivo

Estabelecer o isolamento entre empresas clientes e colaboradores.

Implementar modelos equivalentes a:

- HrCompanySettings: configurações do produto RH por empresa cliente;
- HrMembership: vínculo entre usuário, empresa e perfil de acesso;
- HrEmployee: cadastro mínimo de identidade funcional, extensível pelo módulo 6.2;
- HrInvitation: convite de acesso com expiração, revogação e uso único.

Os nomes poderão ser ajustados conforme os padrões existentes.

Não criar tabelas redundantes caso existam estruturas equivalentes nos trabalhos recentes do módulo 5.

### Perfis de acesso

Prever:

1. Administrador RGA;
2. Consultor de RH RGA;
3. Administrador da empresa cliente;
4. Gestor da empresa;
5. Colaborador;
6. Contabilidade ou departamento pessoal, com escopo restrito.

Utilizar o menor privilégio necessário.

O usuário da empresa cliente não poderá acessar o ATS interno da RGA, salvo funcionalidades especificamente autorizadas em seu portal.

Toda consulta e mutação de dados do novo produto deverá considerar simultaneamente:

- Organização;
- Empresa cliente;
- Vínculo ativo;
- Permissão efetiva;
- Titularidade do recurso, quando aplicável.

Não confiar em empresa, papel ou identificador recebido do navegador sem conferência no servidor.

As permissões comerciais, administrativas e de recrutamento não poderão conceder automaticamente acesso a dados pessoais ou financeiros dos colaboradores.

Criar funções centralizadas de autorização, testes de isolamento e auditoria.

Preparar configurações de módulos habilitados por empresa, que serão posteriormente integradas às assinaturas do módulo 6.10.

### Critério de aceite

Criar duas empresas fictícias e comprovar que usuários de uma empresa não conseguem acessar dados da outra, inclusive por chamadas diretas às APIs e manipulação de identificadores.

## 6. Etapa 6.1.2 — Portal da empresa cliente

### Objetivo

Disponibilizar um ambiente administrativo funcional para cada empresa atendida.

Criar uma navegação separada do ATS interno, mas mantendo a mesma identidade tecnológica.

Implementar:

- Login;
- Identificação da empresa ativa;
- Logotipo e identidade visual;
- Painel inicial;
- Dados cadastrais da empresa;
- Gestão dos usuários autorizados;
- Cadastro funcional mínimo dos colaboradores;
- Convites de acesso;
- Ativação e desativação de usuários;
- Histórico de acessos e operações pertinentes;
- Configurações do portal.

O administrador da empresa deverá conseguir cadastrar um colaborador e enviar ou gerar seu convite de acesso.

O gestor deverá acessar somente os colaboradores sob sua responsabilidade, respeitando as permissões efetivas.

O painel deverá apresentar exclusivamente informações reais do banco.

Não apresentar indicadores fictícios, páginas vazias sem ações ou botões de módulos não implementados.

### Critério de aceite

Um administrador de empresa fictícia deverá conseguir acessar o portal, cadastrar um colaborador, emitir um convite e administrar seu acesso sem intervenção técnica.

## 7. Etapa 6.1.3 — Portal do colaborador

### Objetivo

Disponibilizar um ambiente individual responsivo, prioritariamente adequado ao uso pelo celular.

Implementar:

- Aceitação de convite;
- Definição segura de credenciais;
- Login;
- Recuperação de senha;
- Perfil individual;
- Identificação da empresa;
- Dados funcionais básicos;
- Atualização dos dados de contato permitidos;
- Exibição dos canais de contato do RH;
- Configurações pessoais;
- Encerramento de sessão.

Preparar arquitetura para receber futuramente:

- Holerites;
- Benefícios;
- Férias;
- Documentos;
- Avaliações;
- Treinamentos;
- Comunicados;
- Atendimento de RH.

Esses módulos futuros não devem aparecer como botões inoperantes.

Mostrar somente funcionalidades efetivamente disponíveis ou uma informação clara de que o recurso ainda não está habilitado.

### Segurança

O colaborador não poderá consultar informações de outros empregados.

Não utilizar links públicos permanentes.

Convites deverão possuir tokens criptograficamente seguros, armazenados de forma protegida, validade definida, revogação e utilização única.

Desativar um acesso deverá impedir novas sessões e invalidar acessos existentes conforme o mecanismo adotado.

### Critério de aceite

Um colaborador fictício deverá aceitar o convite pelo celular, criar seu acesso, visualizar seus dados e atualizar somente os campos autorizados.

## 8. Etapa 6.1.4 — Administração central RGA

### Objetivo

Permitir que a consultoria administre todas as empresas contratantes do produto de gestão integrada.

Criar uma seção na plataforma interna denominada Gestão de RH.

Implementar:

- Lista de empresas habilitadas;
- Ativação do produto de RH;
- Suspensão de acesso;
- Identificação do consultor responsável;
- Quantidade de colaboradores ativos;
- Convites pendentes;
- Usuários ativos;
- Configuração dos módulos disponíveis;
- Histórico de alterações;
- Auditoria de segurança;
- Indicadores reais de utilização.

Reutilizar o cadastro atual de empresas.

Uma empresa que já utiliza recrutamento deverá poder contratar o produto de gestão de RH sem recadastro.

A suspensão do produto de RH não deverá interromper os serviços de recrutamento contratados separadamente.

Não implementar cobrança recorrente nesta etapa. Preparar pontos de integração com o módulo comercial existente e futuro módulo 6.10.

### Critério de aceite

A RGA deverá conseguir habilitar o produto de RH para uma empresa, atribuir um consultor, acompanhar a ativação dos usuários e suspender o acesso de forma segura.

## 9. Integração com o módulo 5

Há outros agentes trabalhando no fechamento do módulo 5.

Antes de alterar arquivos compartilhados, verificar os PRs e branches existentes.

Evitar conflitos em:

- Schema Prisma;
- Autenticação;
- Permissões;
- Navegação;
- Serviços de empresas;
- Central de tarefas;
- Serviços comerciais;
- Rotas de arquivos.

Preferir serviços e componentes próprios do novo produto, com pontos de integração explícitos.

Não alterar fluxos DISC, pareceres, sincronização de talentos, recrutamento e financeiro sem necessidade comprovada.

Não promover para homolog uma versão que descarte entregas paralelas.

## 10. LGPD e segurança documental

A plataforma passará a armazenar informações funcionais e potencialmente sensíveis.

Implementar desde a fundação:

- Segregação entre empresas;
- Controle de acesso por finalidade;
- Minimização de dados;
- Auditoria sem exposição de informações pessoais;
- Revogação de acesso;
- Regras de retenção;
- Exportação e encerramento de vínculo;
- Proteção de arquivos privados.

Auditar especialmente as rotas existentes de download de StoredFile.

Não permitir que uma autorização genérica por Organization conceda acesso a documentos de outra empresa ou colaborador.

Não enviar dados pessoais ou documentos funcionais aos provedores de IA por padrão.

Registrar a necessidade de definir responsabilidades de tratamento de dados entre a RGA e cada empresa cliente.

## 11. Identidade visual

Preservar a identidade visual e os componentes existentes da RGA.

O portal do colaborador deverá ser simples, moderno, intuitivo e mobile-first.

Utilizar português brasileiro em toda a experiência.

Não introduzir bibliotecas visuais pesadas sem justificativa.

## 12. Testes obrigatórios

Executar em PostgreSQL descartável e com dados fictícios:

- Cadastro de duas empresas;
- Habilitação do produto;
- Convite para administrador de empresa;
- Cadastro de colaborador;
- Convite para colaborador;
- Aceitação do convite;
- Login;
- Recuperação de senha;
- Alteração autorizada de perfil;
- Tentativa de acesso a outra empresa;
- Tentativa de acesso a outro colaborador;
- Tentativa de acesso ao ATS interno;
- Revogação de convite;
- Expiração de convite;
- Reutilização indevida de convite;
- Desativação de acesso;
- Suspensão da empresa no produto RH;
- Preservação do recrutamento existente.

Testar desktop e celular.

Executar:

npm ci

npx prisma validate

npm run typecheck

npm test

npm run build

Não utilizar candidatos, colaboradores ou empresas reais nos testes.

## 13. Documentação obrigatória

Criar (ou preservar e atualizar, se já existente):

docs/rga-modulo-6-plano-diretor.md

Registrar os dez módulos:

6.1 — Portais e controle de acesso;

6.2 — Gestão de colaboradores;

6.3 — Gestão de benefícios;

6.4 — Férias e afastamentos;

6.5 — Holerites e documentos;

6.6 — Cultura, comunicação e atendimento;

6.7 — Clima organizacional;

6.8 — Desempenho e desenvolvimento;

6.9 — Treinamento e People Analytics;

6.10 — Assinaturas e operação recorrente.

Criar também:

docs/rga-modulo-6-1-arquitetura.md

docs/rga-modulo-6-1-aceite.md

Documentar modelos, permissões, fluxos, migrações, referências de código aberto, evidências, resultados de testes e pendências.

## 14. Estratégia de entrega

Dividir o desenvolvimento em quatro etapas, com commits identificáveis:

6.1.1 — Arquitetura e segurança;

6.1.2 — Portal da empresa;

6.1.3 — Portal do colaborador;

6.1.4 — Administração central e aceite.

Entregar PR direcionado a homolog após integração e testes consolidados.

Não executar deploy em produção.

Não alterar credenciais, IAM, DNS ou infraestrutura sem autorização.

Não enviar mensagens reais durante testes.

Não declarar o módulo concluído se existirem operações inoperantes.

## 15. Resultado esperado

Ao concluir esta missão, a RGA deverá possuir uma fundação funcional de gestão integrada de RH, com três ambientes:

1. Administração central RGA;
2. Portal da empresa cliente;
3. Portal individual do colaborador.

A mesma plataforma deverá continuar oferecendo os serviços existentes de recrutamento e seleção.

O produto estará preparado para receber os nove módulos seguintes sem necessidade de reconstrução da autenticação ou da arquitetura.

Inicie pela etapa 6.1.1 e avance sequencialmente pelas quatro etapas, preservando todas as entregas existentes.
```
