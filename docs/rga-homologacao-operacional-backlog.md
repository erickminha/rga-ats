# Homologação operacional RGA ATS — 03/12/2026

Base consultada: `homolog`, commit `d91d780c5b7e54466ba68a9dda6f75822ee46090`. Revisão publicada ainda não confirmada. Executar um passo por vez, com confirmação do responsável, no perfil correspondente e com dados fictícios. Não enviar mensagens a pessoas reais, nem expor vagas fictícias a candidatos reais. Não alterar código nem implantar nesta rodada.

## Controle de aceite

| ID | Teste | Situação |
|---|---|---|
| H01 | Recrutadora: abertura de vaga, vínculo com empresa e anúncio institucional; PNG, texto, link de candidatura | Executado parcialmente; WhatsApp aprovado, ajustes e segurança pendentes |
| H02 | Cliente: link de acompanhamento da vaga, atualização de etapas e permissões | Não testado |
| H03 | Candidato: cadastro fictício no banco, extração e sincronização pelas planilhas, consentimento, currículo e duplicidade | Não testado |
| H04 | Recrutadora: busca e inclusão na vaga, triagem, agendamento, entrevista, ficha e histórico | REPROVADO — bloqueante P0: busca individual não encontrou registro esperado; UX de mineração inviável; demais ações não testadas |
| H05 | Candidato: link DISC e resposta com instrumento autorizado para teste; recrutadora: revisão humana | Não testado |
| H06 | Recrutadora: parecer editável, referências e verificações complementares quando legalmente cabíveis, revisão, emissão e versionamento | Não testado |
| H07 | Cliente: compartilhamento autorizado de parecer/finalistas, retorno do gestor, aprovação/reprovação; contratação e encerramento separados | Não testado |

## Backlog inicial

| ID | Tipo | Achado e critério de aceite | Situação |
|---|---|---|---|
| BL-001 | Melhoria | `src/components/rga-productivity.tsx`: PNG utiliza texto e cores RGA, mas não desenha o logotipo gráfico oficial. Conferir em tela; incorporar marca institucional com legibilidade. | Lacuna confirmada em código e relato operacional; logo automático da organização, sem upload por vaga |
| BL-002 | Evolução | Link de acompanhamento já existe em `src/app/(app)/postings/[id]/page.tsx` e `src/app/share/[token]/page.tsx`. Validar triagem, entrevistas realizadas, etapa com gestor, decisões, reprovações e encerramentos. Mostrar contagens e informações pertinentes; nomes somente quando autorizados e necessários; preservar expiração/revogação e ocultar notas internas. | Parcialmente existente; teste pendente |
| BL-003 | Homologação / eventual melhoria | `src/components/opinion-editor.tsx`: editor interno antes do PDF versionado já existe. Testar revisão humana, edição e persistência, inclusão manual de referências e verificações pertinentes, reemissão e compartilhamento. Avaliar DOCX se a edição interna não atender. Não publicar resultado de IA sem aprovação humana. | Existente no código; teste pendente |

## Complemento de backlog — retorno H01

| ID | Prioridade proposta | Requisito e critério de aceite |
|---|---|---|
| BL-004 | P1 | Salário fixo em campo único em BRL; retirar salário mínimo/máximo e moeda da interface da RGA. Preservar compatibilidade histórica e API, não converter faixas silenciosamente. Valor base para cálculo percentual do pagamento da recrutadora, sem presumir percentual, regras ou automatizar pagamento. |
| BL-005 | P1 | Horário/escala em lista suspensa configurável com opções usuais, vazio permitido e opção personalizada; prazo de candidatura opcional, sem inventar data ou bloquear publicação quando ausente. |
| BL-006 | P1 | Quatro modelos gráficos iniciais selecionáveis, prévia, modelo padrão por organização configurável pela recrutadora autorizada, fundo/template PNG personalizável e exportação JPEG/PNG. Marca oficial automática (BL-001), texto legível, link genérico do banco em texto e arte (avaliar QR). |
| BL-007 | P0 | Todos os anúncios devem usar exclusivamente o link genérico aprovado: https://tinyurl.com/rga-banco-talentos . Não direcionar novas candidaturas ao formulário nativo enquanto fluxo de destino, anexos e segurança não estiverem homologados. Centralizar URL em configuração; substituir CTA de candidatura nativa das divulgações e páginas públicas RGA, preservando histórico e sem apagar dados. |
| BL-008 | P1 | WhatsApp: texto já funcionou em teste. Oferecer compartilhamento de texto e JPEG juntos quando dispositivo/navegador suportar compartilhamento de arquivos; fallback explícito para baixar arte e anexar manualmente. Não prometer anexo via wa.me nem exigir API paga. |
| BL-009 | P0 | Candidatura nativa foi aceita sem currículo segundo teste do responsável; campo de arquivo não obrigatório no componente apply-form. Bloquear submissão sem documento válido se o fluxo for reativado; validar também no servidor, upload concluído, associação ao candidato, acesso autorizado, falhas e duplicidade. Identificar destino real (banco/armazenamento) e conciliar registro de teste, sem excluir automaticamente. |
| BL-010 | P0 | Risco de abuso automatizado no formulário público: responsável não encontrou validação visível; ausência de defesa no ambiente não comprovada. Auditar proteção existente, implementar/validar Turnstile com verificação server-side, rate limits, limites de upload, idempotência e monitoramento. Testes controlados em ambiente isolado, sem bombardear produção. |
| BL-011 | P2 | Avaliar incorporar Google Forms oficial do banco na página pública RGA; usar URL de incorporação oficial somente se suportada; formulários com upload podem exigir login e impedir incorporação. Manter link externo aprovado como fallback; preservar consentimento e fluxo de planilhas vigente. |

### Resultado operacional H01
- Cadastro e geração de divulgação executados pelo responsável; compartilhamento WhatsApp funcionou.
- H01: aprovado com ressalvas para cadastro/divulgação textual, bloqueado para adoção integral do formulário nativo até resolver BL-007/009/010.
- Próximo teste solicitado: selecionar registro de homologação já cadastrado, sem publicar seu nome ou outros dados pessoais no GitHub. Se já vinculado pela candidatura nativa, abrir a participação existente, não duplicar. H02 e H03 permanecem pendentes; confirmar currículo e autorização antes de reaproveitar.
- Não houve mudança no código ou configuração publicada; P0 significa prioridade proposta para correção antes de adoção real.

## Registro por teste

Revisão publicada, perfil, operação, esperado versus observado, tempo, cliques, digitação repetida, dependência de planilha, evidência sem dados pessoais e classificação: aprovado / aprovado com ressalvas / bloqueado / não testado. Não publicar tokens, documentos pessoais ou credenciais. Priorizar redução de trabalho da recrutadora e eliminação de controles paralelos. Nenhuma etapa aprovada sem confirmação operacional.

## Referências

- [Matriz de aceite](rga-aceite-operacional.md)
- [Guia de recrutamento](guia-recrutamento-rga.md)
- [Fechamento 5B/5C](rga-fechamento-5b-5c-operacional.md)
- [Plano revisado](rga-plano-revisado.md)

## H01 — execução inicial

Entrar como recrutadora, criar vaga fictícia de Assistente Administrativo em cliente de teste, salvar rascunho, abrir Gerar anúncio da vaga, validar prévia. Só publicar caso o ambiente de teste não exponha a oportunidade a pessoas reais. Depois revisar texto e exportar PNG, conferir marca e campos; não divulgar externamente. Aguardar relato do responsável.


## H04 — reprovação operacional da mineração (03/12/2026)

Relato: tela de seleção abre com o título da vaga preenchido na pesquisa e muitos filtros expostos, etapa inicial e confirmação antes de escolher alguém. Busca por nome parcial retornou homônimos, mas não o cadastro de homologação; busca pelo termo distintivo "homologação" não retornou o esperado. Objetivo principal não alcançado. Receio de comunicação involuntária com pessoas reais. Nenhum candidato real deve ser usado para testar. H04 permanece reprovado, etapas posteriores bloqueadas para aceite integral.

### Diagnóstico estático (branch homolog)
- `src/app/(app)/contacts/busca/page.tsx`: `raw.q ?? posting?.title` injeta título da vaga na consulta inicial; filtros adicionais e formulário de inclusão competem com a busca.
- `src/server/talent-search.ts`: busca genérica com LIKE em texto agregado e currículos; ordenação exclusivamente por updatedAt/id, paginação de 30; não consulta diretamente TalentCvText, fonte usada pela mineração local de `src/server/rga-assistant.ts`. Causa da ausência do cadastro específico não comprovada; investigar no ambiente, sem dados pessoais no Git.
- `src/server/talent-reuse.ts` e `src/app/(app)/talent-search-actions.ts`: inclusão cria Opportunity, StageTransition e Event opportunity.created; não chama sendEmail nem cria e-mail programado nessa rotina. A seleção na interface é local. A rotina de cron de e-mails entrega mensagens já agendadas e lembretes/relatórios; automações e webhooks externos do ambiente ainda não conferidos. Não garantir ausência de efeito externo sem auditoria de configuração.

### Plano P0 — reformular mineração antes de homologar seleção

| ID | Entrega | Critério de aceite |
|---|---|---|
| BL-012 | Busca de identidade confiável | Investigar cadastro de teste, persistência do portal e associação organização/vaga, filtros e paginação, sincronização, status e indexação. Busca por nome, nome parcial, nome completo, e-mail e telefone normalizado, com acentos/maiúsculas/espaços; priorizar nome exato, prefixo/palavras do nome, depois outros campos. Homônimos distinguíveis por informações profissionais e contato mascarado. Sem IA para busca de identidade. Mostrar motivo de ausência/restrição, não ocultar falha; não duplicar nem contornar consentimento. |
| BL-013 | UX de mineração — tela inicial limpa | Título "Mineração de candidatos", vaga em contexto separado, pesquisa destacada vazia, placeholder útil, ação Buscar, ação Encontrar candidatos para esta vaga (IA/assistente). Sem filtros ativos implícitos. Filtros opcionais por botão Mais filtros/adicionar filtro, chips removíveis, limpar todos. Exibir total real ou indicar paginação; preservar busca, seleção e posição ao navegar. Remover escolha de etapa e confirmação da tela inicial. |
| BL-014 | Mineração assistida integrada | Reusar mecanismo existente de mineração local e TalentCvText, sem reativar resumo automático Groq. Buscar texto integral, perfil e versões de CV, com critérios profissionais da vaga; distinguir evidência de experiência, interesse e simples menção. Mostrar motivo e trechos da aderência, lacunas e dados não informados; IA opcional sob demanda, cache/cotas, sem enviar currículo integral ou PII ao provedor sem autorização. Nunca inventar evidência, usar critérios sensíveis, rejeitar ou incluir automaticamente. |
| BL-015 | Navegação e seleção rápida | Lista compacta ordenada por relevância, painel lateral com currículo/documento e texto, nome/cargo/localidade, evidências, anterior/próximo sem perder contexto. Ação Adicionar à pré-seleção por candidato, ação coletiva após seleção, contador e revisão final. Etapa inicial adequada à vaga por padrão, alterável só na confirmação. Informar já vinculado, falta de autorização ou currículo, manter trilha e prevenir duplicidade. |
| BL-016 | Comunicação silenciosa e segurança | Nenhuma mensagem, agendamento, convite, DISC ou notificação externa disparada por busca, abrir perfil, pré-seleção ou inclusão no funil. Auditar listeners/webhooks e configurações; teste de integração com caixa de saída vazia, inclusive seleção/desfazer, inclusão em lote e falha. Comunicação explícita separada com prévia e confirmação do destinatário. Usar dados fictícios e ambiente isolado. |

### Referência de produto
Catho Empresas: https://www.catho.com.br/empresas/ ; Recrutamento Perfeito: https://paraempresas.catho.com.br/recrutamento-perfeito-da-catho/ ; gestão de candidatos: https://www.catho.com.br/ajuda/empresas/gestao-de-candidatos/ . Materiais públicos descrevem busca ativa, refinamento de filtros, compatibilidade e gerenciamento de currículos. Não houve acesso à interface autenticada da Catho; usar princípios, não alegar réplica visual nem copiar marca.

### Ordem sugerida para Codex
1. Diagnóstico reproduzível da busca e do cadastro ausente, testes de identidade e ranking, conciliação com TalentCvText; validar no banco isolado e depois na homologação.
2. Redesenho da tela e navegação, com filtros progressivos; manter capacidades avançadas disponíveis sem poluir.
3. Integrar mineração assistida existente, evidência e seleção silenciosa; teste de e-mail/webhook e permissões.
4. Re-homologar com recrutadora, nome conhecido, busca por competência, homônimos, navegação e inclusão. Meta proposta: localizar pessoa conhecida em até 10 segundos e pré-selecionar em até 3 ações após busca; medir tempo, cliques e retrabalho, sem sacrificar identidade/consentimento. Não avançar aceite até sucesso real, não implantar sem autorização.


### Complemento aprovado do conceito de mineração — 03/12/2026
O responsável aprovou o conceito de "Sugestões para esta vaga", solicitando três refinamentos adicionais. Aprovação do conceito visual não altera reprovação H04.

| ID | Prioridade | Critério de aceite |
|---|---|---|
| BL-017 | P0 | Botão Resumo do currículo expande caixa discreta no próprio cartão, 3–5 linhas ou bullets curtos, fácil leitura, recolhível, baseada em evidências do texto CV existente; sem chamadas automáticas de IA em massa, sem dados inventados. |
| BL-018 | P0 | Botão Currículo abre o original Google Drive autorizado em nova aba, preservando pesquisa e seleção; fallback privado R2/ATS ou aviso de indisponibilidade. Sem tornar arquivos públicos ou modificar permissões. |
| BL-019 | P0 | Data original de cadastro/candidatura em texto pequeno; distinguir entrada no banco de candidatura à vaga, não usar data de sincronização como substituta. Recência apenas sinal secundário/desempate, não excluir melhor profissional antigo nem presumir disponibilidade. |

### Pacote de implementação Codex
[Prompt consolidado H01–H04](prompt-codex-homologacao-h01-h04.md): BL-001 a BL-019, execução priorizada P0, P1, P2, testes, evidências, PR para homolog e autorização de deploy preservada. BL-002/003 permanecem pontos de verificação/regressão até as respectivas homologações, sem antecipar novos módulos. Estado: instruções registradas; correções ainda não executadas ou homologadas.
