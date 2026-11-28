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

### Prompt 6.2 — Gestão de colaboradores

Prompt oficial para execução após a fundação 6.1, preservando o módulo 5.

```text
# MISSÃO CODEX — Módulo 6.2 | Gestão de colaboradores RGA

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-2-colaboradores
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md (incluindo o prompt 6.1), docs/rga-modulo-6-1-execucao.md, a arquitetura e o aceite efetivamente entregues pelo 6.1, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md e prisma/schema.prisma.

Pré-requisito: fundação 6.1 com isolamento, convites, perfis e portais funcionais. Se ainda não estiver integrada, coordenar a dependência; não criar uma autenticação paralela, duplicar modelos propostos ou liberar dados reais. O módulo 5 deve permanecer funcional. Conferir PRs e branches em andamento e as interfaces efetivamente entregues, especialmente 5D/5E (contratação, garantia e admissão). Não presumir que uma entrega planejada já exista.

## 2. Objetivo e limites

Construir o cadastro funcional central de cada empresa cliente, sua estrutura organizacional e o histórico de vínculos. Permitir cadastrar, importar, consultar e manter colaboradores pelo portal autorizado e pela RGA, inclusive aproveitar contratações confirmadas no ATS.

Este cadastro será a referência para benefícios (6.3), férias (6.4), holerites (6.5), cultura e atendimento (6.6), clima (6.7), desempenho (6.8), treinamento (6.9) e assinaturas (6.10). Não antecipar esses módulos. Não implementar folha de pagamento, ponto eletrônico, cálculo trabalhista, eSocial ou emissão fiscal. A contabilidade/DP continua responsável pelos dados oficiais.

## 3. Referências de implementação

Analisar:
- https://github.com/horilla/horilla-hr — employee/models.py, serviços, formulários e fluxos de cadastro, hierarquia, admissão e desligamento.
- https://github.com/frappe/hrms — modelos e serviços de ciclo de vida funcional, transferências, promoções e histórico de empregados. Conferir se os modelos mestres de Employee, Department e Designation residem no ERPNext; quando necessário, consultar https://github.com/frappe/erpnext, sem presumir que HRMS os implementa diretamente.

Registrar commits fixados, arquivos realmente lidos, licenças e decisões. Horilla e Frappe são referências de produto e regras de negócio; não instalar seus ambientes Python/Django/Frappe nem importar código sem verificar licença e compatibilidade com AGPL-3.0. Preservar atribuições quando houver reutilização.

Manter Next.js, React, TypeScript, Prisma, Neon, Cloud Run, Cloud Build, R2 privado, Resend e autenticação do 6.1. Reaproveitar os componentes existentes, português brasileiro e mobile-first.

## 4. Modelo de domínio e autorização

Estender HrEmployee (ou equivalente efetivamente implementado no 6.1), sem duplicar User, Contact, ClientCompany, Organization, HrMembership ou cadastro admissional do 5E. HrEmployee representa identidade funcional, não é sinônimo de usuário com login nem de candidato do ATS. Um empregado pode existir sem acesso ao portal; convite não é admissão.

Separar identidade funcional de vínculo empregatício quando necessário para recontratação, múltiplos vínculos legítimos e preservação de histórico. Propor modelos para vínculo, unidade, departamento, cargo, lotação, relação de gestão, histórico de eventos, histórico remuneratório e importação, ajustando nomes ao schema existente. Não reutilizar automaticamente Department do ATS como departamento do cliente. Usar integridade referencial e restrições que impeçam associações entre empresas/organizações; índices por orgId, clientCompanyId, situação e identificadores funcionais. Migrações aditivas, sem apagar ou recadastrar registros existentes.

Autorização no servidor para cada operação: organização, empresa, vínculo/membership ativo, papel, escopo de gestor e titularidade. Consultor RGA somente empresas atribuídas, conforme 6.1. Administrador cliente com escopo próprio; gestor apenas equipe autorizada; DP/contabilidade com atribuições explícitas; colaborador apenas seu próprio registro e campos editáveis. Recrutador ou comercial não ganha acesso funcional/remuneratório automaticamente. Acesso a remuneração é permissão distinta; não retornar valores por padrão em listagem, pesquisa, organograma, API, exportação ou cache. Não usar dados reais em teste.

## 5. Etapa 6.2.1 — Cadastro funcional

### Objetivo

Completar o cadastro mínimo do 6.1 e disponibilizar CRUD funcional em portal da empresa e administração RGA, com visualização individual no portal do colaborador.

Campos essenciais: nome, matrícula interna, identificação da empresa, contato, data efetiva de admissão, tipo de vínculo, jornada de referência, situação funcional, cargo, departamento, unidade e gestor (as relações estruturais são completadas na etapa 6.2.2). CPF, outros documentos e dados adicionais apenas se necessários à finalidade e autorizados; não exigir campos sensíveis sem necessidade. Validar CPF quando utilizado, apresentar mascarado e nunca incluí-lo em logs. Remuneração em acesso restrito, valor monetário exato (Decimal ou centavos), moeda e vigência. Não calcular encargos ou folha. Permitir parametrização de tipos de vínculo e situação sem impor classificação jurídica automática.

Implementar lista paginada, pesquisa, filtros por situação e estrutura disponível, cadastro, edição autorizada, detalhe e histórico inicial. Tratar estados vazios, validações, duplicidade e erros de persistência com mensagens em pt-BR. Matrícula única conforme regra da empresa; CPF/e-mail não são chaves globais de vínculo. Não associar perfis apenas por nome. Não permitir remoção silenciosa de histórico. Convites e alterações de acesso devem usar o serviço do 6.1, sem obrigar todos os colaboradores a criar conta.

Separar campos autodeclarados que o colaborador pode atualizar dos campos funcionais administrados por RH/DP. Não publicar salário ou documentos no organograma.

### Critério de aceite

Criar, consultar e editar registros em duas empresas fictícias; comprovar prevenção de matrícula duplicada no escopo correto, ausência de vazamento remuneratório e rejeição de edição indevida. Colaborador sem conta é administrável; colaborador com conta vê somente os próprios dados permitidos.

## 6. Etapa 6.2.2 — Estrutura organizacional

### Objetivo

Disponibilizar gestão de unidades, departamentos, cargos e relações de liderança por empresa cliente.

Implementar cadastro, edição, hierarquia e inativação de estruturas; cargo e departamento são entidades distintas. Permitir unidade, departamento superior, cargo de referência, gestor e lotação funcional com vigência quando aplicável. Não remover estrutura em uso; orientar transferência/inativação. Validar referências, impedir ciclos (inclusive concorrentes), auto-supervisão, associações cruzadas e gestores inativos. Separar a hierarquia exibida no organograma da autorização efetiva: mudar gestor não pode ampliar acesso sem regra explícita e auditável.

Criar organograma navegável e responsivo, com alternativa acessível em lista/árvore, busca e filtros. Mostrar apenas nome, cargo, unidade e relações autorizadas, sem remuneração ou dados pessoais. Permitir visões de quadro por departamento, cargo, unidade e gestor com contagens reais. Reutilizar a camada de escopo do 6.1 e validar subordinados diretos/indiretos conforme política de acesso definida.

### Critério de aceite

Criar unidade, departamentos e cargos, lotar colaboradores, designar gestores, visualizar organograma e transferir lotação. Rejeitar ciclos e associações a outra empresa. Gestor não consulta equipe alheia nem consegue ampliar seu próprio escopo alterando IDs.

## 7. Etapa 6.2.3 — Histórico funcional

### Objetivo

Manter trilha cronológica de eventos funcionais sem perder informações anteriores.

Implementar eventos de admissão efetiva, promoção, mudança de cargo/lotação/gestor, alteração salarial autorizada, afastamento registrado, retorno, desligamento e recontratação. Eventos com data de vigência, autor, justificativa quando aplicável, antes/depois mínimos e referência ao vínculo. Não registrar informações médicas desnecessárias; controle completo de férias/afastamentos pertence ao 6.4.

Alterações e histórico devem ser atômicos. Definir transições permitidas e rejeitar datas incoerentes; correções por evento retificador auditado, não reescrita silenciosa. Se houver eventos futuros, distinguir agendamento de efetivação e não aplicar antes da vigência; implementar somente o mecanismo necessário e testável. Separar aprovação de candidato, início efetivo e fim de vínculo. Quando houver 5E, reutilizar a admissão e sincronizar por referência estável/idempotente, sem criar duas fontes de verdade. Desligamento deve revogar acessos correspondentes através do 6.1, sem desativar outros vínculos legítimos, afetar ATS ou apagar histórico/documentos sujeitos a retenção. Recontratação preserva identidade, cria novo vínculo/histórico quando necessário e não reativa acesso indevidamente.

Histórico em linha do tempo, com filtros, permissões por evento e remuneração restrita. Notificações e eventos de auditoria não contêm CPF, salário ou informações sensíveis em texto aberto.

### Critério de aceite

Executar admissão, mudança de gestor/lotação, alteração salarial, afastamento/retorno, desligamento e recontratação fictícios. Conferir estado atual, vigências, trilha histórica, revogação imediata do acesso pertinente e preservação dos demais vínculos/ATS. Testar concorrência e tentativa de alteração histórica indevida.

## 8. Etapa 6.2.4 — Integração com ATS e importação

### Objetivo

Cadastrar colaboradores contratados pela RGA sem duplicar cadastros e facilitar implantação do produto para empresas com quadro existente.

### Conversão do ATS

Auditar o fluxo real de Opportunity, Posting, Contact, ClientCompany e registros de contratação/admissão do módulo 5. Disponibilizar ação explícita de converter contratado em colaborador somente após confirmação do início efetivo, identificação inequívoca da empresa e autorização/finalidade documentada. Aprovação ou oferta aceita isoladamente não significa admissão. Se a admissão 5E ainda não estiver pronta, não inventar contratação nem executar conversão real; preparar integração e documentar dependência.

Prévia de dados necessários, empresa, cargo, matrícula a informar, data de início e campos ausentes. Não copiar automaticamente currículo, DISC, parecer, referências, notas privadas, expectativa salarial, consentimentos de recrutamento ou histórico seletivo. Reutilização de avaliação em 6.8 exige finalidade e autorização próprias. O colaborador e o cliente não recebem acesso ao Contact/Opportunity interno. Manter vínculo técnico de origem protegido e idempotente (mesma contratação não cria outro vínculo). Não usar nome isolado para deduplicação; conflitos são resolvidos por responsável autorizado, com evidência. Nenhum cadastro novo sem confirmação.

### Importação em lote

Disponibilizar modelo CSV em português brasileiro e, se houver leitor seguro já disponível, XLSX opcional. Colunas mínimas documentadas, validação de tipos, datas e matrícula, acentos e codificação; tratamento de CPF e salário somente quando necessários e autorizados. Prévia sem alterações, contagem de novos/atualizáveis/duplicados/inválidos/conflitos, erros por linha, seleção explícita de registros e confirmação. Não sobrescrever campos preenchidos ou remuneração silenciosamente; política de atualização e confirmação. Não inferir cargo/gestor/empresa por semelhança de nome; resolver por identificador estável ou revisão manual. Limites de arquivo, linhas e tempo; processamento em lotes transacionais e retomada idempotente se necessário. Auditoria de lote sem dados pessoais em logs. Proteger exportações de injeção de fórmulas CSV e downloads por autorização. Não enviar convites em massa automaticamente; usuário decide e confere destinatários por fluxo 6.1.

### Critério de aceite

Converter uma contratação fictícia vinculada à empresa correta; repetir sem duplicar; negar conversão de aprovado sem admissão, candidato de outra empresa e usuário não autorizado. Importar lote fictício com válidos, repetidos, erros e conflitos; prévia não modifica banco, confirmação importa apenas autorizados, reprocessamento não duplica. Exportar lista no escopo correto e preservar dados existentes.

## 9. Interface e integração

Menu Gestão de RH: Colaboradores e Estrutura organizacional; detalhe com dados funcionais e linha do tempo, remuneração apenas para perfis autorizados. Portal colaborador: Meu perfil funcional com campos próprios autorizados. Administração RGA: filtros por empresa atribuída e indicadores reais. Usar estados de carregamento, vazio, erro e confirmação; não criar botões mortos para benefícios, holerites ou módulos futuros. Não criar menus duplicados do 6.1.

Preparar contratos de serviços e identificadores estáveis de vínculo/empresa para módulos 6.3–6.10; documentar quais campos são fonte de verdade. Não adicionar novas dependências ou infraestrutura sem justificativa. Integrar tarefas e eventos existentes apenas com escopo seguro; não criar segundo motor de tarefas.

## 10. LGPD e segurança

Minimização, finalidade, responsabilidade de tratamento RGA/cliente, base legal aplicável, retenção, exportação e desligamento. Nunca presumir que consentimento para recrutamento autoriza gestão funcional. Não enviar dados funcionais à IA; não usar atributos sensíveis para classificação de pessoas. Aplicar permissões em consultas, mutations, API, arquivos, exportações, cache, jobs e logs. Isolar dados remuneratórios; limitar acesso de suporte e registrar auditoria. R2 privado se houver documentos indispensáveis; módulo documental completo somente em 6.5. Sem informações pessoais em fixtures, screenshots, logs ou GitHub.

## 11. Testes e critérios globais

PostgreSQL descartável com dados fictícios, duas empresas no mesmo tenant e segunda organização. Testar cadastro, edição, matrícula, escopo, remuneração, hierarquia sem ciclos, gestor, eventos e vigências, desligamento/recontratação, conversão ATS, importação/preview/retomada e exportação. Incluir tentativas de IDOR, escalada por perfil, alteração de orgId/clientCompanyId, campos não autorizados, cache cruzado, download/exportação e acesso ao ATS por usuário externo. Testar regressão de recrutamento, portais 6.1, convites e recuperação de senha. Desktop e celular; toda operação importante deve funcionar pela interface. Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Não testar contra Neon real. Migrações aditivas, avaliar backup e restauração antes de qualquer migração de homologação. Sem mensagens reais, credenciais em código, mudança de IAM/DNS/segredos ou deploy em produção.

## 12. Entrega e documentação

Quatro commits/etapas rastreáveis:
6.2.1 Cadastro funcional;
6.2.2 Estrutura organizacional;
6.2.3 Histórico funcional;
6.2.4 Integração ATS e importação.

Criar docs/rga-modulo-6-2-arquitetura.md e docs/rga-modulo-6-2-aceite.md, com referências e licenças, modelos, permissões, fluxos, migrações, evidências, resultados de testes, riscos, dependências e decisões. Documentar integração com 6.1 e 5E. Atualizar o plano diretor e matriz de aceite sem remover prompts ou etapas anteriores; marcar etapa somente com evidências e aceite correspondente. PR para homolog após testes e integração coordenada; não sobrepor trabalhos de outros agentes.

Resultado esperado: cadastro funcional completo, hierarquia e organograma, histórico datado e auditado, acesso seguro por empresa e colaborador, importação em lote e aproveitamento autorizado de contratações. O módulo 6.3 poderá utilizar o vínculo funcional existente sem recadastrar empregados.

Iniciar somente após conferir o 6.1. Avançar sequencialmente pelas quatro etapas e registrar qualquer bloqueio real sem mascarar funcionalidade incompleta.
```

### Prompt 6.3 — Gestão de benefícios

Prompt oficial para execução após as fundações 6.1 e 6.2, preservando o módulo 5.

```text
# MISSÃO CODEX — Módulo 6.3 | Gestão de benefícios RGA

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-3-beneficios
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md, prompts 6.1 e 6.2, documentos de arquitetura e aceite efetivamente entregues nesses módulos, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md e prisma/schema.prisma. Conferir branches e PRs em andamento.

Pré-requisitos: portais e autorização por empresa/titularidade do 6.1; cadastro funcional e vínculo vigente, lotação e histórico do 6.2. Se dependências ainda não estiverem integradas, coordenar a integração; não criar cadastros paralelos nem simular dados reais. Manter recrutamento e comercial do módulo 5 operacionais.

## 2. Objetivo estratégico e escopo

Transformar a gestão de benefícios em uma rotina mensal que conecte a RGA, as empresas clientes, seus colaboradores e a contabilidade/DP. A empresa deverá administrar benefícios concedidos, elegibilidade, inclusão/exclusão, vigências, valores, participação do empregado, dependentes quando necessários, alterações e fechamento mensal. O colaborador consulta seus benefícios; RH e DP conferem e exportam dados da competência; a RGA acompanha pendências e presta serviço recorrente.

O módulo é administrativo e de conferência, não um motor de folha, eSocial, tributação, concessão automática de crédito ou compra de benefícios. Não prometer integrações automáticas com operadoras, cartões, bancos ou sistemas contábeis que não tenham sido contratadas e autorizadas. Não realizar descontos efetivos, transferências ou pagamentos. Valores calculados aqui são referências de gestão e exportação, sujeitos à validação do DP.

## 3. Referência técnica e arquitetura

Principal referência: https://github.com/frappe/hrms — estudar hrms/payroll/doctype/employee_benefit_application, employee_benefit_claim, employee_benefit_detail e testes correspondentes, além de modelos de concessão/folha estritamente necessários para compreender regras e vigência. Verificar os caminhos na revisão escolhida, registrar commits, arquivos lidos, licenças e decisões. Não importar regras fiscais ou trabalhistas estrangeiras como brasileiras; não instalar Frappe/ERPNext integralmente.

Preservar Next.js, React, TypeScript, Prisma, Neon PostgreSQL, Cloud Run, Cloud Build, R2 privado, Resend, portais e autenticação 6.1. Reaproveitar cadastro funcional e vínculo 6.2. Código TypeScript determinístico para cálculo monetário, sem IA. UI pt-BR, responsiva e alinhada ao produto. Respeitar licenças e atribuições de código efetivamente reutilizado.

## 4. Modelo de domínio, autorização e dinheiro

Auditar os modelos existentes antes de criar entidades. Propor estruturas equivalentes a HrBenefitCatalog/HrBenefitPolicyVersion (catálogo e política versionada), HrBenefitEnrollment (concessão por vínculo funcional), HrBenefitDependent (dependente quando indispensável), HrBenefitChange (alteração com vigência), HrBenefitMonthlyRun/HrBenefitMonthlyLine (competência e linhas), HrBenefitExport (registro de exportação). Nomes e normalização ajustáveis à arquitetura real. Não duplicar Organization, ClientCompany, User, Contact, HrEmployee, vínculo funcional, departamento, tarefa, evento ou comercial/financeiro.

Todas as entidades e relações devem preservar orgId, clientCompanyId e titularidade por vínculo, impedindo referências cruzadas também por integridade no banco. Índices por empresa, competência, vínculo, vigência e situação. Valores monetários em centavos inteiros ou Decimal com escala definida, moeda BRL, regra explícita de arredondamento e testes. Nunca usar ponto flutuante binário para totais. Competência YYYY-MM no calendário da empresa; representar datas civis sem erro de fuso, com padrão America/Sao_Paulo se não houver configuração. Definir início inclusivo e fim exclusivo para intervalos, converter para exibição corretamente e documentar.

Autorizar cada leitura, mutação, exportação, download, cache e job no servidor: organização, empresa, membership ativo, papel, escopo de gestor e titularidade. Administrador RGA e consultor atribuído conforme 6.1; RH cliente com permissão específica; DP/contabilidade com acesso explícito às informações necessárias ao fechamento; gestor apenas informações mínimas da equipe quando autorizado; colaborador somente seus próprios benefícios e dependentes estritamente necessários. Recrutamento e comercial não recebem acesso automático a dados funcionais ou financeiros. Não expor custos, descontos ou dependentes em listagens genéricas, logs, indicadores inadequados ou notificações.

## 5. Etapa 6.3.1 — Catálogo de benefícios

### Objetivo

Criar catálogo por empresa e políticas configuráveis com histórico de vigência.

Implementar categorias iniciais sugeridas e editáveis: vale-alimentação (VA), vale-refeição (VR), vale-transporte (VT), plano de saúde, odontológico, auxílio educação, seguro de vida e outros personalizados. Não fixar valores, percentuais legais, elegibilidade ou descontos no código. Cada empresa configura seus benefícios conforme contratos, acordos e orientações do DP.

Campos: nome, categoria, descrição para colaborador, fornecedor opcional, referência contratual sem credenciais, vigência, status, unidade de concessão, periodicidade, modelo de cálculo, valor padrão quando aplicável, regras de participação, dependentes permitidos, critérios declarados de elegibilidade, centro de custo opcional, observações internas restritas. Suportar valor fixo, quantidade x valor unitário e valor informado manualmente, com rateio empresa/empregado parametrizável. Percentual sobre base salarial e proporcionalidade somente se a base autorizada e a regra explícita forem verificáveis; caso contrário exigir valor confirmado pelo DP. Coparticipação variável por uso é lançamento informado/conferido, não inferência médica. Não aplicar regras legais genéricas de VT, PAT ou saúde automaticamente.

Criar, editar nova versão, inativar, listar e consultar detalhes. Preservar versões usadas em vínculos e fechamentos; alterações futuras não modificam competências fechadas. Definir unicidade de código por empresa, impedir vigências incompatíveis e exclusão de item em uso. Tela com dados reais e ação inicial útil.

### Critério de aceite

Criar catálogo em duas empresas fictícias com políticas diferentes; cadastrar VA, VT e benefício personalizado, versionar valor com vigência futura, inativar sem perder histórico. Negar acesso cruzado e alteração não autorizada. Comprovar cálculo exato em centavos e que nova política não altera registros anteriores.

## 6. Etapa 6.3.2 — Vinculação individual

### Objetivo

Gerenciar benefícios de cada colaborador e vínculo empregatício, preservando histórico e regras da empresa.

Permitir concessão individual e coletiva com prévia, seleção por empresa, departamento, cargo, unidade ou colaboradores autorizados; validar elegibilidade e vínculo vigente. Campos: benefício e versão da política, vínculo funcional, data de início/fim, situação (programado, ativo, suspenso, encerrado, conforme transições documentadas), quantidade, valor aplicado, parcela empresa, desconto/participação empregado, exceção e motivo quando autorizado. Distinguir valor concedido, custo da empresa, participação do empregado e outros custos previstos no contrato. Não presumir que toda cobrança do fornecedor é desconto do empregado.

Permitir alteração programada, inclusão, exclusão, suspensão e reativação com vigência e histórico. Impedir concessões simultâneas duplicadas da mesma modalidade quando não expressamente permitidas; tratar recontratação e desligamento pelo vínculo correto. Mudança de política, cargo ou salário não altera automaticamente condições passadas. Sugerir revisão quando admissão, desligamento ou mudança funcional ocorrer; aplicar somente regra confirmada e auditada. Não cancelar benefício automaticamente sem política aplicável e validação quando necessária.

Dependentes: coletar somente identificadores e vínculo familiar indispensáveis à gestão do benefício; não coletar diagnósticos, prontuários ou dados desnecessários. Dados de dependentes e saúde têm acesso estrito, sem IA. Permitir inclusão/exclusão com conferência, vigência e situação; não tornar dependente usuário do portal automaticamente.

Preparar fila de pendências para inclusão/exclusão, mudança de valor, divergência e dados ausentes. O colaborador pode consultar a concessão e, se autorizado, solicitar correção ou atualização, sem aprovar a própria alteração. Antes do 6.6, usar fluxo simples de solicitação integrado ao domínio existente, sem criar central de chamados paralela.

### Critério de aceite

Conceder benefícios individuais e em lote a colaboradores fictícios, aplicar exceção autorizada, vincular dependente mínimo e alterar vigência. Testar duplicidade, ineligibilidade, conflito de intervalo, desligamento, recontratação, tentativa de acesso a colega e empresa diferente. Comprovar que o colaborador não consegue alterar valores ou aprovar solicitação própria.

## 7. Etapa 6.3.3 — Controle mensal e integração com DP

### Objetivo

Criar uma rotina mensal completa, conferível, reprocessável e exportável para o departamento pessoal ou escritório contábil.

Implementar painel por competência com colaboradores elegíveis, inclusões, exclusões, alterações, suspensões, pendências, divergências e totais. Gerar prévia com política/vínculo vigentes e lançamentos manuais confirmados. Quando houver vigência parcial, não assumir proporcionalidade: aplicar regra explícita aprovada pela empresa/DP ou registrar pendência para ajuste manual. Considerar recontratação, desligamento, benefícios com períodos distintos, alterações futuras e exceções; não usar automaticamente calendário de férias ainda não implementado em 6.4. Permitir ajuste justificado antes de fechar, revisão por responsável e conferência de totais.

Estados sugeridos: rascunho, em conferência, fechado, reaberto para retificação. Fechamento transacional, com snapshot imutável da versão das regras, vínculo, período e valores necessários; repetir comando não duplica linhas nem gera novo débito. Definir unicidade por empresa e competência (e versões de retificação). Impedir concorrência de fechamento ou atualização inconsistente. Reabertura somente por permissão específica, motivo, trilha auditada e revisão que preserve versão anterior, sem sobrescrever exportações já enviadas ao DP. Diferenciar previsto, confirmado e efetivamente informado à contabilidade; não chamar de pago sem evidência.

Exportação CSV em pt-BR, compatível com leitura contábil; XLSX apenas se houver biblioteca segura já adotada. Campos configuráveis e mínimos: competência, matrícula ou identificador acordado, código do benefício, valor concedido, custo empresa, desconto empregado, vigência, inclusão/exclusão e situação. CPF somente quando indispensável e autorizado. Exportar relatório sintético e detalhado de movimentações, com totais reconciliados. Proteger contra injeção de fórmulas CSV, escopo indevido e downloads públicos. Registrar versão, responsável, data e destinatário/canal quando efetivamente enviado. Não enviar automaticamente por e-mail anexos pessoais; usar acesso autenticado ou processo autorizado, sem disparos reais em testes. Não presumir formato de integração de um software contábil específico.

Conciliação: aceitar valores informados pelo fornecedor/DP por entrada manual ou arquivo estruturado com prévia, sem executar pagamento. Exibir divergências de quantidade e valores, justificar ajustes e registrar resolução. Não criar contas a pagar/receber da consultoria nem duplicar o financeiro 5D; custos de benefícios da empresa cliente são domínio distinto.

### Critério de aceite

Simular duas competências consecutivas em duas empresas fictícias, com admissão, inclusão, alteração de valor, desconto, vigência parcial, desligamento, coparticipação e pendência. Demonstrar prévia sem alteração de registros fechados, conferência, fechamento idempotente, concorrência controlada, exportação com totais exatos, divergência reconciliada e retificação que preserva versão original. Negar exportação e fechamento por perfil não autorizado e por outra empresa.

## 8. Etapa 6.3.4 — Portal e indicadores

### Objetivo

Entregar valor contínuo aos colaboradores, empresas, DP e consultores RGA com consulta e acompanhamento mensal.

Portal da empresa: menu Benefícios com catálogo, colaboradores vinculados, movimentações, fechamento mensal, exportações, pendências e indicadores reais. Filtros por competência, categoria, unidade, departamento, situação e vínculo, sempre respeitando autorização. Exibir custo da empresa, valor concedido, participação empregado, quantidade de beneficiários distintos e evolução mensal. Documentar métrica, denominador, arredondamento, data de referência, fonte e distinção entre valores previstos e fechados. Não somar o mesmo custo duas vezes ou inferir custos ausentes. Não divulgar recortes pessoais ou de saúde indevidos; aplicar agregação e proteção de grupos pequenos quando pertinente.

Portal colaborador: Meus benefícios, valores e condições individuais autorizados, vigência, situação, histórico próprio, orientações e solicitação de correção quando disponível. Visualização mobile-first. Não mostrar custos internos da empresa ou informações de colegas/dependentes de terceiros.

Administração RGA: visão de empresas autorizadas, competências pendentes, prazos operacionais, alterações a conferir e histórico de entrega ao DP. Indicadores de serviço recorrente para consultor, sem misturar dados entre empresas nem duplicar faturamento comercial. Utilizar tarefas, eventos e notificações existentes somente com escopo seguro. Lembretes opcionais configuráveis, idempotentes e sem dados pessoais no corpo. Não adicionar scheduler ou infraestrutura externa sem justificativa.

### Critério de aceite

Realizar uma jornada mensal completa pela interface em desktop e celular: cadastrar benefício, conceder a colaborador, conferir alteração, fechar competência, exportar para DP e consultar o histórico individual. Conferir indicadores contra linhas fechadas, filtros, permissões e visualização individual. Todos os botões disponíveis executam ação real; estado vazio tem orientação e ação autorizada.

## 9. Segurança, LGPD e limites legais

Aplicar minimização, finalidade, responsabilidades RGA/cliente, base legal, retenção e exportação. Não presumir consentimento de recrutamento como autorização de gestão funcional. Não classificar pessoas por condição de saúde, dependentes ou uso de benefícios. Não enviar documentos ou dados de benefícios a IA. Nenhum diagnóstico ou informação médica desnecessária. Restringir dados pessoais, remuneratórios e dependentes, logs sem PII, auditoria de alterações e exportações. R2 privado se arquivos indispensáveis; o módulo 6.5 cuidará da gestão documental abrangente.

Regras brasileiras de benefícios, convenções coletivas, participação do empregado e tratamento em folha devem ser confirmadas com a empresa e DP/contabilidade; verificar legislação vigente e documentação oficial quando necessário. Não declarar conformidade jurídica automática. Não executar cobrança, pagamento ou desconto em folha. Sem alterações de IAM, DNS, segredos, infraestrutura ou produção sem autorização.

## 10. Testes, integração e entrega

Utilizar PostgreSQL descartável e dados fictícios: duas empresas no mesmo tenant e segunda organização, usuários RGA, cliente, DP, gestor e colaborador. Testar CRUD, versionamento, valores exatos (incluindo arredondamento), vigência, elegibilidade, dependentes, concessão em lote, alterações funcionais, duplicidade, concorrência, fechamento, reabertura, conciliação, exportação segura, isolamento e titularidade. Testar IDOR, escalada de privilégio, adulteração de IDs, cache, downloads, filtros e tentativa de acesso ATS por usuário externo. Regressão dos módulos 5, 6.1 e 6.2. Testes de navegação desktop e celular, sem dados reais ou mensagens reais.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas, avaliar backup/restore antes de homologação, nunca testar contra Neon real. Coordenar arquivos compartilhados com agentes em andamento; não sobrescrever entregas paralelas. Não implementar antecipadamente férias, folha, holerites, central de atendimento completa ou assinaturas. Preparar interfaces estáveis para 6.4, 6.5, 6.6, 6.9 e 6.10.

Quatro etapas/commits rastreáveis:
6.3.1 Catálogo de benefícios;
6.3.2 Vinculação individual;
6.3.3 Controle mensal;
6.3.4 Portal e indicadores.

Criar docs/rga-modulo-6-3-arquitetura.md e docs/rga-modulo-6-3-aceite.md com referências e licenças, modelos, permissões, fórmulas, vigências, fluxo de fechamento, formato de exportação, integração DP, migrações, evidências, resultados dos testes, bloqueios e decisões. Atualizar plano diretor e matriz de aceite preservando todos os prompts e checklist. PR para homolog depois de integração e testes; não fazer deploy em produção. Não marcar etapas como homologadas sem evidências na revisão publicada e aceite correspondente.

Resultado esperado: empresa administra benefícios mensalmente, colaborador consulta suas concessões, DP recebe dados conferidos e RGA acompanha pendências da carteira. A rotina deve ser funcional sem depender de planilhas paralelas para o controle de benefícios, mantendo a contabilidade como fonte oficial de folha e descontos.

Iniciar após verificar dependências 6.1 e 6.2; executar as quatro etapas sequencialmente. Registrar bloqueios reais, sem atalhos de segurança nem botões inoperantes.
```

### Prompt 6.4 — Férias e afastamentos

Prompt oficial para execução após as fundações 6.1 e 6.2, coordenando a integração com 6.3 e preservando o módulo 5.

```text
# MISSÃO CODEX — Módulo 6.4 | Férias e afastamentos RGA

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-4-ferias-afastamentos
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md (prompts 6.1–6.3), documentação e aceites efetivamente entregues nesses módulos, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md e prisma/schema.prisma. Conferir PRs e branches concorrentes.

Pré-requisitos: portais e autorização do 6.1; identidade funcional, vínculo, datas efetivas, lotação, gestor e histórico do 6.2. Coordenar eventual integração com 6.3 para sinalizar mudanças de benefícios que dependam de afastamento, sem recalcular automaticamente competências fechadas. Não criar novo cadastro de empregado, autenticação, organograma ou motor de tarefas. Não presumir que módulos planejados já estejam integrados. Preservar recrutamento, admissão, comercial e financeiro do módulo 5.

## 2. Objetivo estratégico

Tornar a plataforma o ambiente de planejamento anual de férias e acompanhamento de ausências das empresas clientes. A RGA deve conseguir identificar prazos, acompanhar a cobertura das equipes, organizar solicitações e aprovações, conferir pendências com o DP e produzir informações mensais confiáveis.

O colaborador poderá consultar seus períodos e saldos confirmados, solicitar férias, acompanhar decisões e informar afastamentos pelos canais autorizados. Gestor e RH terão calendário, fluxo de aprovação e histórico. A contabilidade/DP permanece responsável pela apuração trabalhista oficial, folha, recibos, pagamentos e obrigações legais.

Não desenvolver motor de folha, eSocial, ponto eletrônico, perícia médica, concessão previdenciária ou cálculo automático de verbas rescisórias. Não confundir planejamento, aprovação administrativa, concessão formal, gozo efetivo e pagamento.

## 3. Referências técnicas e stack

Estudar:
- https://github.com/horilla/horilla-hr — leave/models.py, leave/cbv/leave_allocation_request.py, fluxos de solicitação/aprovação, calendário, testes de permissões e alocação.
- https://github.com/frappe/hrms — hrms/hr/doctype/leave_application, leave_allocation, holiday_list_assignment, seus testes, notificações e serviços de saldo.

Confirmar caminhos na revisão consultada, registrar commit, arquivos efetivamente lidos, licença, atribuições e decisões. Utilizar como referência de arquitetura e fluxo, não como fonte da legislação brasileira. Não instalar Django, Frappe ou ERPNext; não incorporar código incompatível com a licença do RGA ATS.

Preservar Next.js, React, TypeScript, Prisma, Neon PostgreSQL, Cloud Run, Cloud Build, R2 privado, Resend e autenticação do 6.1. Implementar regras determinísticas, sem IA para cálculo de saldo, prazos ou decisão. Interface responsiva em pt-BR, calendário com alternativa acessível em lista.

## 4. Modelo de domínio, datas e autorização

Auditar modelos existentes. Propor estruturas equivalentes a HrLeavePolicyVersion, HrVacationPeriod (período aquisitivo/concessivo e saldo confirmado), HrLeaveRequest, HrLeaveSegment, HrLeaveApproval, HrLeaveLedgerEntry (reservas, consumo, ajustes e estornos), HrAbsence, HrLeaveCalendarSetting e registro de exportação. Adaptar nomes e normalização ao schema real. Não duplicar HrEmployee, vínculo funcional, estrutura organizacional, tarefas ou eventos.

Todos os registros devem estar vinculados a orgId, clientCompanyId e vínculo funcional correto, com integridade referencial que impeça associações entre empresas. Índices por empresa, vínculo, datas, período, situação e gestor. Usar datas civis sem deslocamento indevido por UTC ou fuso; timezone configurado por empresa, America/Sao_Paulo como padrão. Definir claramente se os intervalos armazenados são inclusivos ou exclusivos e testar limites; interface deve exibir início e último dia de ausência, diferenciando retorno previsto. Tratar virada de mês/ano, ano bissexto, feriados, jornada e calendário específicos quando relevantes. Não tratar dias corridos e úteis como equivalentes.

Autorização no servidor para toda página, ação, API, relatório, arquivo, exportação, cache e job: organização + empresa + vínculo ativo + permissão + escopo de gestor + titularidade. Administrador e consultor RGA conforme 6.1; RH cliente e DP por permissões explícitas; gestor apenas equipe autorizada; colaborador somente seu registro. Não conceder acesso automático a dados de saúde a gestores, recrutadores, comerciais ou administradores sem finalidade. Calendário coletivo deve mostrar somente informações necessárias à organização do trabalho, sem diagnóstico ou motivo médico.

## 5. Etapa 6.4.1 — Controle de períodos, políticas e saldos

### Objetivo

Registrar os períodos de férias de cada vínculo e acompanhar os prazos com base em informações verificáveis do DP.

Implementar cadastro/importação autorizada de períodos aquisitivos e concessivos, data de referência, dias de direito confirmados, dias reservados, utilizados e disponíveis, ajustes, origem da informação, responsável e data de conferência. Distinguir saldo oficial informado pelo DP de estimativa ou pendência de conciliação. Permitir múltiplos períodos abertos, histórico e vinculação explícita de cada parcela ao período correspondente. Não criar crédito automaticamente sem evidência suficiente.

Criar políticas versionadas por empresa, regime e vínculo, com regras confirmadas pelo DP e referências documentais: contagem de dias, parcelamento, elegibilidade, limites, antecipação quando legalmente aplicável, abono quando previsto, calendário e prazos de aviso. Antes de codificar qualquer regra legal, verificar legislação brasileira vigente (CLT e fontes oficiais pertinentes), instrumentos coletivos aplicáveis e orientação do DP. Registrar versão, fonte, data de validação e limitações. Não permitir configuração que burle restrições legais comprovadas; casos especiais não cobertos devem bloquear automação e exigir conferência humana. Não fixar um regime único para CLT, estágio, PJ ou outros vínculos.

Usar livro de movimentações de saldo: crédito confirmado, reserva, liberação, consumo efetivo, correção/estorno, com origem, idempotência e trilha auditável. Não descontar duas vezes na aprovação e no gozo. Distinguir reserva administrativa de consumo efetivo; proteger concorrência e impedir reserva acima do saldo confirmado, salvo fluxo excepcional explicitamente autorizado e validado pelo DP. Alterações retroativas devem gerar retificação, não apagar histórico.

Painel de RH com períodos a conferir, prazos próximos, inconsistências, saldo disponível e posição por empresa. Prazos estimados devem ser identificados; ausência de data ou regra confiável não pode virar falsa confirmação de conformidade.

### Critério de aceite

Criar dois vínculos fictícios em empresas diferentes, cadastrar períodos, validar saldos, registrar ajuste, reservar/liberar dias e efetivar consumo sem duplicidade. Demonstrar histórico, prazos verificáveis, dados não confirmados sinalizados e acesso cruzado negado. Testar transações concorrentes, virada de ano e datas civis.

## 6. Etapa 6.4.2 — Planejamento anual e calendário coletivo

### Objetivo

Criar mapa anual de férias por empresa, departamento, unidade e equipe, permitindo antecipar indisponibilidades e conflitos de cobertura.

Implementar visões anual, mensal e lista; filtros por empresa autorizada, equipe, gestor, período e situação; cores/legendas acessíveis; férias planejadas, solicitadas, aprovadas e efetivamente gozadas claramente diferenciadas. Feriados, fins de semana e jornadas conforme calendário configurado, com fonte explícita e revisão humana. Não importar feriados de uma localidade para outra indevidamente.

Permitir criar proposta de planejamento individual ou coletivo, mover datas com validação, salvar rascunho e revisar conflitos antes de confirmar. Detectar sobreposição do mesmo vínculo, ausência simultânea na equipe, capacidade mínima configurável e períodos críticos definidos pela empresa. Alertas de cobertura são orientativos, não decisões automáticas nem fundamento para negar direitos. Distinguir conflito impeditivo de alerta que exige justificativa; permitir exceções apenas por perfil autorizado e sem ultrapassar regras aplicáveis.

Simular cobertura com base em escala e lotação efetivamente registradas; se informações estiverem incompletas, mostrar limitação, não inventar disponibilidade. Planejamento não consome saldo nem equivale à aprovação formal. Caso seja criada reserva, o estado e a reversibilidade devem ser explícitos no livro de saldo.

Portal do gestor: equipe sob sua responsabilidade e calendário mínimo de indisponibilidade. Portal do colaborador: seu próprio planejamento e informações coletivas somente se a empresa autorizar, sem dados sensíveis ou motivo de afastamento de terceiros. Consultor RGA: carteira autorizada, alertas e pendências por empresa.

### Critério de aceite

Planejar férias de vários colaboradores fictícios ao longo de 12 meses, identificar sobreposições e baixa cobertura, alterar uma proposta, testar limites de ano, feriado e filtros de gestor. Confirmar que rascunho não gera consumo nem aprovação; impedir exposição de dados de outra empresa ou de saúde. Validar calendário desktop e alternativa móvel em lista.

## 7. Etapa 6.4.3 — Solicitação, aprovação e conferência

### Objetivo

Implementar fluxo integral de solicitação de férias, desde o colaborador ou RH até decisão do gestor, conferência DP/RH e registro de concessão.

Fluxo sugerido, adaptável às políticas efetivamente aprovadas: planejamento/rascunho → solicitado → análise do gestor → conferência RH/DP → confirmado/concedido → em gozo → concluído; estados alternativos devolvido para ajuste, recusado ou cancelado. Definir transições e autoridade por papel. Evitar que uma aprovação administrativa seja apresentada como concessão oficial sem conferência pertinente.

Colaborador informa período desejado, parcelas e observações necessárias, consulta saldo confirmado, aviso de prazo, status e decisão. RH pode registrar pedido em nome do colaborador com autoria explícita. Validar datas, vínculo ativo, período de direito, saldo, sobreposições e política versionada. Gestor pode aprovar, devolver ou recusar com justificativa; RH/DP confirma a regularidade e registra referência de aviso/concessão e datas oficiais. Não permitir autoaprovação indevida; regras de substituição/delegação precisam de escopo, vigência e auditoria.

Criar reservas transacionais nos estados definidos, com liberação em cancelamento ou recusa e consumo efetivo quando confirmado o gozo. Alteração de datas após aprovação deve passar por revisão, registrar versão anterior e revalidar saldo; não sobrescrever concessão silenciosamente. Para abono pecuniário ou situações especiais, registrar solicitação e decisão confirmada pelo DP sem cálculo de pagamento. Não emitir recibo oficial ou presumir assinatura eletrônica; se necessário, disponibilizar apenas resumo administrativo ou referência de documento validado. Gestão documental completa será 6.5.

Notificações por canais existentes, com conteúdo mínimo e links autenticados; confirmar destinatário e estado, evitar mensagens duplicadas. Não enviar dados pessoais ou justificativas médicas por e-mail/WhatsApp sem autorização adequada. Nenhum envio real em testes.

### Critério de aceite

Colaborador fictício solicita férias pelo celular, gestor autorizado avalia, RH/DP confere, sistema registra concessão e acompanha gozo/conclusão. Testar devolução, cancelamento, alteração de datas, parcelas, saldo insuficiente, reserva concorrente, autoaprovação, acesso cruzado e gestor não responsável. Verificar que cada transição deixa evidência e saldo correto, sem atribuir pagamento ou conformidade não comprovados.

## 8. Etapa 6.4.4 — Acompanhamento, afastamentos e integração DP

### Objetivo

Centralizar prazos, ocorrências de ausência, histórico e entrega de informações ao departamento pessoal, criando rotina recorrente para a RGA.

### Afastamentos e ausências

Cadastrar categorias configuráveis e eventos com vínculo, início, fim previsto ou em aberto, retorno efetivo, situação, responsável e referência de documentação quando indispensável. Distinguir férias de afastamentos legais, licenças, ausência administrativa e outras categorias aplicáveis. Não deduzir automaticamente direito a férias, remuneração, benefício previdenciário ou consequências trabalhistas. Mudanças em períodos aquisitivos ou saldos exigem regra comprovada e conferência DP.

Motivo detalhado, atestado e informações de saúde são de acesso excepcional e restrito; não exigir CID/diagnóstico como padrão, não coletar prontuário, não inferir saúde ou risco. Preferir registrar situação administrativa mínima. Caso seja necessário anexar documento antes de 6.5, somente utilizar mecanismo privado existente após comprovar escopo por empresa e titularidade; caso contrário registrar referência/pendência sem anexar conteúdo sensível. Não enviar arquivos à IA ou a serviços externos de análise sem autorização específica. Calendário/gestor vê apenas indisponibilidade necessária, sem motivo clínico. Não usar afastamentos de saúde como ranking, punição ou avaliação automática de desempenho.

### Prazos e rotina de consultoria

Exibir períodos próximos do vencimento, férias a planejar, solicitações pendentes, concessões a confirmar, retornos previstos e informações ainda não entregues ao DP. Alertas configuráveis, baseados em datas confirmadas, com deduplicação, reenvio controlado e auditoria. Reutilizar tarefas, eventos, scheduler e notificações existentes com escopo seguro; não criar infraestrutura adicional sem justificativa. Não declarar alerta enviado sem confirmação do serviço.

### Fechamento e exportação

Relatório por competência de férias planejadas/concedidas/gozadas, afastamentos, retornos e alterações, com identificação mínima acordada com o DP, datas, dias confirmados, referência de período e situação. Diferenciar previstos e efetivos. Exportar CSV protegido contra injeção de fórmulas, XLSX somente se biblioteca existente e segura. Registrar versão, responsável, data e efetivo encaminhamento; reprocessamento não duplica movimentos ou altera períodos fechados silenciosamente. Proteger downloads e filtros por empresa, função e titularidade. Não incluir documentos médicos, diagnóstico ou detalhes sensíveis em exportação genérica.

Integrar com histórico 6.2 por eventos estáveis e idempotentes. Sinalizar ao 6.3 apenas alterações administrativas necessárias para conferência de benefícios, sem recalcular competência fechada ou aplicar desconto automaticamente. Preparar integração com 6.5 para recibos e documentos e 6.6 para solicitações futuras. Não duplicar os serviços desses módulos.

### Critério de aceite

Executar dois meses fictícios, com férias confirmadas, afastamento em aberto, retorno efetivo, cancelamento/retificação e alertas de prazos. Conferir calendário, livro de saldo, histórico funcional, exportação DP e deduplicação dos alertas. Demonstrar acesso restrito a informações de afastamento e ausência de exposição em notificações, relatórios, portal e cache. Testar autorização de download e encerramento de vínculo.

## 9. Interface e indicadores

Portal empresa: menu Férias e afastamentos, painel, períodos e saldos, planejamento anual, solicitações, aprovações, afastamentos, histórico e exportação. Portal colaborador: Minhas férias, saldo confirmado/data de referência, pedidos e acompanhamento, histórico pessoal e canal de RH. Portal gestor: aprovações e calendário de equipe. Administração RGA: carteira, prazos, pendências e relatórios.

Indicadores reais: quantidade de solicitações por estado, períodos a conferir, férias programadas, dias reservados/gozados, cobertura prevista, pendências de aprovação e entrega ao DP. Documentar denominador, fonte, data de referência e diferença entre previsão e realização. Não usar absenteísmo individual como classificação automática; agregados de afastamento devem impedir exposição de saúde ou reidentificação. Estado vazio com orientação e ação disponível; nenhum botão morto.

## 10. Segurança, LGPD e validação trabalhista

Aplicar minimização, finalidade, base legal pertinente, segregação, retenção e exportação. Definir responsabilidades RGA/cliente e DP. Consentimento de recrutamento não autoriza tratamento funcional. Restringir informações de saúde a profissionais autorizados e necessidade comprovada. Logs e auditoria não devem conter dados médicos, documentos ou justificativas sensíveis. R2 privado e acesso autenticado, quando aplicável; sem bucket público ou link permanente.

Consultar legislação e orientações oficiais vigentes para regras brasileiras de férias e afastamentos, convenções aplicáveis e validação do DP antes de liberar automações reais. Não declarar conformidade legal apenas por cálculo de datas. Não impedir o exercício de direitos por conveniência operacional; não assumir que políticas configuráveis podem afastar obrigações legais. Casos não suportados devem permitir registro e conferência humana, sem cálculo inventado.

## 11. Testes, integração e entrega

PostgreSQL descartável, dados fictícios, duas empresas do mesmo tenant e segunda organização. Testar políticas versionadas, períodos múltiplos, saldo confirmado, reserva/liberação/consumo, concorrência, ajuste, datas civis, ano bissexto, calendário, parcelas e exceções, planejamento, fluxo de aprovação, afastamento/retorno, desligamento, relatórios e exportação. Testar IDOR, alteração de identificadores, escalada, autoaprovação, cache cruzado, acesso indevido a dados de saúde, API e arquivos. Regressão de ATS, 6.1, 6.2 e 6.3. Desktop e celular.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas, sem testar contra Neon real, avaliar backup e restauração antes de homologação. Sem dados reais, mensagens reais ou alterações de IAM, DNS, segredos e produção. Coordenar schema, auth, navegação, tarefas, scheduler e serviços compartilhados com outros agentes.

Quatro etapas/commits rastreáveis:
6.4.1 Controle de períodos;
6.4.2 Planejamento anual;
6.4.3 Solicitação e aprovação;
6.4.4 Acompanhamento e afastamentos.

Criar docs/rga-modulo-6-4-arquitetura.md e docs/rga-modulo-6-4-aceite.md com modelos, regras e fontes, permissões, cálculos, estados, calendário, integração DP, migrações, licenças, evidências e bloqueios. Atualizar plano diretor e matriz de aceite sem remover prompts ou checklist. Entregar PR para homolog após integração coordenada e testes. Não marcar etapas homologadas sem evidência na revisão publicada e aceite correspondente.

Resultado esperado: a empresa planeja férias anualmente, colaborador solicita pelo portal, gestor/RH/DP aprovam e conferem, a RGA acompanha prazos e entrega relatórios confiáveis; afastamentos e retornos ficam registrados com privacidade. Não substituir a contabilidade nem antecipar folha de pagamento ou gestão documental completa.

Iniciar após conferir as dependências e avançar sequencialmente pelas quatro etapas. Registrar bloqueios reais sem atalhos de segurança ou funcionalidades inoperantes.
```

### Prompt 6.5 — Holerites e gestão documental

Prompt oficial para execução após as fundações 6.1 e 6.2, integrando 6.3/6.4 e preservando o módulo 5.

```text
# MISSÃO CODEX — Módulo 6.5 | Holerites e gestão documental RGA

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-5-holerites-documentos
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md (prompts 6.1–6.4), arquitetura e aceites efetivamente entregues, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md e prisma/schema.prisma. Conferir PRs concorrentes, armazenamento e rotas de arquivos do ATS, admissão do módulo 5E, permissões, autenticação, eventos e serviços de e-mail.

Pré-requisitos: isolamento e portais 6.1; identidade funcional, matrícula, vínculo e histórico 6.2. Integrar benefícios e férias (6.3/6.4) apenas mediante interfaces existentes, sem recriar seus dados. Não presumir que módulos planejados já estejam entregues. Se dependências estiverem incompletas, documentar bloqueio, coordenar e não liberar documentos reais. Preservar recrutamento e comercial do módulo 5.

## 2. Objetivo estratégico e limites

Criar o portal documental que conecta colaborador, RH da empresa, RGA e contabilidade. Todo mês, o DP ou escritório contábil poderá entregar holerites já emitidos; o RH autorizado confere, publica e acompanha a disponibilização aos destinatários corretos. O colaborador consulta seu histórico individual pelo celular, sem depender de solicitar arquivos repetidamente por WhatsApp.

Também centralizar contratos, termos, recibos, informes de rendimentos e declarações já existentes, com segurança, vigência, versionamento, rastreabilidade e ciência de recebimento quando aplicável.

Não desenvolver folha de pagamento, cálculo salarial ou tributário, eSocial, emissão fiscal, assinatura eletrônica certificada ou geração de holerites oficiais. A contabilidade permanece fonte oficial dos valores, documentos e obrigações. Não extrair automaticamente remuneração para alimentar avaliações, ranking ou IA. Biblioteca de missão, visão, valores, políticas e comunicados coletivos pertence ao 6.6; preparar interface reutilizável sem antecipar o módulo.

## 3. Referências e arquitetura

Estudar:
- https://github.com/horilla/horilla-hr — employee/cbv/document_request.py, modelos e fluxos de documentos de empregados, portal e permissões; examinar estrutura de holerites e acesso individual.
- https://github.com/frappe/hrms — hrms/payroll/doctype/salary_slip, fluxos de documentos, portal e controles de acesso de empregado; verificar caminhos e arquivos na revisão escolhida.

Fixar commits consultados, registrar arquivos efetivamente lidos, licenças, atribuições e decisões. Não importar regras de folha estrangeira nem instalar sistemas completos em Python/Django/Frappe. Usar apenas referências e código compatível com a licença do RGA.

Preservar Next.js, React, TypeScript, Prisma, Neon PostgreSQL, Cloud Run/Cloud Build, R2 privado, Resend e autenticação dos portais. Reutilizar serviços existentes de armazenamento e download somente depois de auditar suas autorizações. Não criar nova infraestrutura ou serviço de OCR/IA para processar holerites. Documentos de RH não entram em filas de OCR, parsing, busca global, embeddings, assistente de IA ou indexação de currículos do ATS. Interface em pt-BR e mobile-first.

## 4. Etapa 6.5.1 — Arquitetura documental e segurança

### Domínio

Auditar StoredFile, serviços de upload/download, deleção, versionamento, auditoria e retenção atuais. Propor modelos equivalentes a HrDocumentCategory, HrEmployeeDocument (metadados e titularidade), HrDocumentVersion, HrDocumentImportBatch/Item, HrDocumentPublication, HrDocumentReceipt e registro de acessos. Nomes adaptáveis ao schema real. Reutilizar armazenamento existente sem misturar arquivos de RH com currículos ou documentos comerciais. Não duplicar User, Contact, HrEmployee, vínculo, ClientCompany ou Organization.

Metadados mínimos: organização, empresa, vínculo funcional/titular, categoria, competência quando aplicável, referência do documento, versão, nome de exibição seguro, tipo MIME, tamanho, hash de integridade, identificador de armazenamento, estado, autoria e datas relevantes. Não colocar CPF, salário, nome completo ou informações médicas nas chaves do R2, URLs ou logs. Usar identificadores opacos e namespace segregado. Integridade referencial e restrições devem impedir vínculo de arquivo a empregado de outra empresa; índices por empresa, vínculo, categoria, competência e situação.

Estados sugeridos: recebido/em quarentena, em conferência, aprovado para publicação, publicado, substituído, revogado, erro de segurança e exclusão pendente. Validar transições, autoria, integridade e visibilidade. Arquivo recebido não fica automaticamente disponível para o colaborador. A revogação impede novas consultas e downloads; explicar que cópias previamente baixadas não podem ser recuperadas.

### Upload, verificação e armazenamento

R2 privado, sem r2.dev público ou URL permanente. Upload com autenticação e autorização, limite de tamanho, quantidade, tipo e formato; conferir assinatura real do arquivo, não confiar em extensão ou MIME do navegador. PDF como formato inicial para holerites; outros formatos somente mediante necessidade e verificação segura. Normalizar nomes de arquivo, tratar PDFs corrompidos, criptografados e formatos não suportados como pendência; não tentar quebrar senhas. Não executar scripts ou conteúdo ativo. Downloads com cabeçalhos seguros; evitar renderização inline de conteúdo ativo não confiável.

Quarentena até validação estrutural e verificação antimalware efetivamente disponível, com estado, resultado e trilha. Não afirmar que ClamAV ou outro scanner está ativo sem teste e evidência. Se scanner exigido não estiver configurado, bloquear publicação de documentos reais e registrar dependência; usar fixtures inofensivas em ambiente descartável. Não enviar holerites ou documentos a scanners públicos/serviços externos sem autorização específica e contrato aplicável. Se houver ZIP ou PDF combinado em expansão posterior, impor limites de descompressão, páginas, tempo e memória, rejeitar caminhos maliciosos e arquivos aninhados; priorizar upload de vários PDFs separados.

Tratar consistência entre R2 e banco: upload temporário e confirmação de integridade, transições idempotentes, compensação de falhas e limpeza autorizada de objetos órfãos com prazo e auditoria. Exclusão física depende da política de retenção e bloqueios legais; nunca apagar objetos apenas por ausência momentânea de referência. Respeitar a gestão de versões e backups.

### Autorização e privacidade

Cada upload, leitura, lista, prévia, download, versão, exportação, cache, job e deleção deve validar no servidor orgId + clientCompanyId + vínculo ativo/escopo de acesso + permissão específica + titularidade. RH e DP somente empresas atribuídas e categorias necessárias. Colaborador somente arquivos publicados para si e autorizados no vínculo correspondente. Gestor não recebe holerites de subordinados por ser gestor. Recrutamento, comercial e suporte não ganham acesso remuneratório ou documental automaticamente. Administrador RGA/consultor conforme permissão e empresa atribuída. Permissão genérica por Organization é insuficiente.

Auditar rotas genéricas de StoredFile e compartilhamentos do ATS para impedir bypass por ID, URL, ShareLink, chave R2, API, cache ou busca. Preferir download intermediado pelo servidor com autorização a cada acesso e cabeçalho private/no-store; se URL assinada for indispensável, validade mínima, escopo a um objeto e emissão somente após autorização, documentando que revogação imediata de URL já emitida pode não ser possível. Não incluir URLs assinadas em logs, notificações, HTML público ou analytics. Não cachear documento em CDN pública, nem persistir arquivo sensível no navegador por padrão. Restringir acesso pós-desligamento por política documentada e mecanismo autorizado de entrega de documentos, sem reativar toda a conta.

Auditar upload, visualização/download autorizado, publicação, revogação, substituição, alteração de permissão, exportação e exclusão. Logs com IDs opacos, autor, ação, hora e resultado; sem conteúdo, token, CPF, valor salarial ou informações de saúde. Definir retenção por categoria e obrigação aplicável, legal hold, exportação segura e eliminação auditada, considerando cópias e backups.

### Critério de aceite

Em duas empresas fictícias no mesmo tenant e uma segunda organização, validar upload, quarentena, integridade, publicação simulada e download autorizado. Negar acesso cruzado por manipulação de identificador, URL e rota genérica. Gestor e recrutador não acessam holerites sem permissão. Validar arquivo inválido, limite excedido, falha de armazenamento/scanner, revogação, retenção e limpeza segura. Bucket permanece privado. Nenhum documento real é publicado.

## 5. Etapa 6.5.2 — Holerites individuais e em lote

### Objetivo

Permitir que RH/DP importe holerites emitidos externamente e publique a competência somente após conferência inequívoca dos destinatários.

### Importação

Implementar cadastro individual: selecionar empresa, vínculo funcional, competência YYYY-MM, categoria/subtipo (mensal, adiantamento, 13º ou outro configurável), referência externa e arquivo PDF. Distinguir competência de data de pagamento; não inferir uma a partir da outra. Permitir vários documentos legítimos na mesma competência quando houver subtipos/referências distintas.

Implementar lote de múltiplos PDFs com manifesto CSV opcional e modelo de arquivo disponível para o contador. Manifesto vincula nome/identificador do arquivo, matrícula ou identificador funcional acordado, competência, subtipo e referência externa. Correspondência exata dentro da empresa e do vínculo correto, incluindo histórico de matrícula e recontratação. CPF apenas se indispensável, protegido e conferido; não usar nome isolado, similaridade textual, e-mail, ordem de páginas ou ordem de arquivos como prova de identidade. Não confiar cegamente no nome do arquivo ou manifesto: conferir conteúdo e destinatário na prévia. Se documento não possuir identificação suficiente, exigir confirmação manual com evidência ou devolver ao DP.

Primeira versão não depende de OCR/IA nem promete separar automaticamente PDF consolidado. Se houver PDF com vários empregados, bloquear publicação como documento individual e encaminhar para preparação de arquivos separados ou fluxo controlado de divisão com conferência de cada página. Não entregar o PDF coletivo a um empregado. Se for adotada extração local determinística de texto para ajudar a conferir matrícula/competência, processar somente campos mínimos, sem persistir texto salarial integral e sem enviar a terceiros; ausência de texto não autoriza correspondência por aproximação.

### Prévia e publicação

Prévia antes de qualquer disponibilização: arquivo, tamanho, categoria, competência, vínculo/matrícula mascarada quando pertinente, resultado da verificação de segurança, correspondência, duplicidade, inconsistências e pendências. Permitir revisar PDF em ambiente autenticado, com acesso específico de conferente. Arquivo desconhecido, matrícula ambígua, competência divergente, duplicidade conflitante, falha de verificação ou ausência de confirmação individual impedem publicação da linha. Registrar correções de mapeamento, evidência mínima e responsável; nenhuma sugestão automática é decisão final.

Separar importador/conferente/publicador conforme política e permissões; prever revisão por segundo responsável em lotes ou casos ambíguos, sem exigir falsa segunda assinatura de uma mesma pessoa. A política da empresa determina quem pode publicar; casos sem correspondência inequívoca jamais passam por atalho. Confirmação explícita do lote e linhas elegíveis, com resumo de quantos serão publicados, retidos ou rejeitados.

Publicação transacional por linha/lote de tamanho limitado, idempotente e segura contra concorrência. Usar hash, escopo, competência, subtipo e referência para identificar repetição e substituição; reimportar o mesmo arquivo não duplica registro, ciência ou aviso. Hash sozinho não é prova de identidade. Se arquivo corrigido substituir holerite publicado, preservar versão anterior em acesso restrito conforme retenção, registrar motivo, revogar disponibilidade anterior e exigir nova ciência se configurada. Não sobrescrever ou apagar silenciosamente. Corrigir publicação indevida com revogação imediata, auditoria, procedimento de incidente e comunicação ao responsável, sem prometer recuperar cópias já acessadas.

Painel por competência com total esperado de colaboradores elegíveis segundo lista confirmada pelo DP, recebidos, em conferência, publicados, rejeitados, pendentes e ciência registrada. Não inferir que empregado sem holerite está sem pagamento; mostrar pendência documental. Reprocessamento não duplica publicação ou notificação. Permitir lote parcial somente com confirmação de linhas válidas e relatório explícito do restante.

### Critério de aceite

Importar lote fictício com vários colaboradores, arquivo repetido, matrícula inexistente, identificação ambígua, documento de outra empresa, competência conflitante e arquivo inválido. Prévia não publica; somente linhas conferidas são liberadas. Demonstrar correção, repetição idempotente, concorrência, lote parcial, substituição de versão e revogação. Cada empregado acessa exclusivamente seu PDF e competência; nenhum arquivo coletivo é entregue. Testar falha entre upload e persistência, recuperação segura e ausência de notificação duplicada.

## 6. Etapa 6.5.3 — Documentos funcionais

### Objetivo

Organizar documentos individuais ao longo do vínculo, sem substituir os sistemas oficiais de emissão.

Categorias configuráveis: contrato de trabalho, aditivos, termos individuais, recibos de férias, informes de rendimentos, declarações, comprovantes e outros documentos autorizados. Definir categoria, finalidade, titularidade, permissão, necessidade de ciência, vigência, referência, retenção e origem. Categorias médicas/saúde, quando estritamente indispensáveis e autorizadas, exigem controle separado e minimização; não coletar CID ou prontuário por padrão. Não publicar documentos confidenciais de RH ao empregado automaticamente; diferenciar visibilidade interna autorizada e compartilhamento individual.

Permitir upload, revisão, publicação, atualização, versionamento, revogação, histórico e busca por metadados autorizados. Não indexar conteúdo textual sensível. Vincular recibos de férias aos eventos 6.4 e documentos de admissão ao 5E por referências estáveis, quando disponíveis, sem duplicar arquivo ou criar segunda fonte de verdade. Se documento de recrutamento for reaproveitado, exigir finalidade e autorização próprias; não copiar currículo, DISC ou parecer automaticamente.

Preparar serviço de categorias/versões/publicação para biblioteca coletiva 6.6, mantendo regras distintas de público-alvo. Não disponibilizar categoria individual em página pública de cultura. Permitir solicitação simples de documento ou correção, encaminhada ao RH autorizado, sem construir central de chamados concorrente ao 6.6. Não gerar assinatura jurídica nem declaração oficial de autenticidade; registrar documento recebido e seu histórico.

### Critério de aceite

Cadastrar contrato e aditivo fictícios, publicar documento individual, vincular recibo de férias, consultar histórico, substituir versão e revogar acesso. Testar categorias com permissões diferentes, restrição de documento médico, ausência de vínculo cross-company, política de retenção e preservação de histórico após desligamento. Demonstrar que arquivos não aparecem na busca ATS, em OCR/IA ou em portal coletivo.

## 7. Etapa 6.5.4 — Autosserviço documental e rotina mensal

### Portal do colaborador

Menu Meus holerites: competência, subtipo, data de publicação, status e download privado. Menu Meus documentos: categorias permitidas, histórico e filtros, identificação de versão vigente e ciência pendente. Interface mobile-first, simples e acessível, com mensagens reais de erro/indisponibilidade. Nenhum documento de colega aparece em listagem, busca, URL, cache ou notificações.

Ciência de recebimento opcional por categoria/política: ação explícita autenticada, vinculada à versão publicada, data/hora e identidade do usuário. Diferenciar disponibilizado, aviso enviado, consultado, baixado e ciência expressa; download ou leitura não equivale a aceite jurídico ou assinatura certificada. Registrar idempotência, versão substituída e eventual necessidade de nova ciência. Não exibir ciência inexistente.

Permitir solicitar segunda via ou informar divergência ao RH por fluxo simples e autorizado, sem expor holerite ou detalhes remuneratórios no corpo do chamado/notificação. Integrar à central 6.6 quando existir. Pós-desligamento: acesso ou entrega restrita a documentos próprios conforme política legalmente validada, com autenticação e autorização; não manter acesso geral à empresa por conveniência.

### Portal empresa e administração RGA

Painel documental com competência, importações, fila de conferência, publicações, pendências, ciência, erros e solicitações. Filtros por empresa autorizada, competência, categoria, vínculo e estado. Consultor RGA vê carteira atribuída e indicadores operacionais conforme permissão, sem acesso salarial automático. Indicadores reais: documentos esperados (lista DP confirmada), recebidos, conferidos, publicados, revogados, ciência e pendências; documentar denominadores e distinguir disponibilização de pagamento. Relatório/exportação com metadados mínimos e acesso restrito; conteúdo em lote somente se necessário, expressamente autorizado e com auditoria. Não anexar holerites em exportação genérica.

### Notificações

Usar Resend e mecanismos existentes para avisar sobre disponibilização, documento corrigido ou pendência, mediante configuração e destinatário verificado. E-mail e WhatsApp contêm mensagem mínima e link para login, sem anexar holerite, CPF, valor salarial, diagnóstico ou URL assinada. Nunca usar endereço de terceiro ou grupo. Envio idempotente por publicação/versão/destinatário, estados de tentativa/entrega confirmados e falhas visíveis; não declarar entrega sem evidência. Reutilizar jobs e tarefas existentes, sem criar scheduler adicional sem justificativa. Não enviar mensagens reais em testes.

### Critério de aceite

Executar jornada mensal completa fictícia em desktop e celular: DP importa, RH confere, publica, sistema registra aviso simulado, empregado acessa e registra ciência, RH acompanha pendências, corrige versão e registra nova ciência quando aplicável. Conferir indicadores com registros reais de teste e revogação de acesso. Testar consulta/download sem login, usuário desativado, ex-colaborador, mudança de empresa, versão substituída, notificações duplicadas e estado vazio. Nenhum botão disponível é inoperante.

## 8. LGPD, segurança e incidentes

Definir responsabilidades de RGA, empresa e DP/contabilidade; bases legais e finalidades conforme legislação aplicável; não pressupor consentimento de recrutamento para gestão documental. Minimizar dados, separar informações de saúde, salário, dependentes e identidade. Revisar regras de retenção por categoria com responsável jurídico/DP; não fixar prazo universal arbitrário. Documentar exportação e encerramento contratual, revogação de acessos, retenção obrigatória, legal hold, eliminação e backups. Evitar uso de documentos em treinamento ou provedor de IA, análises comportamentais ou classificação de empregados.

Auditar logs, caches, métricas, erros, traces, links e integrações para evitar vazamento de arquivos, conteúdo, tokens e metadados sensíveis. Estabelecer procedimento de incidente de publicação indevida: suspender acesso, preservar evidências, identificar escopo e responsáveis, avaliar medidas/notificações aplicáveis com a empresa, corrigir e documentar. Não compartilhar documentos reais para depuração. Não afirmar criptografia, scanner, segurança ou conformidade LGPD que não tenham sido comprovados. Revisar controles de R2/Cloud Run e autenticação, e exigir validação de segurança antes de uso real.

## 9. Testes obrigatórios e integração

PostgreSQL descartável, armazenamento simulado/isolado e PDFs fictícios sem dados pessoais reais. Testar duas empresas no mesmo tenant e outra organização; perfis RGA, RH, DP, gestor, recrutador, colaborador. Testar upload malformado, MIME divergente, limite, falha de scanner e armazenamento, quarentena, integridade, lote, manifesto, duplicidade, correspondência ambígua, arquivo coletivo, publicação parcial, concorrência, retificação, revogação, ciência, notificações, retenção e exportação. Testar IDOR, adulteração de IDs, rotas genéricas StoredFile, links assinados, cache cruzado, acesso direto R2, alteração de vínculo, permissão de remuneração e tentativa de acesso ATS por usuário externo. Regressão de módulos 5 e 6.1–6.4, inclusive currículos privados e consentimentos. Testar desktop e celular, documentar evidências sem PII.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas, ensaio de backup/restore antes de homologação, nunca testar contra Neon real nem usar bucket com documentos reais para testes. Sem envio real, alteração de IAM/DNS/segredos, tornar bucket público ou deploy em produção sem autorização. Coordenar schema, arquivos, auth, navegação, eventos, tarefas e e-mail com agentes paralelos. Registrar dependência de verificação antimalware/armazenamento se não comprovada.

## 10. Entrega e documentação

Quatro etapas/commits rastreáveis:
6.5.1 Arquitetura documental;
6.5.2 Holerites;
6.5.3 Documentos funcionais;
6.5.4 Autosserviço documental.

Criar docs/rga-modulo-6-5-arquitetura.md e docs/rga-modulo-6-5-aceite.md com modelos, matriz de permissões por categoria, fluxos de upload/quarentena/conferência/publicação, contrato de manifesto, regras de correspondência, versionamento, estratégia de armazenamento e retenção, controles comprovados, incidentes, migrações, referências/licenças, testes, evidências e bloqueios. Atualizar plano diretor e matriz de aceite preservando os prompts e as 40 etapas. PR para homolog somente após integração coordenada e testes; não declarar homologação sem evidência da revisão publicada e aceite correspondente.

Resultado esperado: a RGA oferece uma rotina mensal segura de publicação de holerites e documentos, a empresa e o DP administram pendências, os colaboradores acessam seus próprios arquivos e o histórico é preservado. Este módulo deve criar utilidade recorrente sem substituir o sistema contábil. O 6.6 poderá reutilizar a base documental com regras de público-alvo próprias.

Iniciar após conferir as dependências; executar as quatro etapas sequencialmente, registrar bloqueios reais e nunca liberar documentos reais sem isolamento, conferência de destinatários e controles de segurança verificados.
```

### Prompt 6.6 — Cultura, comunicação e atendimento de RH

Prompt oficial para execução após as fundações 6.1–6.5. Marco funcional inicial do RH Digital, condicionado à homologação e ao aceite.

```text
# MISSÃO CODEX — Módulo 6.6 | Cultura, comunicação interna e atendimento de RH

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-6-cultura-comunicacao-atendimento
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md, prompts 6.1–6.5, documentos de arquitetura e aceite efetivamente entregues, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md e prisma/schema.prisma. Conferir PRs e branches concorrentes.

Pré-requisitos: portais, permissões e escopo por empresa do 6.1; quadro funcional, vínculo e hierarquia do 6.2; arquitetura documental privada do 6.5 para biblioteca e anexos. Integrar solicitações e pendências de benefícios, férias e documentos dos módulos 6.3–6.5 quando existirem. Reutilizar tarefas, eventos, notificações e serviços comerciais do módulo 5 conforme autorização. Não duplicar cadastro, autenticação, armazenamento, motor de tarefas ou atendimento já criado. Se uma dependência estiver ausente, documentar e coordenar sua entrega; não publicar recurso inoperante nem usar dados reais em testes.

## 2. Objetivo estratégico e limites

Transformar o portal RGA no canal cotidiano de relacionamento entre colaborador, empresa cliente e consultoria. A empresa mantém sua identidade e políticas institucionais; os colaboradores encontram documentos e orientações atualizados, recebem comunicados e solicitam atendimento; a RGA administra a carteira de clientes, responsabilidades, pendências e prazos.

Este módulo conclui o escopo funcional inicial do RGA RH Digital (6.1–6.6). Não antecipar clima, desempenho, treinamento ou assinatura automatizada (6.7–6.10). Não confundir disponibilidade de software com prestação de serviço ilimitada; horários, categorias, responsáveis e prazos de atendimento devem ser configuráveis conforme contrato. Fidelização por utilidade e qualidade, preservando exportação e encerramento contratual.

## 3. Referências e arquitetura

Estudar:
- https://github.com/horilla/horilla-hr — base/announcement.py, base/cbv/announcement_cbv.py, horilla_api/api_methods/base/announcements.py, documentos e interface de colaborador; verificar caminhos e recursos na revisão fixada.
- https://github.com/glpi-project/glpi — referência de central de atendimento, categorias, atribuição, fila, histórico, SLA, escalonamento, autorizações e entidades. Auditar código e licença dos componentes antes de reutilizar; não presumir compatibilidade ou existência de recurso na edição aberta.
- Código RGA — ClientCompany, HrCompanySettings/HrMembership e HrEmployee ou equivalentes reais, armazenamento 6.5, Task, Event, Resend, políticas de acesso e configuração comercial.

Registrar commits, arquivos efetivamente lidos, licenças, atribuições e decisões. Horilla e GLPI são referências, não dependências obrigatórias. Não instalar Django, PHP, GLPI ou servidor separado. Preservar Next.js, React, TypeScript, Prisma, Neon PostgreSQL, Cloud Run/Cloud Build, R2 privado, Resend e autenticação existente. UI pt-BR, mobile-first, sem dependências pesadas desnecessárias.

## 4. Domínio e segurança transversal

Auditar schema existente e propor modelos equivalentes a HrCompanyCulture/HrCultureVersion, HrPolicy/HrPolicyVersion, HrAudience, HrPublication/HrReadReceipt, HrAnnouncement, HrCalendarEvent, HrServiceCategory, HrServiceRequest, HrServiceMessage, HrServiceAssignment, HrServiceStatusEvent e HrServiceSlaPolicy. Ajustar nomes conforme o código real. Reutilizar versões/arquivos de 6.5 e Task/Event sem criar sistemas duplicados. Não utilizar Contact ou Opportunity do ATS como titular de chamado funcional.

Integridade referencial e escopo por Organization + ClientCompany + vínculo/membership ativo + permissão específica + público-alvo/titularidade. Usuário do cliente não acessa ATS interno. Consultor RGA apenas carteira atribuída e categoria autorizada; gestor apenas equipe e assuntos de sua competência; DP somente dados necessários; colaborador apenas conteúdo destinado a ele e seus próprios chamados. Administrador de empresa não recebe acesso indiscriminado a reclamações confidenciais ou informações de saúde. Definir regras de acesso a cada categoria, negar por padrão, impedir escalada de perfil e associações cruzadas. Aplicar às páginas, ações, APIs, anexos, buscas, notificações, exports, caches, jobs e métricas. Verificar revogação e mudanças de vínculo em cada acesso, mesmo quando a pessoa recebeu aviso anterior.

Separar conteúdo visível ao solicitante, nota interna restrita, evidência documental e metadados de auditoria. Logs sem PII, textos de denúncias, dados de saúde, salário ou tokens. Não enviar conteúdo de documentos, mensagens ou chamados a provedores de IA por padrão. Não usar IA para decidir prioridade de denúncias, sanções, desempenho ou direitos do empregado. Sanitizar conteúdo rico, prevenir XSS e links perigosos, usar upload privado e controles de segurança do 6.5. Não armazenar anexos em links públicos. Aplicar retenção, exportação, legal hold e eliminação conforme finalidade e política validada.

## 5. Etapa 6.6.1 — Identidade organizacional

### Objetivo

Disponibilizar área Nossa empresa em cada portal, gerenciável pelo cliente autorizado e pela RGA, com identidade própria e conteúdo institucional.

Implementar:
- Missão, visão e valores, história, apresentação da empresa e propósito.
- Identidade visual: nome de exibição, logo e cores dentro das configurações seguras existentes; preservar identidade RGA onde pertinente e acessibilidade/contraste.
- Estrutura organizacional e organograma, reutilizando dados e permissões de 6.2; sem segunda hierarquia, sem salários ou informações privadas.
- Canais oficiais de RH, DP, contatos úteis e horários de atendimento por empresa, sem expor números pessoais não autorizados.
- Editor simples, prévia, rascunho, publicação, histórico de versões, autoria e data de vigência; permitir correção sem apagar conteúdo histórico.
- Portal do colaborador com apresentação publicada e conteúdo autorizado, sem telas genéricas vazias.

Separar configurações institucionais da administração de acesso e contrato. Não permitir que cliente altere identidade de outra empresa nem remova identificação necessária do serviço. Permitir à RGA ajudar na elaboração de conteúdo, mas exigir publicação por responsável autorizado; não inventar missão ou política como se aprovada pela empresa.

### Critério de aceite

Em duas empresas fictícias no mesmo tenant, criar missões, valores, logos e contatos distintos, pré-visualizar, publicar e revisar conteúdo. Colaborador visualiza somente sua empresa; gestor não acessa organograma ou dados fora do escopo. Rascunhos não aparecem no portal. Testar mobile, acessibilidade e acesso cruzado por ID/API.

## 6. Etapa 6.6.2 — Biblioteca corporativa

### Objetivo

Centralizar políticas e documentos institucionais, garantindo que cada colaborador encontre a versão vigente e que a empresa acompanhe confirmações de leitura.

Categorias sugeridas configuráveis: manual do colaborador, código de ética, regulamento interno, políticas de benefícios, segurança da informação, procedimentos, orientações de integração, normas e outros documentos aprovados. Utilizar armazenamento privado, validação de arquivos, quarentena e versionamento do 6.5; não duplicar objetos nem reaproveitar autorização individual como autorização coletiva. Documentos pessoais, holerites, atestados e contratos individuais não podem ser publicados em biblioteca geral.

Definir título, categoria, resumo, versão, arquivo ou conteúdo, público-alvo, responsável, início/fim de vigência, data de publicação, necessidade de ciência, prazo de leitura quando aplicável e estado. Permitir rascunho, revisão, publicação, substituição, arquivamento e revogação; preservar versão anteriormente vigente. Definir claramente audiência (empresa, unidade, departamento, cargo ou grupo autorizado), verificar elegibilidade em cada acesso e registrar snapshot de destinatários quando necessário para controle de ciência. Novos empregados, transferências e desligamentos devem seguir política explícita, sem redefinir silenciosamente histórico ou acesso.

Portal do colaborador: biblioteca pesquisável por título/categoria, versão vigente, data, download privado e confirmação de leitura explícita quando exigida. Registrar ciência por usuário/vínculo e versão, data/hora e autoria autenticada, idempotente. Distinguir publicado, aviso enviado, visualizado e ciência expressa. Ciência não significa compreensão comprovada, concordância contratual ou assinatura eletrônica certificada. Nova versão pode exigir nova ciência, conforme política. Não punir automaticamente colaborador por ausência de leitura; oferecer lembrete e acompanhamento humano.

Painel RH/RGA: públicos elegíveis, confirmações, pendências, prazos e histórico; métricas com denominador verificável. Exportação mínima e autorizada da ciência, sem anexar documentos individuais. Reutilizar fluxos de admissão 5E e onboarding 6.2 para indicar manuais de integração, sem duplicar registros.

### Critério de aceite

Publicar manual geral e política de departamento em empresas fictícias; revisar versão, testar ciência e lembrete simulado, incluir novo empregado e transferir outro. Confirmar que colaboradores fora do público não acessam mesmo por URL e que revogação impede novos downloads. Conferir histórico e denominadores; tentativa de compartilhar holerite na biblioteca deve ser negada.

## 7. Etapa 6.6.3 — Comunicação interna

### Objetivo

Criar mural de comunicados e calendário corporativo com segmentação, programação e acompanhamento de entrega.

Implementar comunicados, avisos, campanhas internas, orientações e eventos com título, conteúdo sanitizado, categoria, prioridade informativa, autor, empresa, público-alvo, início/fim de publicação, anexos autorizados, opção de destaque e ciência quando necessária. Estados: rascunho, programado, publicado, encerrado/revogado. Publicação e programação somente por perfil autorizado. Datas civis e horários no fuso da empresa (America/Sao_Paulo como padrão), testar virada de dia e reprocessamento.

Segmentar por empresa, unidade, departamento, cargo ou lista de colaboradores autorizados. Prévia e contagem de destinatários antes de publicar; nunca inferir e-mails ou incluir pessoas de outra empresa. Definir comportamento para mudança de lotação, novo colaborador, suspensão de conta e retirada do público. Notificações não ampliam autorização. Publicações importantes podem exigir confirmação explícita, sem tratar entrega de e-mail como leitura.

Portal colaborador: mural com comunicados vigentes, calendário, avisos recentes, histórico autorizado e indicação de não lido. Calendário corporativo pode integrar datas institucionais, treinamentos quando 6.9 existir e indisponibilidades coletivas mínimas permitidas pelo 6.4. Não expor detalhes de afastamentos ou dados privados. Aniversários e informações pessoais somente se finalidade, transparência e política autorizarem; não divulgar idade ou data de nascimento completa por padrão.

Reutilizar Resend, tarefas, eventos e jobs existentes. Priorizar notificação interna; e-mail/WhatsApp opcionais, destinatário verificado e política da empresa. Sem anexos sensíveis, links privados permanentes ou lista de destinatários exposta. WhatsApp manual ou provedor autorizado existente; não afirmar integração automática não configurada. Dedupe por publicação/versão/destinatário/canal, retries controlados, falhas visíveis e estados distintos de tentativa, envio aceito e entrega quando comprovada. Respeitar preferências de comunicação e finalidade; não transformar avisos funcionais em marketing.

### Critério de aceite

Criar comunicado geral, aviso segmentado, publicação programada e evento corporativo em empresas fictícias. Conferir público, publicação no horário, leitura, encerramento, revogação e repetição do job sem duplicidade. Testar mudança de lotação, conta desativada, ausência de configuração Resend, tentativa de XSS, anexo inválido e acesso cruzado. Desktop e celular. Nenhuma mensagem real em testes.

## 8. Etapa 6.6.4 — Central de atendimento de RH

### Objetivo

Entregar a fila operacional que permite à RGA prestar RH terceirizado continuamente, com responsabilidade, prazos, histórico e indicadores úteis para reuniões mensais com clientes.

### Categorias e abertura

Configurar categorias por empresa e contrato: dúvidas de benefícios, férias, holerites, documentos, alterações cadastrais, orientações administrativas e outros assuntos autorizados. Definir descrição, campos mínimos, responsável/fila, prioridade padrão, horário de serviço, prazo de primeira resposta e resolução, permissões e canal de encaminhamento. Reutilizar solicitações simples dos módulos 6.3–6.5, preservando origem, autoria e links seguros, evitando duplicação de chamados.

Colaborador abre chamado pelo portal, escolhe categoria, descreve necessidade, adiciona anexo privado quando indispensável, recebe protocolo, acompanha situação, troca mensagens e confirma resolução ou solicita reabertura. Não exigir exposição de diagnóstico, salário ou documento pessoal no texto livre. RH pode abrir em nome do colaborador com autoria e justificativa explícitas. Protocolo por empresa, sem servir como credencial de acesso. Se a categoria exigir canal externo especializado, orientar claramente e registrar somente encaminhamento permitido.

Assuntos confidenciais (assédio, discriminação, conflitos graves, saúde, denúncias) exigem fila e perfis estritamente autorizados, sem visibilidade automática para gestor ou pessoa mencionada. Não apresentar chamado comum como canal de denúncia anônimo ou protegido se essas garantias não estiverem implementadas e verificadas; informar canais oficiais aplicáveis. Não criar promessa de anonimato falsa. Não tratar emergência como chamado rotineiro nem prometer atendimento 24h sem contrato.

### Triagem e atendimento

Estados sugeridos: aberto, em triagem, atribuído, em atendimento, aguardando colaborador, aguardando terceiro/DP, resolvido, encerrado, cancelado, reaberto. Definir transições, autoridade, histórico e motivo. Responsável RGA/cliente/DP conforme categoria e empresa; encaminhamento somente a perfil autorizado, com mínimo de dados. Permitir atribuição, reatribuição, prioridade manual justificada, resposta pública ao solicitante, nota interna restrita, anexos e referências às operações de origem. Não mostrar notas internas ao colaborador nem enviar dados a pessoas não autorizadas. Atualizar estado e evento auditável atomicamente; tratar concorrência, mensagens duplicadas e reabertura.

Ações que mudam salário, benefício, férias ou documento devem ocorrer nos serviços de domínio correspondentes, mediante autorização e aprovação; resolver chamado não executa mudança funcional silenciosa. Linkar operação e resultado, sem criar segunda fonte de verdade. Não permitir exclusão de histórico por conveniência; correção e retenção conforme política.

### SLA e operação da consultoria

Configurar por empresa, categoria e contrato: horário de atendimento, fuso, dias úteis/calendário, primeira resposta, resolução, regras de pausa, escalonamento e responsável substituto. Prazos operacionais são metas do serviço, não prazos legais automaticamente calculados. Registrar versão da política aplicada ao chamado. Diferenciar tempo total, tempo útil, pausas autorizadas e vencimento. Testar abertura fora do horário, feriados, retomada, reabertura, alteração de prioridade e concorrência. Não pausar SLA automaticamente para melhorar indicador; registrar motivo e autorização. Se não houver SLA contratado/configurado, exibir sem meta definida, sem inventar prazo.

Painel RGA com carteira atribuída, fila por empresa/categoria/responsável, prioridade, atrasos, primeira resposta, pendências e encaminhamentos ao DP. Usar Central de Tarefas para atividades de atendimento quando necessário, preservando autorização e vínculo idempotente. Lembretes e escalonamentos por jobs existentes, sem notificações duplicadas ou detalhes confidenciais. Não criar contas a receber por chamado nem cobrança automática; preparar medição de uso e horas para 6.10, distinguindo tempo registrado, tempo útil do SLA e horas faturáveis.

Relatório mensal por empresa: chamados abertos/resolvidos/pendentes, tempo de resposta e resolução com definição de métricas, categorias, cumprimento de metas, ações executadas, pendências e recomendações de acompanhamento. Dados agregados e acesso por finalidade; evitar reidentificação de temas confidenciais por grupos pequenos. Permitir exportação autorizada com dados mínimos. Não usar chamados individuais como ranking disciplinar ou avaliação automática de desempenho. Pesquisa opcional de satisfação pós-atendimento simples, sem substituir o motor de clima do 6.7.

### Critério de aceite

Executar jornada fictícia de chamado de holerite ou benefício: abertura pelo colaborador em celular, atribuição ao consultor RGA, encaminhamento autorizado ao DP, resposta, resolução, ciência do solicitante e reabertura. Conferir histórico, SLA em dias úteis, pausas, escalonamento simulado, relatório mensal e integração com tarefa/domínio original. Testar notas internas, assunto confidencial, tentativa de acesso por gestor mencionado, outro colaborador, empresa diferente e perfil comercial. Reprocessamento não duplica mensagens, tarefas, avisos ou protocolo. Nenhum botão morto.

## 9. Interface e aceite do primeiro produto comercial

Administração RGA: Gestão de RH > Cultura e comunicação / Atendimento, carteira e fila central, filtros por empresa, consultor, categoria, estado, período e prazo. Portal empresa: Nossa empresa, Biblioteca, Comunicados, Calendário e Atendimento RH conforme permissões. Portal colaborador: Nossa empresa, Manuais e políticas, Comunicados e Fale com RH. Exibir somente módulos efetivamente habilitados. Estados vazios com orientação e ação autorizada; sem indicadores fictícios. Mobile-first, acessibilidade e feedback de sucesso confirmado pelo backend.

Após 6.6, avaliar readiness do RH Digital: habilitação da empresa, colaboradores, benefícios, férias, holerites, biblioteca, comunicação e atendimento. Executar jornada com duas empresas fictícias e verificar capacidade operacional da RGA, exportação, contrato e responsabilidades. Não declarar produto comercial pronto apenas porque 6.6 compila; módulos 6.1–6.5, segurança documental, aceites de uso real, configuração de e-mail/armazenamento, processos DP e suporte precisam estar efetivamente validados. Comercialização inicial pode utilizar contratos do 5D; gestão automatizada de planos fica no 6.10. Não ativar cliente real sem autorização.

## 10. Testes, segurança e entrega

PostgreSQL descartável, arquivos inofensivos e armazenamento isolado, duas empresas no mesmo tenant e segunda organização. Testar perfis RGA, cliente, gestor, DP, colaborador e usuário ATS sem permissão RH. Testar cultura/versionamento, biblioteca, público-alvo, ciência, publicação programada, segmentação, deduplicação, transferência/desligamento, sanitização, anexos, solicitações, notas privadas, confidencialidade, atribuição, SLA, concorrência, reabertura, exportação e relatório. IDOR, escalada de privilégio, alteração de IDs, cache cruzado, download, APIs, jobs e notificações. Regressão dos módulos 5 e 6.1–6.5. Desktop e celular. Não usar dados pessoais ou mensagens reais; não expor PII nas evidências.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas, avaliar backup/restore antes de homologação; nunca testar contra Neon real. Não alterar IAM, DNS, segredos, R2 público ou produção sem aprovação. Coordenar schema, auth, navegação, arquivos, tarefas, jobs, eventos e Resend com agentes paralelos.

Quatro etapas/commits rastreáveis:
6.6.1 Identidade organizacional;
6.6.2 Biblioteca corporativa;
6.6.3 Comunicação interna;
6.6.4 Central de atendimento.

Criar docs/rga-modulo-6-6-arquitetura.md e docs/rga-modulo-6-6-aceite.md com modelos, matriz de permissões, fluxos, público-alvo, políticas de ciência, regras de atendimento e SLA, métricas, integrações, migrações, licenças, resultados de testes, evidências e bloqueios. Registrar readiness do RH Digital e pendências para piloto real. Atualizar plano diretor e matriz de aceite preservando prompts e 40 etapas. PR para homolog após integração coordenada e testes. Não marcar aceite operacional sem evidência da revisão publicada e aprovação correspondente.

Resultado esperado: cada empresa dispõe de espaço institucional próprio e biblioteca atualizada, colaboradores recebem comunicados e encontram atendimento, a RGA administra solicitações e prazos e produz relatório mensal de serviços. O portal torna-se ferramenta cotidiana de RH, criando utilidade recorrente e base comercial para expansão futura.

Iniciar após conferir dependências; executar as quatro etapas sequencialmente. Registrar bloqueios reais sem atalhos de segurança, promessas de serviço não contratado ou funcionalidades inoperantes.
```

### Prompt 6.7 — Clima organizacional e engajamento

Prompt oficial para execução após as fundações do RH Digital, com proteção de anonimato e acompanhamento de melhorias.

```text
# MISSÃO CODEX — Módulo 6.7 | Clima organizacional e engajamento

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-7-clima-engajamento
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md, prompts 6.1–6.6, documentos de arquitetura e aceite efetivamente entregues, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md e prisma/schema.prisma. Conferir PRs e branches concorrentes.

Pré-requisitos: autorização e portais do 6.1; vínculos e estrutura organizacional do 6.2; comunicação e tarefas/atendimento do 6.6 quando disponíveis. Reutilizar serviços existentes de notificação, tarefas, eventos, auditoria e relatórios. Não duplicar cadastros de colaboradores, autenticação, questionários já compatíveis ou motor de tarefas. Não presumir que módulos planejados estejam entregues. Se houver dependência ausente, registrar e coordenar; não enfraquecer a segregação para contorná-la. Preservar módulo 5 e serviços do RH Digital.

## 2. Objetivo estratégico e limites

Permitir à RGA vender diagnóstico organizacional e acompanhamento recorrente de melhorias, e não somente um formulário de satisfação. Cada empresa poderá realizar pesquisas de clima, engajamento, satisfação interna, integração, percepção de benefícios e eNPS, com comparativos de ciclos, relatório gerencial e plano de ação. A RGA acompanha resultados agregados, pactua melhorias com os gestores e verifica sua execução em ciclos posteriores.

A participação deve ser transparente e respeitar privacidade e finalidade. Não construir sistema de vigilância, pontuação individual de lealdade, diagnóstico psicológico, ranking de empregados, identificação de críticos ou decisões disciplinares automáticas. Não vincular resultado individual de clima a DISC, parecer, remuneração, promoção, desligamento ou seleção. Avaliação de desempenho pertence ao 6.8 e terá finalidade própria. Não antecipar treinamento, People Analytics amplo ou assinatura automatizada (6.9–6.10).

## 3. Referências técnicas e licenciamento

Referência principal: https://github.com/formbricks/formbricks — núcleo aberto, exclusivamente. Estudar construtor de pesquisas, tipos de questão, regras de exibição, versões/publicação, pesquisas por link, validação, estatísticas e testes (por exemplo, apps/web/lib/survey e rotas de respostas; confirmar caminhos na revisão fixada). Auditar licença de cada componente, excluir código Enterprise e não copiar marca, recursos comerciais ou módulos sujeitos a licença separada. Registrar commits consultados, arquivos realmente lidos, licenças, atribuições e decisões. Não instalar toda a infraestrutura Formbricks nem assumir que o código aberto fornece anonimato robusto sem teste.

Preservar Next.js, React, TypeScript, Prisma, Neon PostgreSQL, Cloud Run/Cloud Build, R2 privado, Resend e autenticação 6.1. Motor determinístico de questionários e métricas, sem IA necessária. Interface pt-BR, mobile-first, acessível. Priorizar aplicação de pesquisa simples e rápida pelo celular e integração nativa ao portal RGA.

## 4. Arquitetura e privacidade transversal

Auditar schema existente antes de propor modelos equivalentes a HrSurveyTemplate, HrSurveyVersion, HrSurveyQuestion/Option, HrSurveyCampaign, HrSurveyAudienceSnapshot, HrSurveyParticipation/Eligibility, HrSurveyAnonymousResponse, HrSurveyIdentifiedResponse, HrSurveyReportSnapshot e HrSurveyActionPlan/Item. Nomes adaptáveis. Separar logicamente e tecnicamente elegibilidade/convites, respostas anônimas, respostas identificadas e relatórios. Cada objeto tem escopo de organização e empresa; integridade referencial impede relações cruzadas. Respostas não podem aparecer no ATS, em busca global, perfil funcional, central DISC ou relatórios de desempenho.

Autorização no servidor: orgId + clientCompanyId + membership ativo + permissão e escopo da campanha/relatório, em páginas, ações, APIs, downloads, cache, jobs, métricas e exports. RGA administra carteira autorizada; RH cliente configura e consulta resultados conforme política; gestores recebem exclusivamente agregados permitidos de seu escopo; colaborador participa e consulta apenas o que estiver expressamente publicado. DP, comercial, recrutador ou administrador genérico não recebem respostas individuais automaticamente.

Definir dois modos claramente distintos e imutáveis após publicação: anônimo e identificado. Não misturar modelos ou oferecer mudança retroativa de modo. No modo identificado, informar previamente quem terá acesso, finalidade e retenção; limitar respostas individuais aos perfis estritamente autorizados. Não habilitar modo identificado para clima geral por padrão.

Anonimato: não prometer anonimato se a arquitetura apenas oculta nomes ou usa pseudônimos reversíveis. No modo anônimo, não persistir userId, employeeId, e-mail, matrícula, vínculo individual, IP, fingerprint, identificador de convite ou outro identificador correlacionável junto à resposta. Separar elegibilidade de coleta por credencial aleatória descartável ou protocolo que permita controle de duplicidade sem mapeamento identidade-resposta. Hash de ID de empregado não é anonimato. Auditar o modelo de ameaças (incluindo administradores, logs de proxy, telemetria, backups, banco, tempos e cruzamento de dados). Se o fluxo de emissão/resgate permitir reconstrução do vínculo, usar mecanismo de credencial não vinculável adequadamente revisado ou classificar honestamente como confidencial/pseudonimizado e bloquear lançamento como anônimo até comprovação. Não inventar criptografia própria sem revisão especializada.

Participação e lembretes anônimos: preferir contagem agregada e lembrete geral; não exibir quem respondeu, horário individual ou estado de conclusão ao gestor/RH. Se houver controle de emissão de convite, separar de respostas e de confirmação individual, impedir correlação por sequência ou horário preciso. Consumir credencial atomicamente, preservar unicidade sem permitir reidentificação; proteger contra replay, CSRF, bots, abuso e falsificação, sem registrar identificadores sensíveis. Não armazenar dados de rastreamento publicitário, analytics individual ou pixels nas páginas de resposta. Configurar logs e traces para não capturar tokens, conteúdo, IP ou dados que permitam correlação; se controles de infraestrutura ainda não estiverem comprovados, tratar anonimato como bloqueado.

Dados demográficos devem ser mínimos e opcionais quando cabível; não coletar dados sensíveis ou atributos que individualizem empregados por padrão. Não permitir que segmentos pequenos, combinações de atributos, comparação de filtros, séries temporais ou texto livre revelem autores. Comentários livres podem conter autodeclaração ou identificação de terceiros; avisar antes da resposta e aplicar revisão de privacidade antes de divulgação. Nenhuma resposta ou texto pessoal é enviado a IA externa por padrão.

## 5. Etapa 6.7.1 — Motor de pesquisas e modelos

### Objetivo

Criar editor nativo de pesquisas e biblioteca de modelos reutilizáveis por empresa e pela RGA, com instrumentos versionados e validação funcional.

Tipos iniciais:
- Escala Likert configurável (ex.: 1 a 5, com rótulos de extremos e direção explícita);
- Escala numérica 0 a 10 para eNPS;
- Escolha única e múltipla;
- Sim/não;
- Campo aberto opcional, com limite e orientação de privacidade;
- Seções ou dimensões, como comunicação, liderança, reconhecimento, condições de trabalho e desenvolvimento.

Incluir modelos iniciais editáveis de clima organizacional, pesquisa pulse curta, satisfação com RH/benefícios e eNPS. Registrar autoria e deixar claro que são instrumentos gerenciais configuráveis, não testes psicológicos validados. Não afirmar validade psicométrica sem evidência. Permitir copiar modelo da RGA para empresa sem alterar outros clientes. Não copiar respostas ou dados pessoais entre empresas.

Editor: título, objetivo, instruções, público pretendido, estimativa de duração, questões obrigatórias/opcionais, opções, ordem, dimensões, escala, tratamento de não se aplica e, se necessário, perguntas invertidas explicitamente configuradas. Prévia mobile, validação de perguntas e opções, rascunho, revisão, publicação e versionamento. Lógica condicional simples apenas se completamente validada e testada (sem ciclos e sem exigir questão invisível). Não alterar pergunta, peso, escala ou regra de uma versão já utilizada; criar nova versão. Preservar identificadores estáveis e referência de equivalência para comparativos, sem comparar instrumentos incompatíveis.

Documentar fórmulas e critérios antes da campanha. Não gerar um índice geral de clima por média arbitrária de escalas distintas; definir dimensões, ponderação, direção e dados ausentes. Resposta não se aplica ou questão omitida não vale zero. Não impor obrigatoriedade de comentários pessoais ou de identificação.

### Critério de aceite

Criar e editar modelo fictício com cinco tipos de questão, pré-visualizar, validar, publicar e copiar para outra empresa autorizada sem copiar respostas. Testar escala invertida, não se aplica, campos inválidos, versionamento e acesso cruzado. Demonstrar que edição posterior não altera versão publicada. Nenhum botão inoperante.

## 6. Etapa 6.7.2 — Campanhas, aplicação e participação

### Objetivo

Permitir à RGA e ao RH cliente criar, publicar e encerrar campanhas com público definido, período de coleta, participação e proteção de identidade.

Campanha: empresa, versão do questionário, objetivo, modo anônimo ou identificado, público elegível, período de abertura/fechamento, fuso, regras de participação, política de privacidade, responsável, lembretes e critérios mínimos de divulgação. Estados sugeridos: rascunho, programada, aberta, encerrada, arquivada/cancelada. Datas de campanha coerentes, operações transacionais e idempotentes. Não reabrir silenciosamente; extensão documentada e comunicada. Alterações de modo, versão ou público após início exigem nova campanha ou regra de retificação explícita.

Público por empresa, unidade, departamento, cargo ou vínculo autorizado; snapshot da elegibilidade no lançamento e regras transparentes para admissões, transferências e desligamentos. Segmentação utilizada para relatórios deve ser limitada e compatível com anonimato. Não associar snapshot individual à resposta anônima. Evitar recortes que permitam identificar pessoa; quando necessário, usar categorias amplas previamente aprovadas e coletadas sem vínculo identificável.

Portal colaborador: pesquisas disponíveis, objetivo, tempo estimado, voluntariedade ou regime aplicável informado, privacidade, quem verá o resultado e prazo. Participação mobile-first, navegação acessível, validação no servidor, progresso e confirmação de recebimento. Se pesquisa anônima não permitir retomada segura, informar e evitar associar rascunho à conta; não usar armazenamento persistente que reidentifique. Links/credenciais expiram, não contêm PII e não são prova de autorização a outras rotas. Não exigir autenticação identificável na submissão anônima se ela comprometer a garantia anunciada.

Convites e lembretes via portal e Resend existente, com público autorizado e destinatários conferidos. Não divulgar respostas no conteúdo, enviar links a grupos indevidos ou identificar quem não respondeu em campanha anônima. Reutilizar jobs, deduplicar por campanha/canal e registrar falhas sem tokens ou conteúdo. Não enviar mensagens reais em testes. Proteger contra respostas fora da janela, duplicadas e tentativas de outra empresa. Não associar participação ou recusa a avaliação de empregado.

### Critério de aceite

Criar campanha identificada e anônima em empresas fictícias, publicar, responder pelo celular, encerrar e testar credenciais expiradas/reutilizadas, tentativa cross-company, concorrência e lembretes simulados. Inspecionar schema, tráfego, logs, traces, exports e fluxo de emissão/resgate: comprovar que respostas anônimas não podem ser ligadas a identidade pelo fluxo implementado; se não comprovado, bloquear esse modo e documentar pendência. Validar transparência do modo identificado e segregação de permissões. Não divulgar resultados em tempo real que permitam inferir uma resposta.

## 7. Etapa 6.7.3 — Relatórios, indicadores e comparativos

### Objetivo

Entregar diagnóstico organizacional confiável, sem transformar relatórios agregados em mecanismo de reidentificação.

Relatórios por campanha encerrada e liberada após revisão: participação agregada, distribuição de respostas, médias por pergunta/dimensão, proporção favorável/neutra/desfavorável quando definida, satisfação, eNPS, comparativo histórico de instrumentos equivalentes e principais temas revisados. Exibir total elegível, total de respostas válidas, denominador efetivo por métrica, omissões/não se aplica e data/versão. Diferenciar contagem de participações de número de pessoas quando aplicável. Não afirmar causalidade nem representatividade universal; alertar para baixa participação ou amostra limitada.

eNPS: escala 0–10, detratores 0–6, passivos 7–8, promotores 9–10. eNPS = percentual de promotores menos percentual de detratores entre respostas válidas da pergunta, faixa -100 a +100. Respostas ausentes/não aplicáveis não entram no denominador. Se não houver respostas válidas, exibir indisponível, não zero. Testar extremos, arredondamento e amostras mistas.

Satisfação/Likert: cálculo explícito por escala, direção, critérios favoráveis e denominador. Se converter para escala 0–100, documentar normalização e não chamar automaticamente de percentual de pessoas satisfeitas. Comparativos somente entre perguntas, escala, população e período comparáveis; mostrar alterações metodológicas e não fabricar tendências. Não divulgar respostas individuais nem gráfico que permita inferir dados de grupos pequenos.

Proteção de agregados: estabelecer limiar mínimo conservador de divulgação (por exemplo, 5 respostas válidas como piso inicial proposto, sujeito a revisão de risco; elevar quando necessário). Não permitir configuração abaixo do mínimo aprovado. Aplicar também denominadores, células, subgrupos, filtros combinados, cruzamentos, recortes por equipe e comparação de períodos. Suprimir recortes complementares quando total e outros grupos permitem deduzir o grupo omitido; impedir ataques de diferenciação e consultas repetidas. Preferir conjunto restrito de agregados pré-calculados e revisados, sem drill-down arbitrário em campanhas anônimas. Limiar isolado não garante anonimato; testar casos de alta concentração, equipes pequenas, cruzamento de filtros, exportação e textos livres. Empresas muito pequenas podem receber apenas diagnóstico coletivo quando seguro; caso contrário, exibir amostra insuficiente e propor abordagem voluntária alternativa sem falsa promessa de anonimato.

Comentários abertos: armazenar com acesso restrito e finalidade, sem autor em modo anônimo. Não publicar citações brutas por padrão; revisão humana autorizada para retirar detalhes identificáveis e consolidar temas sem inventar conclusões. Não exibir frequência de tema quando ela identificar respondente. Não usar LLM externo para resumir conteúdo de empregado. Não disponibilizar exportação de respostas brutas anônimas, IDs, horários ou tokens para clientes, gestores ou usuários comuns. Exportar apenas agregados submetidos aos mesmos controles, relatório PDF/CSV acessível e sem metadados pessoais. Usar armazenamento privado do 6.5 se persistir relatório. Proteger CSV contra fórmula e downloads contra acesso cruzado.

### Critério de aceite

Usar dados sintéticos com distribuição conhecida para validar eNPS (-100, 0, +100 e valores intermediários), satisfação, questões invertidas, faltantes, dimensões e comparativos. Demonstrar supressão de grupo pequeno, complemento, filtros combinados, comparação de períodos e exportação. Não divulgar texto identificável ou respostas individuais. Testar relatório de campanha sem respostas, baixa adesão e escala alterada. Conferir totais com fixtures e autorização de cada perfil.

## 8. Etapa 6.7.4 — Planos de ação e rotina da consultoria

### Objetivo

Converter diagnóstico agregado em ações de melhoria e acompanhamento recorrente, com evidências para reuniões de RH da empresa cliente.

Criar plano de ação vinculado à campanha encerrada, dimensão ou achado agregado permitido. Campos: problema observado, objetivo, ação proposta, prioridade, responsável autorizado, prazo, indicador de acompanhamento, situação, dependências, evidência, comentários de execução e data de conclusão. Estados sugeridos: proposta, aprovada, em execução, impedida, concluída, cancelada; transições e alterações auditadas. Não vincular plano de ação a autor de comentário anônimo. Não criar ação disciplinar contra indivíduo com base em pesquisa.

Reutilizar Central de Tarefas e eventos existentes, com referência estável e sincronização idempotente. Não criar motor paralelo nem duplicar tarefa quando plano for revisado. Definir fonte de verdade e regras de cancelamento/reabertura. Permitir responsável RGA e empresa, acompanhamento de prazo e lembretes, relatório de ações vencidas e concluídas. Evidências documentais devem seguir 6.5, sem anexar respostas brutas ou informações de saúde.

Painel da consultoria: carteira autorizada, pesquisas programadas, campanhas em andamento, resultados liberados, reuniões de devolutiva, planos pendentes, responsáveis e próximos ciclos. Relatório gerencial por empresa com contexto, metodologia, resultados permitidos, pontos fortes, oportunidades, ações e responsáveis; revisão e aprovação humana antes do compartilhamento. Não inventar diagnóstico por IA. Permitir registrar reunião, decisão, alteração de prazo e conclusão com evidências. Planejar próxima pesquisa trimestral/semestral ou pulse conforme contrato, sem disparar automaticamente sem configuração e autorização. Comparar evolução de indicadores agregados e progresso, evitando confundir conclusão de ação com impacto comprovado.

Portal colaborador: devolutiva opcional de resultados agregados autorizados, ações institucionais e comunicação de melhorias por meio do 6.6. Não expor respostas individuais, notas internas, grupos pequenos ou informações de terceiros. Cliente pode receber relatório periódico e acompanhar plano; RGA demonstra serviço prestado para renovação. Preparar métricas agregadas para People Analytics 6.9 e serviços contratados 6.10, sem faturamento automático.

### Critério de aceite

Encerrar pesquisa fictícia, gerar relatório agregado permitido, registrar reunião de devolutiva, criar ações, atribuir responsáveis, gerar tarefa idempotente, atualizar prazo, concluir com evidência e planejar novo ciclo. Demonstrar comparativo seguro com campanha posterior e relatório de acompanhamento. Negar acesso cross-company, exportação bruta e vinculação de ação à identidade de respondente. Todos os fluxos funcionam pela interface desktop e celular.

## 9. Interfaces e produto

Administração RGA: Gestão de RH > Clima e engajamento, biblioteca de modelos, campanhas por empresa, relatórios, planos de ação e carteira. Portal empresa: pesquisas, calendário de ciclos, resultados autorizados, planos de ação. Portal colaborador: Pesquisas, participação, explicação clara de privacidade e devolutivas autorizadas. Gestor recebe somente agregados seguros de seu escopo; não possui lista de respondentes em modo anônimo. Estado vazio com ação autorizada, carregamento, erros e confirmação real do backend. Não oferecer menus ou botões que ainda não funcionam.

Produto comercial: diagnóstico inicial, ciclos periódicos e reunião de devolutiva, acompanhamento das ações como serviço recorrente. Configurar frequência e escopo segundo contrato vigente, sem presumir serviço ilimitado, preços ou quantidade de pesquisas. Preparar integração com 6.10 sem duplicar comercial/financeiro.

## 10. LGPD, segurança e governança

Definir finalidades, responsabilidades RGA/cliente, base legal aplicável, transparência, retenção, eliminação e tratamento de solicitações de titulares; consentimento de recrutamento não cobre pesquisa de clima. Relação de trabalho exige cuidado com voluntariedade e assimetria de poder. Não retaliar participantes ou não participantes, nem classificar pessoas por opinião. Não prometer anonimato absoluto se riscos residuais existirem; comunicar limitações com clareza. Diferenciar anonimização efetiva de confidencialidade e pseudonimização. Dados anônimos não devem ser posteriormente reidentificados para cumprir pedidos de acesso; definir procedimentos para respostas identificadas e registros de elegibilidade separadamente.

Não registrar IP/tokens/identificadores correlacionáveis em logs de coleta anônima. Revisar configurações de observabilidade, proxy e backup; tratar risco não resolvido como bloqueio de lançamento. Proteger dados em trânsito e repouso mediante controles comprovados; não afirmar certificação ou conformidade legal automática. Retenção de respostas e relatórios conforme finalidade e política validada, com expurgo auditado e backups. Não usar dados reais em ambientes de teste ou depuração. Não enviar respostas, comentários ou informações pessoais a IA externa. Não transformar pesquisa em denúncia anônima sem garantias próprias; orientar canais adequados quando houver relato sensível.

## 11. Testes, integração e entrega

PostgreSQL descartável e dados sintéticos, duas empresas no mesmo tenant e segunda organização, perfis RGA, cliente, gestor, colaborador e usuários ATS/DP sem permissão. Testar tipos de pergunta, validação, versões, lógica condicional, público, janela, token, repetição, concorrência, anonimato e modo identificado, notificações, eNPS, escalas, dados faltantes, supressão e ataques de diferenciação, exportação, planos de ação e tarefas. Testes de IDOR, escalada, cache cruzado, XSS, injeção, API, logs e metadados. Revisão explícita do modelo de ameaças de anonimato e testes negativos de correlação, sem alegar prova absoluta de segurança. Regressão do ATS e 6.1–6.6. Desktop e celular. Evidências sem dados reais; nenhum envio real.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas; avaliar backup/restore antes da homologação. Não testar contra Neon real, alterar IAM, DNS, segredos, armazenamento público ou fazer deploy em produção sem autorização. Coordenar schema, autenticação, navegação, tarefas, jobs, relatórios e Resend com agentes paralelos.

Quatro etapas/commits rastreáveis:
6.7.1 Motor de pesquisas;
6.7.2 Aplicação;
6.7.3 Relatórios;
6.7.4 Planos de ação.

Criar docs/rga-modulo-6-7-arquitetura.md e docs/rga-modulo-6-7-aceite.md com modelos, permissões, protocolo de participação, modelo de ameaças, limites do anonimato, regras de supressão, fórmulas e denominadores, metodologia, integrações, referências/licenças, migrações, testes, evidências, bloqueios e riscos residuais. Atualizar plano diretor e matriz de aceite preservando todos os prompts e as 40 etapas. PR para homolog após integração coordenada e testes. Não marcar etapa homologada sem evidência na revisão publicada e aceite correspondente; não habilitar campanhas reais anônimas antes de comprovar os controles.

Resultado esperado: a RGA aplica pesquisas de clima com segurança, entrega diagnóstico gerencial e acompanha ações de melhoria por empresa em ciclos sucessivos, ampliando o valor da consultoria recorrente. Os colaboradores podem participar com transparência e proteção de privacidade; a empresa recebe informações úteis sem transformar a pesquisa em vigilância individual.

Iniciar após verificar dependências, avançar pelas quatro etapas e registrar bloqueios reais sem atalhos de segurança, métricas inventadas ou funcionalidades inoperantes.
```

### Prompt 6.8 — Desempenho e desenvolvimento profissional

Prompt oficial para execução integrada à admissão 5E, à Central DISC e aos módulos anteriores de RH, com controle metodológico e proteção de dados.

```text
# MISSÃO CODEX — Módulo 6.8 | Desempenho e desenvolvimento profissional

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-8-desempenho-desenvolvimento
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md, prompts 6.1–6.7, arquitetura e aceites efetivamente entregues, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md, docs/rga-central-disc-talentos.md, docs/rga-disc-evolucao-metodologica.md e prisma/schema.prisma. Conferir PRs e branches concorrentes e a documentação real das avaliações de admissão do módulo 5E.

Pré-requisitos: portais, autorização e escopo por empresa do 6.1; identidade funcional, vínculo, cargo, lotação, gestor e histórico do 6.2; arquivos privados do 6.5 quando necessários; comunicação, atendimento e tarefas do 6.6 quando disponíveis. Reutilizar avaliações admissionais 5E, Central DISC, questionários, tarefas, eventos e serviços existentes quando compatíveis. Não pressupor que módulos planejados estejam implementados. Não criar segunda identidade funcional, autenticação, motor DISC, motor de tarefas ou cadastro de competências já existente. Se alguma dependência não estiver pronta, documentar e coordenar; não contornar controles de segurança.

## 2. Objetivo estratégico e limites

Transformar a avaliação de desempenho em serviço recorrente da RGA, integrando o acompanhamento do período de experiência, avaliações periódicas, feedback contínuo, competências por cargo, metas e Planos de Desenvolvimento Individual (PDI).

A empresa poderá acompanhar evolução dos colaboradores e equipes, pactuar expectativas, realizar reuniões de feedback e monitorar ações de desenvolvimento. A RGA configura ciclos, orienta gestores, consolida resultados autorizados e acompanha PDIs, entregando relatório gerencial periódico.

Separar desenvolvimento profissional, avaliação objetiva de desempenho, instrumentos de autoconhecimento e recrutamento. Não usar perfil comportamental, clima organizacional, opiniões, saúde, faltas médicas ou características protegidas como nota automática de desempenho. Não criar ranking compulsório, vigilância contínua, previsão de demissão, inferência psicológica, decisão salarial ou disciplinar automatizada. Não antecipar LMS, People Analytics completo, folha ou cobrança recorrente dos módulos 6.9/6.10.

## 3. Referências técnicas e arquitetura

Referências principais:
- https://github.com/HRPulsar/hrpulsar — estudar backend/app/modules/competence/models.py, backend/app/modules/assessment/models.py, answer_scale_service.py, breakdown_service.py, pdp_service.py, grade_system e respectivos testes; frontend de competências, avaliações e participação. Conferir caminhos na revisão fixada. Usar somente Community Edition compatível com a licença RGA.
- https://github.com/frappe/hrms — estudar hrms/hr/doctype/appraisal, appraisal_cycle, appraisal_template, goal, employee_performance_feedback, employee_skill_map e testes correspondentes.
- Código RGA existente — admissão e avaliações 5E, Central DISC, NativeDisc, TalentDisc, RecruitingAssessment e demais estruturas efetivamente disponíveis; verificar schema e fluxos reais antes de reutilizar.

Registrar commits, arquivos efetivamente consultados, licenças, atribuições e decisões. Não instalar Python/FastAPI/Frappe, Redis ou outro ambiente completo; adaptar somente regras e componentes compatíveis com Next.js, React, TypeScript, Prisma e Neon. Não incorporar código empresarial proprietário. Preservar Cloud Run/Cloud Build, R2 privado, Resend, autenticação e identidade visual existentes. Interface pt-BR, mobile-first e acessível.

## 4. Modelo de domínio e autorização transversal

Auditar schema e propor modelos equivalentes a HrCompetency, HrCompetencyLevel, HrJobCompetencyProfile/Version, HrGoal, HrPerformanceTemplate/Version, HrPerformanceCycle, HrPerformanceParticipant, HrPerformanceReview/Answer/Result, HrFeedbackRecord, HrDevelopmentPlan/Version, HrDevelopmentAction e checkpoints. Nomes adaptáveis ao código real. Reutilizar motor de perguntas do 6.7 somente se puder separar finalidades, dados e autorizações; jamais cruzar respostas anônimas de clima com identidades funcionais. Não usar um modelo de anonimato de clima como se fosse automaticamente adequado a avaliações 360°.

Vincular todos os registros a orgId, clientCompanyId e vínculo funcional, com integridade referencial que impeça cruzamento de empresas. Preservar identidade, cargo, critérios, avaliadores, escala e pesos aplicáveis na abertura de cada ciclo, de modo que transferências ou mudanças de gestor não alterem avaliações passadas. Definir datas civis e timezone por empresa (America/Sao_Paulo como padrão).

Autorizar no servidor toda página, consulta, mutação, API, anexo, relatório, cache, job e exportação: organização, empresa, membership ativo, perfil, escopo de gestor, atribuição de avaliador e titularidade. RGA somente carteira atribuída e finalidade autorizada; RH cliente conforme permissões; gestor apenas equipe e ciclos sob sua responsabilidade; colaborador suas avaliações e PDIs liberados, além dos formulários que lhe forem atribuídos. DP, recrutador, comercial e administradores genéricos não recebem acesso irrestrito a conteúdo comportamental ou feedback confidencial.

Separar rascunho, avaliação enviada, revisão, resultado publicado, feedback privado e evidências. Definir quem vê cada parte e em qual momento. Proteger identidade de avaliadores quando confidencialidade for prometida; não expor comentários de terceiros em notificações, logs ou busca global. Sem dados funcionais ou psicológicos enviados a IA externa por padrão. Nenhuma automação pode substituir decisão humana ou avaliação de validade do instrumento.

## 5. Etapa 6.8.1 — Competências e metas

### Objetivo

Criar biblioteca de competências e critérios objetivos por cargo, além de metas individuais e de equipe.

Biblioteca RGA e catálogo por empresa, com possibilidade de copiar modelos sem compartilhar dados de colaboradores. Competências técnicas, comportamentais observáveis e de liderança; nome, descrição, categoria, nível esperado, indicadores de comportamento observável e evidências sugeridas. Permitir escalas configuráveis (ex.: 1 a 5 com descritores de cada nível), não se aplica e campo de evidência. Não tratar traço de personalidade como competência ou diagnóstico.

Criar perfil de competências por cargo, nível ou função, com vigência, versão, critérios, pesos opcionais e responsáveis pela aprovação. Evitar alterações retroativas; guardar snapshot no ciclo. Permitir comparar nível demonstrado e esperado apenas quando critérios e escala forem equivalentes, sem estimar habilidade ausente.

Metas: título, descrição, objetivo, indicador, unidade, valor inicial/alvo quando quantificável, prazo, responsável, fonte de evidência, peso quando aplicável, progresso, estado e revisão. Suportar metas qualitativas com critérios de aceite verificáveis. Separar meta individual de meta de equipe; não atribuir integralmente resultado coletivo a uma pessoa sem regra aprovada. Reutilizar tarefas para execução, não como prova automática de desempenho.

Cálculo de metas e competências deve ser determinístico, documentado e conferível. Definir direção (maior/menor é melhor), tratamento de denominador zero, dados faltantes, limites e arredondamento. Não atribuir zero a não se aplica ou ausência de avaliação. Pesos explícitos, com validação de soma e fórmula; escalas diferentes não são somadas sem transformação justificada. Não gerar nota geral se a metodologia não foi definida e aprovada. Não publicar ranking obrigatório ou classificação por personalidade.

### Critério de aceite

Criar competências, níveis, perfil de dois cargos, metas quantitativas e qualitativas em duas empresas fictícias. Versionar critérios, atualizar progresso com evidência e conferir cálculos conhecidos, inclusive pesos, não se aplica e dados ausentes. Rejeitar meta de empresa alheia, alteração retroativa de perfil usado em avaliação e edição por pessoa não autorizada. Desktop e celular com CRUD e filtros funcionais.

## 6. Etapa 6.8.2 — Avaliações periódicas, experiência e 360°

### Objetivo

Operacionalizar ciclos de avaliação do início efetivo do vínculo até acompanhamento periódico, com múltiplos avaliadores, revisão humana e devolutiva.

### Modelos e ciclos

Criar biblioteca de modelos versionados por empresa/cargo: avaliação de experiência/admissão, autoavaliação, avaliação do gestor, avaliação combinada e avaliação 360°. Permitir janelas de 30, 45, 60, 90 dias e ciclos trimestrais, semestrais, anuais ou personalizados. Datas e frequência configuráveis e vinculadas ao início efetivo confirmado, nunca à simples aprovação no ATS. Reutilizar as avaliações admissionais 5E, seus modelos, eventos e históricos; migrar ou integrar de forma aditiva quando necessário, sem gerar dois ciclos para a mesma avaliação. Não confundir avaliação de experiência com cálculo automático de prazo legal de contrato ou decisão de efetivação.

Definir explicitamente composição de cada modalidade, pois nomes 90°/180°/360° podem variar entre empresas. Exemplo configurável: gestor, autoavaliação, pares, subordinados e outros avaliadores autorizados. Cada modelo contém critérios, escala, pesos, finalidade, perguntas, instruções, regras de elegibilidade, tratamento de respostas ausentes, confidencialidade e condições de publicação. Não presumir que toda modalidade exige os mesmos grupos.

Abrir ciclo com empresa, público, período, modelo e versão, participantes, avaliadores, prazos, revisão e responsável. Prévia antes da abertura, contagem de formulários e validação das relações. Evitar autodesignação indevida, conflitos de interesse evidentes, duplicidade e associação entre empresas. Gestor substituto ou mudança de equipe exige regra e histórico. Preservar dados do ciclo original.

### Aplicação e resultados

Estados sugeridos: rascunho, programado, aberto, em revisão, concluído/publicado, cancelado. Formulários individuais: pendente, em preenchimento, enviado, devolvido para revisão, validado. Permitir salvar rascunho, preencher no celular, anexar evidência quando autorizada, enviar e acompanhar status. Rascunhos do avaliador não ficam automaticamente visíveis ao avaliado. Envio transacional, idempotente, com controle de concorrência e versão. Revisão ou correção após envio deve ser autorizada, motivada e auditada; não sobrescrever resposta original silenciosamente.

Consolidar resultados segundo escala, pesos e grupos definidos antes da abertura. Mostrar notas por critério e grupo permitido, evidências, diferenças entre autoavaliação e avaliação de gestor e lacunas de desenvolvimento. Resultados faltantes ficam pendentes/indisponíveis, não recebem zero. Agregar pares/subordinados com limiar mínimo e supressão de recortes quando necessário; não divulgar autor de comentário confidencial nem sugerir anonimato que não foi comprovado. Em equipes pequenas, bloquear divulgação de grupo que identifique avaliador e explicar a limitação. Não permitir que comparação de filtros, totais ou relatórios revele avaliação individual protegida.

Calibração e revisão humana: RH e responsáveis autorizados conferem critérios, coerência e evidências. Qualquer alteração de resultado precisa de autoria, justificativa, valor anterior e versão, sem modificar resposta original. Publicar resultado somente quando critérios de completude, revisão e confidencialidade forem cumpridos. Colaborador recebe devolutiva e pode registrar manifestação, solicitar esclarecimento ou correção por fluxo auditado; ciência não significa concordância com a nota. Não tomar decisão automática de promoção, efetivação ou desligamento.

Notificações e lembretes por Resend/portal e tarefas existentes, com destinatário verificado, mínimo de informações, links autenticados e deduplicação por ciclo/participante/versão. Não enviar notas ou feedback sensível por e-mail ou WhatsApp. Não afirmar entrega sem evidência.

### Critério de aceite

Executar avaliação de experiência integrada ao 5E e um ciclo 360° fictício com papéis distintos, autoavaliação, gestor e grupos de pares/subordinados quando elegíveis. Testar rascunho, envio, devolução, revisão, publicação, ciência, pesos, respostas ausentes, grupos pequenos, confidencialidade e contestação. Conferir resultados contra fixtures determinísticas. Não duplicar ciclo de admissão. Negar acesso cruzado, autoatribuição indevida e acesso de recrutador. Testar fluxo integral desktop e celular.

## 7. Etapa 6.8.3 — Perfil comportamental e autoconhecimento

### Objetivo

Reaproveitar a Central DISC e o histórico existente quando efetivamente autorizado e metodologicamente adequado, permitindo atividades de autoconhecimento e desenvolvimento no contexto funcional sem criar um novo motor.

Auditar o instrumento nativo do ATS, a chave e versão aprovadas, regras de pontuação, instrumento externo, relatórios, revisão humana, convites, controle de acesso e ADR de evolução metodológica. Não misturar instrumentos de 10 e 25 grupos nem normalizar escalas incompatíveis. Não presumir que o algoritmo, a chave posicional provisória, licença aberta ou teste funcionando representem validade psicométrica. Nenhum resultado experimental ou simulado será utilizado com colaboradores reais como avaliação profissional.

Se o DISC real estiver bloqueado por falta de chave, metodologia, licença, autorização ou validação, preservar bloqueio e registrar dependência. Somente disponibilizar instrumento para finalidade de desenvolvimento quando adequação, direitos de uso, limitações e regras profissionais aplicáveis forem documentados e revisados. Verificar legislação e orientações oficiais vigentes, inclusive normas pertinentes do CFP/SATEPSI quando se tratar de avaliação psicológica ou atividade privativa, sem apresentar ferramenta de RH como teste psicológico validado. Não criar diagnóstico clínico ou inferir aptidão a cargo por perfil.

Integração: vínculo autorizado entre registro funcional e resultado específico da Central DISC, com identidade inequívoca, finalidade, versão, data, instrumento, escala original, origem, validade quando aplicável, revisão humana e autorização de compartilhamento. Consentimento ou autorização do processo seletivo não basta para novo tratamento funcional; avaliar base legal e finalidade com empresa e titular. Nunca importar automaticamente currículo, parecer, histórico de seleção ou avaliações de terceiros. Não abrir acesso direto do cliente ao Contact/Opportunity/TalentDisc interno.

Quando permitido, disponibilizar convite independente pelo mecanismo real existente, revisão e relatório de autoconhecimento em área individual privada. Explicar finalidade e limitações, permitir orientação por consultor e controlar quais partes podem ser compartilhadas com gestor. Resultado pode orientar conversa e sugestão voluntária de PDI, mas não compõe automaticamente nota de desempenho, ranking, elegibilidade, promoção, salário ou decisão disciplinar. Não penalizar recusa de participar. Não enviar conteúdo a IA externa por padrão; interpretações textuais somente com controles, finalidade e autorização válidos, revisão humana e sem alterar cálculos determinísticos.

### Critério de aceite

Demonstrar com dados fictícios que a integração preserva instrumento, versão, escala e finalidade; resultado não autorizado, expirado ou provisório não é reaproveitado. Testar bloqueio de chave inadequada, tentativa de acesso de colega/gestor sem autorização, revogação, relatório privado e ausência de impacto automático em notas e decisões. Caso o DISC real permaneça indisponível, entregar arquitetura de integração testada com fixtures e documentar bloqueio; não declarar aplicação real homologada.

## 8. Etapa 6.8.4 — PDI, feedback e acompanhamento

### Objetivo

Transformar resultados autorizados e necessidades de desenvolvimento em ações concretas acompanhadas continuamente pela RGA, gestor e colaborador.

Criar PDI individual associado ao vínculo funcional, podendo partir de avaliação concluída, meta, competência ou demanda pactuada sem avaliação. Campos: objetivo, contexto, competência a desenvolver quando aplicável, ações, prioridade, responsáveis, prazo, indicador de sucesso, evidências, checkpoints, estado, revisão e conclusão. Permitir incluir capacitação planejada, mentoria, leitura, prática supervisionada, feedback e outras ações configuráveis. Não impor modelo único 70-20-10 ou fórmula de progresso; documentar método adotado e permitir configuração clara. Distinguir conclusão de ação, evidência de aprendizado e mudança efetiva de desempenho.

Estados sugeridos: rascunho, pactuação, ativo, em revisão, concluído, cancelado. Colaborador e gestor contribuem conforme permissões, RGA acompanha, histórico e versões preservados. Revisão de prazo, ação, meta ou responsável exige autoria e justificativa; não alterar retrospectivamente o plano original. Calcular progresso somente de ações efetivamente registradas, sem declarar desenvolvimento comprovado por simples marcação de checklist. Reutilizar Central de Tarefas, com referência estável, idempotência e regra de fonte de verdade para status, prazo, cancelamento e reabertura.

Feedback contínuo: reunião 1:1, registro de expectativas, reconhecimento, pontos de melhoria observáveis, próximos passos, responsáveis, prazo e acompanhamento. Separar nota pessoal restrita, registro compartilhado e manifestação do colaborador; publicar somente conteúdo autorizado. Não coletar diagnóstico, situação familiar ou dados sensíveis desnecessários. Disponibilizar ciência e solicitação de correção sem equiparar ciência a concordância. Evidências e relatórios privados conforme 6.5.

Painel de RH/RGA: ciclos pendentes, avaliações liberadas, reuniões, PDIs ativos, ações vencidas e concluídas, necessidades de capacitação e histórico de acompanhamento. Relatório mensal/trimestral por empresa com dados agregados autorizados, evolução metodologicamente comparável e ações pactuadas. Não expor feedback individual a gestores fora de escopo nem usar resultados de clima anônimo para selecionar pessoas. Aplicar proteção de grupos pequenos. Preparar integração 6.9 para levantamento de necessidades de treinamento e histórico de capacitação; não construir LMS. Preparar indicadores de serviços prestados e reuniões para 6.10; não cobrar automaticamente ou presumir horas contratadas.

### Critério de aceite

Realizar jornada fictícia da avaliação revisada ao feedback, criação de PDI, pactuação, tarefa, acompanhamento de checkpoint, revisão de prazo, conclusão e nova avaliação comparável. Testar persistência, idempotência, evidências, permissões, mudança de gestor, desligamento e recontratação sem perda de histórico. Conferir relatório agregado com registros sintéticos. Colaborador consulta seu plano e registra progresso permitido; não altera nota de desempenho. Negar acesso a PDI alheio, notas internas e empresa distinta.

## 9. Interfaces e operação recorrente

Administração RGA: Gestão de RH > Desempenho e desenvolvimento, biblioteca de competências/modelos, ciclos e carteira, avaliações pendentes, devolutivas, PDIs e relatório gerencial. Portal empresa: competências por cargo, metas, avaliações, feedback e desenvolvimento conforme perfil. Portal gestor: equipe autorizada, formulários atribuídos, devolutivas e PDIs. Portal colaborador: Minhas metas, Minhas avaliações, Feedback e Meu PDI; perfil comportamental somente se instrumento e finalidade habilitados.

Exibir ações reais, filtros, paginação, estados de carregamento/vazio/erro e confirmação do backend. Não criar páginas de módulos futuros, botões mortos ou métricas inventadas. Relatório por ciclo inclui metodologia, versão, critérios, completude e limitações. Resultados individuais são privados; relatórios gerenciais agregados passam por controle de divulgação.

Modelo de serviço: implantação de competências e modelos, acompanhamento de experiência, ciclos periódicos, reuniões de feedback, PDIs e relatório de evolução. Frequência, quantidade de avaliações, participantes, reuniões e horas de consultoria conforme contrato vigente, configuráveis; não pressupor serviço ilimitado. Preparar integração comercial 5D/6.10 sem duplicar contratos ou financeiro.

## 10. LGPD, equidade e governança

Definir finalidade, responsabilidades RGA/empresa, base legal, transparência, acesso, contestação, correção, retenção e exportação. Respeitar assimetria de poder no vínculo de trabalho; não presumir consentimento livre ou reutilizar consentimento de recrutamento automaticamente. Minimizar informações, restringir feedback, avaliações e dados comportamentais por finalidade e função. Não registrar PII, comentários, notas ou perfis em logs, notificações, analytics ou evidências públicas.

Critérios relacionados ao trabalho, observáveis e comunicados previamente. Não avaliar raça, religião, deficiência, gravidez, saúde, orientação, filiação sindical ou outros atributos protegidos; não usar proxies discriminatórios, faltas médicas ou participação em clima. Prever acomodação e alternativa de avaliação quando necessário. Não impor consequência adversa por recusa de autoconhecimento. Toda decisão com impacto profissional exige avaliação humana, evidências, justificativa e processo aplicável; módulo não executa decisões de emprego.

Revisar regras profissionais e legais vigentes antes de liberar instrumentos comportamentais. Registrar limites de validade e confiabilidade; não alegar certificação, diagnóstico ou conformidade automática. Dados de pesquisa anônima do 6.7 nunca são reidentificados. Documentos e relatórios privados, acesso revogável, retenção por finalidade e legal hold. Não enviar dados a IA externa por padrão nem usar modelo generativo para pontuar pessoas.

## 11. Testes, integração e entrega

PostgreSQL descartável, dados e instrumentos fictícios, duas empresas no mesmo tenant e segunda organização. Perfis RGA, RH cliente, gestor, avaliador par/subordinado, colaborador e usuários ATS/DP/comercial sem permissão. Testar competências, escalas, pesos, metas, versões, datas de experiência, idempotência 5E, participantes, atribuição, rascunho/envio/revisão, cálculo e faltantes, 360° e grupos pequenos, publicação, ciência e contestação, DISC bloqueado/autorizado conforme fixtures, PDI, feedback, tarefa, concorrência e exportação. IDOR, escalada, adulteração de IDs, cache cruzado, download, API, logs, notificações e tentativa de inferir avaliador protegido por filtros. Regressão ATS, admissão e 6.1–6.7. Desktop e celular. Sem dados reais, convites reais ou mensagens reais.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas, avaliar backup/restore antes de homologação. Não testar contra Neon real nem alterar IAM, DNS, segredos ou infraestrutura sem autorização. Coordenar schema, autenticação, navegação, avaliações, DISC, tarefas, eventos, arquivos, relatórios e Resend com agentes paralelos. Não antecipar módulos posteriores.

Quatro etapas/commits rastreáveis:
6.8.1 Competências e metas;
6.8.2 Avaliações periódicas;
6.8.3 Perfil comportamental;
6.8.4 PDI e feedback.

Criar docs/rga-modulo-6-8-arquitetura.md e docs/rga-modulo-6-8-aceite.md com modelos, matriz de permissões, fórmulas, escalas, versionamento, ciclos, confidencialidade, integração 5E/DISC, critérios metodológicos, fluxos de PDI, licenças, migrações, testes, evidências, riscos e bloqueios. Atualizar plano diretor e matriz de aceite preservando todos os prompts e as 40 etapas. PR para homolog após integração coordenada e testes; não marcar etapa homologada sem evidências da revisão publicada e aceite correspondente. Não liberar instrumento experimental como avaliação profissional real.

Resultado esperado: a RGA oferece acompanhamento contínuo de desempenho e desenvolvimento, do início do vínculo aos ciclos periódicos, com critérios por cargo, metas, feedback, PDI e autoconhecimento autorizado. A empresa acompanha evolução e necessidades de capacitação com evidências, sem transformar o sistema em mecanismo de vigilância ou decisões automáticas. O 6.9 recebe necessidades de desenvolvimento e indicadores agregados autorizados.

Iniciar após conferir as dependências, avançar sequencialmente pelas quatro etapas e registrar bloqueios reais sem duplicar serviços existentes, mascarar ausência de validação ou entregar funcionalidades inoperantes.
```


### Prompt 6.9 — Treinamento e People Analytics

Prompt oficial para planejamento, execução e avaliação de capacitações, integrado ao desenvolvimento profissional e aos indicadores gerenciais de RH.

```text
# MISSÃO CODEX — Módulo 6.9 | Treinamento e People Analytics

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-9-treinamento-people-analytics
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md, prompts 6.1–6.8, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md, prisma/schema.prisma e documentação efetivamente entregue pelos agentes anteriores. Conferir PRs concorrentes, serviços, modelos e testes reais antes de alterar o código.

Dependências: identidade, autorização e estrutura funcional 6.1–6.2; benefícios 6.3; férias 6.4; documentos privados 6.5; comunicação e tarefas 6.6; agregados protegidos de clima 6.7; competências, avaliações e PDI 6.8. Reutilizar serviços existentes e fontes de verdade. Não presumir que planejamento seja implementação. Registrar dependências ausentes, coordenar integração e não simular dados reais nem contornar permissões.

## 2. Objetivo estratégico e limites

Criar uma operação de treinamento e desenvolvimento recorrente: diagnóstico de necessidades, plano anual de capacitação, orçamento, execução de turmas, avaliação de resultados e relatório gerencial mensal ou trimestral. A RGA atua como parceira da empresa na identificação de lacunas, organização de ações, acompanhamento e revisão de resultados.

People Analytics consolida informações operacionais autorizadas, com fórmulas transparentes e possibilidade de conferência. Não construir LMS completo, hospedagem de vídeo, SCORM, marketplace de cursos, folha, vigilância de produtividade, previsão individual de desligamento ou pontuação algorítmica de pessoas. Não antecipar assinatura, faturamento e cobrança do 6.10.

## 3. Referências técnicas e arquitetura

- https://github.com/frappe/lms — estudar catálogo, cursos, batches, inscrições, conclusão, certificados e testes correspondentes na revisão efetivamente consultada.
- https://github.com/frappe/hrms — investigar Training Program, Training Event, Training Result e Training Feedback, além dos relatórios de quadro funcional, quando disponíveis.
- RGA ATS — reutilizar identidade funcional, PDI, competências, tarefas, documentos, comunicação, auditoria e relatórios existentes.

Registrar commits, caminhos reais, licenças e atribuições; conferir compatibilidade AGPL/GPL antes de qualquer reaproveitamento. Não instalar Frappe ou outra stack paralela. Preservar Next.js/React/TypeScript, Prisma/Neon, Cloud Run/Cloud Build, R2 privado e Resend. Interface pt-BR, mobile-first e acessível. Não depender de IA externa para calcular indicadores, recomendar pessoas ou executar treinamento.

## 4. Modelo de domínio e autorização transversal

Auditar modelos existentes e propor equivalentes a HrTrainingNeed, HrTrainingPlan/Version, HrTrainingPlanItem, HrTrainingCourse/Version, HrTrainingSession, HrTrainingEnrollment, HrTrainingAttendance, HrTrainingCost, HrTrainingCertificate, HrTrainingEvaluation/Response, HrTrainingFollowUp e HrMetricDefinition/Version. Adaptar nomes à arquitetura existente; evitar tabelas redundantes e snapshots desnecessários.

Vincular registros a orgId, clientCompanyId e vínculo funcional quando aplicável. Integridade referencial entre empresa, plano, turma, participante e PDI. Aplicar autorização no servidor em páginas, ações, APIs, arquivos, relatórios, cache, exportações e jobs: membership ativo, escopo da empresa, carteira RGA, papel, equipe e titularidade. Colaborador consulta seus treinamentos, inscrições, certificados e avaliações permitidas; gestor vê equipe autorizada; RH cliente e consultor atribuído acessam somente informações necessárias. Recrutamento, comercial e DP não ganham acesso irrestrito a avaliações ou PDI.

Datas civis e timezone configurável por empresa, padrão America/Sao_Paulo. Preservar histórico de lotação, vínculo, catálogo, critérios, carga horária, custos e versões aplicáveis. Usar valores monetários decimais, moeda definida e regras explícitas de arredondamento. Não armazenar dados sensíveis desnecessários ou enviar informações funcionais a IA externa por padrão.

## 5. Etapa 6.9.1 — Levantamento de necessidades e planejamento

### Objetivo

Transformar demandas organizacionais e lacunas de desenvolvimento verificáveis em um plano de capacitação executável e aprovado.

Criar levantamento de necessidades de treinamento (LNT) por empresa, unidade, departamento, cargo e público autorizado. Fontes: competências esperadas versus demonstradas com escalas comparáveis, avaliações publicadas, ações de PDI, demandas de gestores/colaboradores, objetivos organizacionais e capacitações obrigatórias informadas pelo RH. Clima somente como diagnóstico agregado autorizado; nunca identificar respondentes ou converter respostas anônimas em necessidades individuais.

Campos: necessidade, origem e referência autorizada, objetivo de aprendizagem, público, justificativa, prioridade, prazo, responsável, modalidade, estimativa de participantes, carga horária, orçamento e status. Permitir demanda sem avaliação prévia. Prioridade configurável e revisada por pessoa responsável, sem classificar automaticamente empregados. Deduplicar necessidades relacionadas preservando rastreabilidade de cada origem.

Plano anual/semestral ou personalizado com ações, calendário, custos previstos, responsáveis, indicadores de sucesso, revisão, aprovação e versões. Estados: rascunho, em revisão, aprovado, em execução, concluído, cancelado. Comparar planejado e realizado sem sobrescrever orçamento original. Integrar tarefa de acompanhamento e PDI por referência estável; não gerar ciclos de avaliação duplicados.

### Critério de aceite

Criar LNT em duas empresas fictícias a partir de competência, PDI e demanda manual; consolidar necessidades semelhantes, priorizar, aprovar plano e alterar prazo/orçamento com histórico. Conferir totais previstos, autorizações e vínculo com objetivo de desenvolvimento. Negar leitura cruzada e uso de resposta individual anônima. Demonstrar fluxo desktop e mobile.

## 6. Etapa 6.9.2 — Gestão de treinamentos

### Objetivo

Operacionalizar o ciclo de capacitação sem depender de plataforma completa de ensino.

Catálogo de ações internas e externas: título, descrição, objetivos, conteúdo programático, modalidade presencial/remota/híbrida, fornecedor/instrutor, requisitos, carga horária prevista, custos, validade quando aplicável, público e versões. Biblioteca RGA copiável por empresa sem compartilhar dados funcionais. Links externos opcionais, sem afirmar integração ou conclusão automática com provedores não conectados.

Turmas com capacidade, datas, sessões, instrutor, local/link, responsáveis, inscrições, lista de espera e cancelamento. Permitir indicação pelo gestor, inscrição do colaborador e aprovação conforme política. Validar elegibilidade, vínculo ativo, capacidade, conflitos e duplicidade. Concorrência de inscrições não pode ultrapassar vagas. Estados de turma e inscrição claros e transições auditadas.

Registrar presença por sessão, horas efetivamente realizadas, conclusão, desistência, ausência e justificativa necessária; não converter ausência em sanção automática. Correções com autoria, motivo e histórico. Consolidar custos previstos e realizados por ação, turma e competência; distinguir custos diretos, rateio documentado e valores não informados. Não gerar pagamento, recebível ou lançamento fiscal.

Certificados internos com identificador único, participante, ação e versão, carga horária efetiva elegível, data, emissor e estado. Emitir somente após critérios de conclusão aprovados; revogar/reemitir com histórico, sem duplicidade. Certificados externos como documentos recebidos e conferidos, sem afirmar autenticidade não verificada. R2 privado conforme 6.5; verificação autenticada e controlada, sem índice público de dados pessoais. Certificado interno não equivale a credencial legal, assinatura certificada ou comprovação automática de treinamento regulamentar. Capacitações obrigatórias podem ter validade e alertas configurados pelo responsável; verificar requisitos legais específicos antes de declarar conformidade.

Notificações por portal/Resend com links autenticados, idempotência, destinatários autorizados e mínimo de dados. Tarefas de inscrição, presença e vencimento reutilizam serviço existente. Sem mensagens reais nos testes.

### Critério de aceite

Executar curso e turma fictícios: inscrição, aprovação, espera, presença parcial e integral, custos, encerramento e certificado verificável. Testar capacidade concorrente, inscrição repetida, cancelamento, correção, reemissão e revogação. Conferir horas e custos com fixtures conhecidas; negar certificado sem conclusão ou acesso por pessoa de outra empresa. Demonstrar portal do colaborador e exportação autorizada.

## 7. Etapa 6.9.3 — Avaliação de capacitação e histórico

### Objetivo

Medir resultados reais de aprendizagem e aplicação profissional, sem confundir presença com eficácia.

Implementar modelos versionados de avaliação de reação, aprendizagem e aplicação no trabalho. Referência conceitual: níveis de Kirkpatrick, sem presumir que todos os treinamentos exigem todos os níveis. Reutilizar motor de questionários quando compatível com finalidade e autorização; preservar separação de clima e desempenho.

Reação: satisfação, relevância, instrutor, condições e comentários opcionais. Explicitar identificação ou anonimato; se anonimato prometido, aplicar controles reais do 6.7. Aprendizagem: avaliação pré/pós, atividade prática, evidência ou verificação do instrutor; critérios definidos previamente, escala, versão e comparabilidade. Não atribuir zero a avaliação ausente nem estimar ganho sem pares válidos. Aplicação: checkpoints configuráveis (ex.: 30/60/90 dias), autoavaliação, gestor autorizado, evidências observáveis, barreiras e próximos passos. Não declarar impacto causal ou ROI sem metodologia e dados adequados; resultados organizacionais podem ser documentados como associação ou observação.

Histórico individual com cursos, situação, horas, certificados, avaliações liberadas, competências relacionadas e PDI associado. Conclusão pode atualizar ação de PDI conforme regra pactuada e idempotente, mas não alterar automaticamente competência ou nota de desempenho. Distinguir participação, conclusão, aprendizado e aplicação. Permitir revisão humana de evidências e plano de reforço.

Painel de T&D: adesão, conclusão, horas realizadas, investimento, avaliação de reação, aprendizagem comparável, aplicação e pendências; denominadores, completude e período visíveis. Relatório por turma/ação e empresa com proteção de grupos pequenos e comentários. Notificações sem notas ou conteúdo confidencial.

### Critério de aceite

Simular ação com reação, pré/pós e checkpoint de aplicação, incluindo respostas faltantes e escalas incompatíveis. Validar cálculos conhecidos, histórico, certificado e vínculo PDI; confirmar que concluir curso não altera automaticamente desempenho. Testar correção, prazo, anonimato quando prometido e acesso de gestor/colaborador. Demonstrar relatório de resultados com limites metodológicos explícitos.

## 8. Etapa 6.9.4 — People Analytics

### Objetivo

Oferecer painel gerencial reconciliável que consolide dados existentes e sustente a reunião periódica da RGA com cada empresa.

Criar catálogo versionado de métricas com definição, fórmula, fonte, unidade, granularidade, data de referência, filtros, regras de inclusão/exclusão, tratamento de ausentes, denominador, responsável e limitações. Consultar fontes reais autorizadas; não criar outra base funcional independente. Usar histórico efetivo para métricas temporais; não reconstruir passado com estado atual quando não há dados suficientes.

Indicadores mínimos:
- Quadro funcional: vínculos ativos na data de referência, admissões e desligamentos efetivos no período, por unidade/departamento permitido. Definir se a unidade é pessoa ou vínculo; evitar dupla contagem.
- Turnover: oferecer definição documentada de desligamentos / quadro médio do período x 100 e, se necessário, indicador de movimentação ((admissões + desligamentos)/2) / quadro médio x 100, com rótulos distintos. Definir quadro médio (por exemplo média diária ou média abertura/fechamento quando explicitamente indicada). Denominador zero = indisponível, não zero. Distinguir desligamentos voluntários/involuntários apenas quando motivo confiável e autorizado.
- Benefícios: custo realizado por competência, por tipo e por vínculo elegível, distinguindo valores previstos, realizados e coparticipação. Reconciliar com fechamento 6.3.
- Férias: períodos, solicitações, férias programadas/realizadas e pendências de planejamento conforme 6.4; não expor razões médicas, diagnósticos ou dados de afastamento sensíveis.
- Desempenho: completude de ciclos, resultados publicados comparáveis quando autorizados e evolução de PDIs; não misturar escalas ou gerar ranking de pessoas.
- Clima: somente agregados aprovados do 6.7, com regras de supressão originais preservadas.
- Capacitação: necessidades priorizadas, execução do plano, inscrições, concluintes, taxa de conclusão, horas realizadas, custos e avaliações disponíveis; definir denominadores, desistências, unidades e período de cada indicador.

Filtros por período, empresa e recortes autorizados. RH cliente vê sua empresa; RGA vê carteira atribuída com autorização; gestor vê equipe quando permitido. Comparações históricas apenas quando metodologia, população e escala permitirem; mostrar mudanças de versão. Não combinar empresas ou publicar benchmarking identificável sem autorização e metodologia.

Privacidade: limiar mínimo configurável e conservador para métricas sensíveis, supressão complementar, proteção contra inferência por subtração de totais e combinação de filtros; limitar dimensões e drill-down. Indicadores operacionais estritamente necessários podem ter regras de acesso diferentes de agregados confidenciais. Nunca reidentificar clima anônimo. Proibir ranking individual de risco, inferências psicológicas, monitoramento contínuo e decisões de emprego automatizadas.

Dashboard com gráficos e tabelas acessíveis, filtros, período, atualização, fonte e detalhes metodológicos. Exibir zero somente quando comprovado; distinguir sem dados, módulo indisponível, dado incompleto e recorte suprimido. Consultas paginadas e agregações eficientes; medir performance com dados sintéticos representativos. Se cache necessário, incluir organização, empresa, autorização, filtros e versão da métrica na chave, com invalidação e proteção contra vazamento.

Exportar relatório mensal/trimestral e dados agregados em formatos suportados pela aplicação, com escopo, versão de métricas, período, data de geração, limitações e trilha de auditoria. Exportação deve respeitar a mesma supressão do painel; não incluir linhas individuais escondidas. Permitir plano de ação gerencial ligado a indicadores por tarefas existentes; não gerar cobrança. Preparar integração 6.10 para evidenciar entregas e serviços prestados.

### Critério de aceite

Criar fixtures com admissões, desligamentos, transferências, benefícios fechados, férias, avaliações, PDI, clima e treinamentos em duas empresas no mesmo tenant e outra organização. Conferir cada fórmula manualmente, períodos de fronteira, quadro médio, valores faltantes, denominador zero e versões. Reconciliar painel/exportação com fontes autorizadas. Testar supressão, filtros combinados, subtração, cache, IDOR, exportação e mudança de gestor. Medir consultas com volume sintético e registrar resultados reais. Não declarar métricas de dependência ausente como implementadas.

## 9. Interfaces e serviço recorrente

Administração RGA: Gestão de RH > Treinamento e People Analytics; carteira, LNT, planos, catálogo, turmas, orçamento, avaliações, indicadores e relatórios. Portal empresa: planejamento, solicitações, aprovação, execução e painel gerencial conforme perfil. Gestor: necessidades e acompanhamento da equipe autorizada. Colaborador: Meus treinamentos, inscrições, presença, avaliações e certificados.

Fluxos completos com CRUD, filtros, paginação, estados de carregamento/vazio/erro e confirmação do backend. Não criar botões mortos, gráficos com dados fictícios em ambiente real ou páginas de módulos futuros. Serviços recorrentes: revisão do LNT, planejamento anual, acompanhamento mensal de execução, análise de indicadores, reunião gerencial e revisão de ações. Registrar entregáveis efetivos, responsáveis, datas e evidências; limites e frequência dependem do contrato. 6.10 receberá insumos, sem duplicação de contratos ou cobrança.

## 10. LGPD e governança

Documentar finalidade, base legal aplicável, responsabilidades, retenção, acesso, correção e exportação. Minimizar dados pessoais e evitar conteúdo sensível em notificações, logs, URLs, analytics e evidências públicas. Não usar atributos protegidos ou proxies discriminatórios para recomendar capacitação ou decidir emprego. Garantir acessibilidade e alternativas razoáveis de participação. Nenhuma pontuação automática de perfil ou previsão individual. Não declarar conformidade regulamentar sem revisão do responsável qualificado. Preservar histórico exigível, revogação de acesso e legal hold quando aplicável.

## 11. Testes, integração e entrega

PostgreSQL descartável e dados fictícios. Testar papéis RGA, RH cliente, gestor, instrutor autorizado, colaborador e usuários ATS/DP/comercial sem permissão. Cobrir LNT, aprovação, versões, integração PDI, turma, inscrições concorrentes, presença, custos, certificados, avaliações, fórmulas, datas, dados faltantes, filtros, supressão, exportação, isolamento, cache, jobs, notificações e arquivos privados. Regressão ATS, módulo 5 e 6.1–6.8; navegador desktop/mobile. Nenhum envio real ou dado de empregado real.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas, revisão de integridade, backup/restore antes da homologação. Não testar em Neon real nem alterar IAM, DNS, segredos, infraestrutura ou fazer deploy sem autorização. Coordenar schema, auth, navegação, tarefas, documentos, questionários, PDI, relatórios e Resend com agentes paralelos.

Quatro etapas/commits rastreáveis:
6.9.1 LNT e planejamento;
6.9.2 Gestão de treinamentos;
6.9.3 Avaliação de capacitação;
6.9.4 People Analytics.

Criar docs/rga-modulo-6-9-arquitetura.md e docs/rga-modulo-6-9-aceite.md com modelos, matriz de permissões, fórmulas e fontes, fluxos, versões, certificados, integrações, licenças, migrações, resultados de testes, evidências, riscos e bloqueios. Atualizar plano diretor e matriz de aceite preservando todos os prompts e as 40 etapas. PR para homolog após integração coordenada e testes. Não marcar homologado sem evidências da revisão publicada e aceite correspondente.

Resultado esperado: RGA entrega gestão contínua de capacitação e inteligência gerencial baseada em dados reais, conectando necessidades, plano, execução, aprendizagem, aplicação, PDI e indicadores de RH. A empresa recebe relatórios verificáveis e ações de melhoria; o 6.10 recebe evidências dos serviços recorrentes, sem cobrança automática ou dependência artificial do cliente.

Iniciar após conferir dependências, executar as quatro etapas em sequência e registrar bloqueios reais, sem duplicar serviços, inventar indicadores ou entregar fluxos inoperantes.
```


### Prompt 6.10 — Assinaturas e operação recorrente

Prompt oficial de fechamento do Módulo 6, integrando o produto de RH, a operação da consultoria e o comercial/financeiro do 5D, com homologação ponta a ponta.

```text
# MISSÃO CODEX — Módulo 6.10 | Assinaturas e operação recorrente

## 1. Identificação e dependências

Repositório: https://github.com/erickminha/rga-ats
Branch base: homolog atualizada no início da execução
Branch sugerida: feat/rga-6-10-assinaturas-operacao-recorrente
Produto: RGA Gestão Integrada de RH

Ler docs/rga-modulo-6-plano-diretor.md, prompts 6.1–6.9, docs/rga-plano-revisado.md, docs/rga-aceite-operacional.md, prisma/schema.prisma e documentação efetivamente entregue pelos agentes. Conferir implementação e aceite do 5D (propostas, contratos, recebíveis, cobrança, NF e garantia) e 5F, além das permissões, cadastro funcional, habilitação de módulos, documentos, tarefas, atendimento e indicadores dos módulos 6.1–6.9.

Auditar PRs, branches, migrations e serviços concorrentes. O plano diretor é escopo, não prova de implementação. Não criar novo CRM, financeiro, cadastro de empresas, autenticação, motor de tarefas ou armazenamento paralelo. Se houver lacuna de dependência, documentar, coordenar e bloquear a funcionalidade afetada em vez de contornar segurança ou simular integração. Não antecipar novos módulos.

## 2. Objetivo estratégico e limites

Consolidar a RGA como prestadora de RH recorrente para pequenas e médias empresas. O recrutamento pode ser porta de entrada ou serviço independente; gestão de benefícios, férias, holerites, documentos, cultura, atendimento, clima, desempenho e treinamento sustentam a utilidade mensal. A consultoria entrega orientação, execução pactuada, monitoramento e relatórios que demonstrem valor real.

Permitir comercializar planos configuráveis, ativar somente recursos contratados, acompanhar capacidade e serviços realizados, controlar mensalidades e renovação, ampliar escopo e encerrar de forma organizada. Separar assinatura de acesso ao produto, serviços de consultoria, recrutamento por vaga e adicionais; permitir combinação contratual sem misturar garantias ou cobrar duas vezes.

Fidelização por qualidade, conveniência, continuidade e valor percebido, nunca por bloquear exportação de dados, dificultar cancelamento ou reter documentos de colaboradores. Sem preços definitivos presumidos, gateway de pagamento obrigatório, débito automático, emissão fiscal, cálculo tributário definitivo, folha ou eSocial. Não alterar contratos reais ou iniciar cobrança sem autorização.

## 3. Arquitetura e reutilização

Referência principal: comercial e financeiro próprios do módulo 5D. Inspecionar seus modelos, contratos, snapshots, regras de valores, recebíveis, pagamentos parciais, NF, histórico de cobrança, permissões, relatórios e testes. Mapear fontes de verdade e extensões necessárias; preservar processos de recrutamento e garantia existentes.

Manter Next.js/React/TypeScript, Prisma/Neon, Cloud Run/Cloud Build, R2 privado e Resend. Reutilizar Organization, ClientCompany, User, memberships e identidade funcional do 6.1/6.2. Não promover administrador do cliente a recrutador ou usuário financeiro a leitor de documentos funcionais. Interface pt-BR, mobile-first e acessível.

Modelos indicativos, sujeitos ao schema real: HrServicePlan/Version, HrPlanEntitlement, HrSubscription (ou extensão contratual do 5D), HrSubscriptionAmendment, HrBillingCycle, HrServiceAssignment, HrServiceActivity, HrCapacityLedger, HrServiceReport/Version e HrClientLifecycleEvent. Reutilizar contrato, recebível, pagamento, documento, tarefa e evento existentes sempre que compatíveis. Registrar ADR, integrações, fontes de verdade e regras de concorrência. Não instalar stack de billing ou HRMS paralela. IA não é requisito para nenhum fluxo.

## 4. Autorização, vigência e integridade

Escopo obrigatório por orgId, clientCompanyId, membership ativo, carteira atribuída, permissão funcional e titularidade. Aplicar em todas as páginas, ações de servidor, APIs, consultas, arquivos, exportações, cache e jobs. Separar autorização de pessoa (RBAC/escopo) de direito de uso contratual (entitlement): plano habilitado nunca amplia permissões individuais; papel autorizado não libera módulo não contratado.

Perfis: administração RGA gerencia catálogo e habilitação; comercial trata propostas e contratos; financeiro trata valores, recebíveis, pagamentos e documentos fiscais; consultor acompanha carteira, tarefas, SLA e consumo autorizados; administrador da empresa consulta seu contrato, plano e relatórios conforme atribuição; gestor e colaborador mantêm escopo funcional. Não expor salários, holerites, feedback ou avaliações individuais ao comercial/financeiro por padrão.

Usar vigência temporal, versões e histórico imutável de condições aceitas. Definir timezone por empresa (America/Sao_Paulo como padrão), datas civis, competência, moeda BRL configurável quando pertinente, precisão decimal e arredondamento explícito. Não usar float para dinheiro. Validar referências entre empresas e tratar concorrência, retries e idempotência por chaves únicas e transações. Mudanças e exceções exigem autoria, motivo e auditoria; não registrar PII desnecessária em logs.

## 5. Etapa 6.10.1 — Catálogo comercial, planos e direitos de uso

### Objetivo

Criar produtos comercializáveis e configuráveis, combinando funcionalidades digitais, consultoria e serviços de recrutamento quando contratados.

Catálogo RGA de serviços: RH digital (cadastro, benefícios, férias, documentos e atendimento), cultura/clima, desempenho/PDI, T&D/People Analytics, implantação, horas de consultoria, recrutamento e adicionais. Nomes, composição, preços e limites administráveis; exemplos de planos podem ser usados em fixtures, nunca como política comercial definitiva.

Plano versionado com nome, descrição, vigência de comercialização, preço-base, periodicidade, taxa de implantação opcional, módulos habilitados, limite de colaboradores, usuários quando necessário, horas/franquias, quantidade de entregas, periodicidade de relatórios, SLA e adicionais. Distinguir limite duro, alerta de capacidade e item sob aprovação comercial. Definir unidade de consumo, período, elegibilidade, saldo, política de excedente e eventual acumulação explicitamente; não presumir renovação de franquia ou cobrança automática.

Permitir copiar plano, editar rascunho, publicar nova versão, arquivar oferta e preservar contratos vigentes. Proposta aponta para versão específica e condições negociadas; nenhuma alteração de catálogo modifica contrato aceito. Descontos, isenções, preço por faixa de colaboradores e reajuste só se expressamente definidos, com cálculo determinístico e prévia. Não implantar preço fixo no código ou contratar automaticamente por crescimento do quadro.

Centralizar resolução de entitlement com fonte de verdade contratual e controles administrativos auditados. Prever habilitação de piloto com escopo, prazo e responsável, sem criar contrato ou recebível fictício. Tratar dependências técnicas entre módulos: se recurso depende de identidade ou cadastro, conceder apenas base técnica necessária, sem expor outros dados ou serviços não contratados. Suspensão não pode interromper ATS independente nem impedir acesso legítimo a documentos históricos e procedimentos de encerramento.

### Critério de aceite

Criar planos fictícios diferentes, com módulos, serviços, periodicidade, faixa de colaboradores e franquias. Publicar versão nova, simular proposta e conferir que versão aceita anterior permanece intacta. Validar cálculos, limites, vigência, dependências e autorização no servidor inclusive acesso direto a API. Testar mudança de versão e exceção temporária auditada. Empresa A não acessa B; comercial não lê dados funcionais restritos. Excedente não gera cobrança sem regra e autorização.

## 6. Etapa 6.10.2 — Assinaturas, contratos e financeiro recorrente

### Objetivo

Operacionalizar contratação, mensalidades, alterações de escopo, renovação e cobrança usando o financeiro existente do 5D.

### Proposta e contrato

Estender proposta comercial existente para RH recorrente sem exigir vaga fictícia. Identificar empresa, versão de plano, módulos, serviços, limites, preços, periodicidade, implantação, descontos, adicionais, vigência, vencimento, condições de renovação, reajuste, suspensão, cancelamento, exportação e responsabilidades. Permitir contratação combinada com recrutamento mediante itens separados e regras claras. Gerar PDF institucional pela estrutura existente; preservar versão aceita, evidência de aceite, autor e data. Ciência/aceite eletrônico não é assinatura certificada. Não afirmar validade jurídica automática.

Estados contratuais sugeridos: rascunho, proposta enviada, aguardando aceite, vigente, renovação pendente, suspenso, encerrado, cancelado. Separar estados de contrato, implantação, cobrança e acesso; inadimplência não implica desligamento automático. Transições autorizadas, auditadas e com prévia de impacto. Aditivos de upgrade/downgrade, renovação e alteração de preço com data efetiva, condições aceitas e histórico. Reajuste conforme termos expressos, sem inferir índice, percentual ou data; exigir conferência humana antes de alteração financeira quando não houver regra confiável.

### Competências, recebíveis e conciliação

Reutilizar o recebível, pagamento e histórico de cobrança do 5D; estender relacionamento para contrato/assinatura e competência, mantendo compatibilidade com vaga. Definir identificadores estáveis de contrato, ciclo, item e revisão; impedir duplicidade por constraints e transação. Gerar prévia detalhada e recebíveis previstos conforme contrato aprovado. Job recorrente somente quando configurado, idempotente, observável, com lock/controle de concorrência e recuperação de falhas; execução manual de conferência e retomada. Não enviar cobrança nem marcar pagamento automaticamente.

Definir tratamento de mês curto, último dia, vencimento em fim de semana, início/fim de vigência, mês parcial, competência, cancelamento, descontos e aditivos. Rateio proporcional somente se previsto no contrato, com fórmula explícita, base de dias e arredondamento; quando ausente, solicitar decisão autorizada. Não alterar parcelas pagas; ajustes posteriores por eventos compensatórios auditados, conforme regra financeira existente. Diferenciar previsão, cobrança emitida/registrada, vencido, recebido, parcial, estornado, cancelado e contestado. Salário ou custo de benefício do empregado não é receita RGA.

Registrar pagamento manual/conciliação e documento fiscal pela funcionalidade existente, sem emitir NF ou inventar integração bancária. Exportação autorizada para contador. Imposto apenas estimado quando configurado, claramente distinguido do valor apurado. Não coletar número de cartão ou credencial bancária. Não duplicar recebíveis de recrutamento, garantia ou reposição. Envio de lembrete/cobrança por Resend ou WhatsApp copiável conforme 5D, com prévia, autorização, destinatário verificado, deduplicação e histórico; abertura de link não confirma envio. Sem disparos reais em testes.

### Indicadores financeiros

Painel autorizado: receita mensal recorrente contratada (MRR normalizada conforme periodicidade, sem implantação ou serviços avulsos), receita prevista, recebida, pendente, inadimplência, novos contratos, expansão, redução, cancelamento e renovação. Separar projeção de caixa efetivo; definir MRR, churn de clientes/receita, denominadores e período, não confundir receita contratada com lucro. Não exibir indicadores inventados; valores ausentes ficam indisponíveis. Reconciliar com 5D, respeitar moedas e histórico de vigência.

### Critério de aceite

Simular proposta, aceite, ativação, competências mensais, pagamento parcial/total, atraso, ajuste, aditivo, renovação e cancelamento em ambiente descartável. Executar geração duas vezes e em concorrência, comprovar ausência de cobrança duplicada. Conferir datas de fronteira, mês curto, rateio autorizado, precisão monetária, condições congeladas, conciliação, MRR e exportação. Testar contrato híbrido RH/recrutamento e preservar garantia/reposição do 5D. Negar acesso financeiro fora de escopo. Não efetuar pagamentos ou cobranças reais.

## 7. Etapa 6.10.3 — Operação da consultoria, carteira e SLA

### Objetivo

Dar à RGA visão clara de responsabilidade, capacidade, entregas, horas e qualidade de serviço, transformando a assinatura em operação efetivamente acompanhada.

Carteira por consultor titular e substituto, com vigência e permissões, empresa, módulos contratados, etapa de implantação, calendário de reuniões, responsáveis cliente/RGA e pendências. Transferência de carteira revoga escopos anteriores e mantém histórico; não compartilhar automaticamente dados confidenciais com todo consultor.

Agenda operacional configurável por contrato: fechamento de benefícios, planejamento de férias, publicação de documentos, atendimento, comunicação, pesquisa de clima, avaliações, PDIs, treinamentos e reuniões de indicadores. Reutilizar Central de Tarefas e eventos dos módulos anteriores, sem criar agenda paralela ou duplicar tarefas. Cada obrigação recorrente tem responsável, competência, prazo, condição de conclusão, referência de origem e evidência. Geração idempotente; mudanças de calendário preservam tarefas concluídas e tratam pendências futuras.

SLA por categoria/prioridade e serviço: prazo de primeira resposta e de resolução, calendário de atendimento, horário útil quando pactuado, feriados configuráveis, pausas justificadas, reabertura e escalonamento. Usar chamados do 6.6 e registros reais de eventos; não confundir resposta automática com resolução humana. Prazos sem acordo ficam não definidos, não violados. Alertas de vencimento com deduplicação, sem conteúdo sensível. Definir cálculo e testar horários, pausas e mudança de prioridade.

Registro de serviço: atividade, origem, empresa, responsável, data, duração ou unidade, descrição mínima, evidência autorizada, estado e aprovação. Separar horas previstas, apontadas, validadas, consumidas, não faturáveis e adicionais autorizados. Correções e estornos em ledger auditável; não duplicar consumo de tarefa e chamado referentes ao mesmo serviço. Apontamento manual com conferência, nunca vigilância de tela ou inferência de produtividade. Excedentes geram alerta e proposta de adicional, não cobrança unilateral nem bloqueio de direitos.

Painel de capacidade: carteira por consultor, demandas vencidas, SLA, serviços entregues, horas contratadas/consumidas, próximos marcos e capacidade disponível quando definida. Separar carga planejada de realizada; sem ranking compulsório. Relatório mensal versionado por empresa: escopo contratado, entregas comprovadas, serviços realizados, pendências e responsáveis, SLA, consumo, indicadores autorizados de 6.9, recomendações e plano de ação. Cliente pode consultar versão publicada e manifestar divergência; correções preservam histórico. Dados internos de custo/margem e informações de outros clientes ficam fora do relatório.

### Critério de aceite

Simular carteira com duas empresas e dois consultores, substituição temporária, agenda mensal e geração repetida de tarefas. Executar chamado com SLA, pausa e reabertura; apontar, aprovar e corrigir horas, validar consumo e excedente. Produzir relatório mensal a partir de dados sintéticos reais do fluxo, reconciliar tarefas/horas/indicadores e testar publicação, revisão e exportação. Negar acesso cruzado, alteração indevida de SLA e cobrança automática. Testar desktop e celular.

## 8. Etapa 6.10.4 — Ciclo de vida do cliente e homologação integral

### Objetivo

Fechar a jornada completa da empresa cliente, da contratação ao encerramento, com experiência consistente nos três portais e capacidade de operação sustentável.

### Onboarding, acompanhamento e expansão

Checklist de implantação configurável por plano: contrato vigente, responsável RGA, administrador cliente, escopo, configuração, importação com prévia, estrutura funcional, convites, módulos habilitados, documentos e políticas, treinamento de gestores e colaboradores, validação de acessos e aceite inicial. Reutilizar 6.1–6.9; não convidar pessoas antes de revisão e autorização. Piloto usa dados fictícios ou dados autorizados com finalidade definida. Registrar pendências, responsáveis, evidências e data de aceite; status de implantação separado do financeiro.

Acompanhar adoção por indicadores agregados necessários: módulos habilitados e efetivamente utilizados, entregas, solicitações, pendências, participação autorizada e satisfação do cliente quando coletada. Não monitorar comportamento individual desnecessário. Reunião de revisão com ações e oportunidades de ampliação de escopo. Renovação com antecedência configurável, proposta, confirmação, histórico e tarefas; sem renovar automaticamente quando condições não autorizam. Upgrade/downgrade tem prévia de permissões, capacidade, vigência e valores. Redução de módulos preserva registros históricos e acesso exigível.

### Encerramento e portabilidade

Fluxo de solicitação de encerramento com confirmação, responsável, data efetiva, condições contratuais, pendências, exportação, transição e revogação. Não dificultar solicitação ou reter dados como instrumento de cobrança. Diferenciar fim de RH recorrente de ATS/recrutamento ainda contratado, mantendo permissões legítimas separadas.

Exportação autorizada por empresa e finalidade em formatos interoperáveis suportados (por exemplo CSV/JSON para registros e arquivos originais quando aplicável), com manifesto de categorias, período, versão, quantidade, checksums de arquivos e limitações. Proteger informações de terceiros, feedback restrito e pesquisas anônimas; não exportar dados de outra empresa, segredos, hashes de credenciais ou informações internas da RGA não pertinentes. Não entregar dados pessoais a solicitante sem autoridade. Arquivos privados, acesso temporário e revogável, logs de geração/download sem PII desnecessária. Validar integridade e testar recuperação do pacote em ambiente descartável.

Revogar memberships e convites do produto encerrado, links, sessões pertinentes, jobs, caches e notificações futuras. Preservar acessos exigíveis a documentos por canal autorizado e seguro. Definir retenção por categoria e finalidade com responsável, obrigações legais e legal hold. Eliminação após validação e prazo aplicável, incluindo política de backups; não prometer remoção imediata de cópias imutáveis. Sem apagar dados reais, executar offboarding real ou mudar infraestrutura durante testes.

### Homologação ponta a ponta

Simular jornada completa com dados fictícios, duas empresas no mesmo tenant e outra organização: proposta e contrato → habilitação do plano → cadastro/estrutura funcional → conversão autorizada ATS → benefícios → férias → holerite/documentos → cultura/comunicados/atendimento → clima → avaliação/PDI → capacitação/People Analytics → relatório de consultoria → mensalidade/conciliação → renovação/aditivo → exportação e encerramento. Exercitar portais RGA, empresa, gestor e colaborador; desktop e celular.

Conferir cada uma das 40 etapas do plano diretor com evidências rastreáveis; reexecutar regressão 5F e fluxos de garantia/reposição, recrutamento, autenticação, permissões, arquivos, tarefas e cobrança. Verificar acessibilidade, navegação, erros, estados vazios, ausência de botões mortos, desempenho com volume sintético, backup/restore e rollback de aplicação/migrações. Reconciliar dados e indicadores com fontes de verdade; nenhum resultado fictício apresentado como real. Não avançar produção se houver falha crítica de isolamento, integridade, cobrança, privacidade ou fluxo contratado.

### Critério de aceite

Jornada completa demonstrada em homologação autorizada com evidência de cada fluxo e versão publicada. Testar encerramento de RH preservando ATS independente, exportação íntegra, revogação de acessos/jobs e política de retenção. Validar upgrade/downgrade, renovação, reativação quando autorizada e recuperação de falhas. Registrar lacunas reais e classificar etapa como planejada, parcial, implementada sem validação ou validada conforme critérios do plano; não declarar 40/40 por mero build aprovado.

## 9. Interfaces e administração do negócio

Administração RGA: Gestão de RH > Planos e assinaturas, carteira, implantação, serviços, consumo, SLA, renovações e relatórios; Comercial/Financeiro existentes para propostas, contratos, recebíveis e cobrança. Visão executiva RGA com MRR, receita realizada, contratos ativos, expansão/redução, renovações, capacidade, entregas e pendências, respeitando papéis.

Portal empresa: Meu plano, escopo e vigência, serviços e utilização, contratos/documentos comerciais autorizados, relatórios publicados, solicitações de alteração e encerramento. Financeiro cliente apenas a usuários autorizados. Gestor e colaborador acessam funcionalidades contratadas pertinentes; nenhuma tela de cobrança para colaborador comum.

CRUD e filtros reais, pesquisa, paginação, estados de carregamento/vazio/erro, confirmação do backend e ações claras. Recurso indisponível informa motivo sem expor dados restritos; não criar upsell intrusivo nem botão sem ação. Configuração comercial permanece editável, com histórico. Preservar identidade visual e acessibilidade.

## 10. LGPD, segurança e sustentabilidade operacional

Documentar finalidades, responsabilidades RGA/cliente, bases legais aplicáveis, retenção, acesso, correção, portabilidade, incidentes e revogação. Separar dados financeiros/comerciais de dados funcionais e confidenciais. Aplicar minimização, privilégio mínimo, auditoria, integridade de documentos e isolamento por organização e empresa. Nenhuma decisão de emprego automatizada; nenhum envio de dados funcionais para IA externa por padrão.

Revisar condições comerciais, reajuste, cancelamento, cobrança, fiscal e tratamento de dados com responsáveis antes da oferta real; não apresentar texto de software como parecer jurídico ou fiscal. Nenhuma integração externa é considerada ativa sem validação. Definir runbook para falhas de geração de competências, jobs, e-mail, arquivos, conciliação, suspensão, exportação e restauração. Alertas com destinatários autorizados, sem PII em logs.

Não prometer receita recorrente, redução de turnover ou economia sem evidência. Medir adoção, custo de atendimento, entregas, capacidade e retenção de clientes com metodologia transparente. A gestão deve gerar valor e possibilidade de saída organizada.

## 11. Testes, integração e encerramento do Módulo 6

PostgreSQL descartável e fixtures sintéticas. Testar duas empresas no mesmo tenant e outra organização, perfis RGA comercial/financeiro/consultoria/administração, empresa, gestor, colaborador e ATS. Cobrir catálogo/versionamento, entitlements, limites, aceite, contratos, aditivos, vigência, competências idempotentes, valores decimais, conciliação, MRR, carteira, SLA, consumo, relatório, onboarding, renovação, exportação, encerramento, concorrência, IDOR, cache, jobs, notificações e revogação. Regressão 5D/5F e módulos 6.1–6.9. Nenhuma cobrança, convite, e-mail ou dado real nos testes.

Executar:
- npm ci
- npx prisma validate
- npm run typecheck
- npm test
- npm run build

Migrações aditivas, avaliar backup/restore e plano de rollback antes da homologação. Não testar contra Neon real nem alterar IAM, DNS, segredos, infraestrutura ou executar deploy sem autorização. Coordenar schema, autenticação, navegação, comercial, financeiro, permissões, documentos, tarefas e eventos com agentes paralelos. Não apagar dados nem sobrescrever trabalho concorrente.

Quatro etapas/commits rastreáveis:
6.10.1 Catálogo comercial e direitos de uso;
6.10.2 Assinaturas e financeiro recorrente;
6.10.3 Operação da consultoria;
6.10.4 Ciclo de vida e aceite integral.

Criar docs/rga-modulo-6-10-arquitetura.md e docs/rga-modulo-6-10-aceite.md com modelos, integrações 5D, matriz de permissões/entitlements, fórmulas, estados, faturamento, SLA, consumo, portabilidade, migrações, testes, evidências, riscos e bloqueios. Criar docs/rga-modulo-6-homologacao-integral.md com matriz das 40 etapas, estado real, evidência, versão, responsável, regressões e decisão de aceite. Atualizar plano diretor e matriz de aceite sem remover os dez prompts. PR para homolog após integração coordenada e testes; não marcar etapas homologadas sem revisão publicada e aceite correspondente. Não iniciar produção nem cobrança de clientes sem autorização e aprovação RGA.

Resultado esperado: um produto integrado de RH com planos configuráveis, contratos versionados, mensalidades conciliáveis, consultoria organizada, indicadores verificáveis, entrega mensal de valor e ciclo completo de relacionamento com o cliente. A operação deve ser sustentável, segura e interoperável, sem duplicar o ATS/financeiro ou criar dependência artificial.

Iniciar após conferir dependências, avançar pelas quatro etapas na ordem e concluir com auditoria integral. Registrar bloqueios reais; a conclusão do planejamento não equivale à conclusão do desenvolvimento ou ao aceite operacional.
```
