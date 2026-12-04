# Refinamento operacional BL-020 a BL-024 — pacote inicial

Base: 78098833c7e8fe6df27b979b7aab2d310b8c2e23. Branch isolada, sem mudança de infraestrutura ou migração. Backlog de aceite original: docs/homologacao-operacional-rga.

## Alterações iniciais

- BL-020: painel de contexto de vaga e refinamento explícito; interpretação de termos sob demanda pelo provedor configurado, orçamento compartilhado do assistente e Groq, fallback local; busca e evidências existentes. Não transmite registros de candidatos. Entrada livre deve ser exclusivamente profissional, sem nomes ou dados pessoais. Verificar tratamento de linguagem natural, sinônimos, negacões, limite de termos, preservação da seleção e privacidade em teste.
- BL-021: melhoria inicial de hierarquia, título, destaques e rodapé da arte, sem remover PNG/JPEG, logo ou fundo. Não houve aprovação visual; quatro modelos profissionais ainda precisam ser inspecionados e refinados em amostras reais.
- BL-022: cabeçalho e detalhamento por vaga, contagens de participações, pessoas entrevistadas e entrevistas. Preserva escopos. Referência Apps Script não inspecionada; fidelidade, identidade visual, evolução temporal e próximos passos precisam de validação/complementação.
- BL-023: ação verifica persistência antes do retorno explícito ao funil; erro visível e prevenção de clique concorrente. Testes adicionados ao fluxo de serviço. Causa original ainda não comprovada; reproduzir no navegador, testar contagens, histórico, efeitos colaterais e permissões.
- BL-024: central padrão passa a destacar convites nativos por vaga; histórico externo continua acessível, botão gerar link e WhatsApp destacados; respeita autorização da metodologia, simulação e confirmação de envio. Conferir configuração e permissões em ambiente autorizado, cobertura dos estados, reemissão, navegação, relatório e jornada da Rayane.

## Bloqueios de publicação

Não executar deploy de hash desta branch. Typecheck, testes completos e build ainda não executados/verificados nesta sessão. Testar desktop e mobile com dados fictícios e PostgreSQL isolado; verificar segurança, orçamento de IA, regressões, confirmação de envio, reversão da contratação, isolamento do cliente, imagens e comparação com referência. Não usar segredos, banco de homologação para testes destrutivos ou disparos reais. Não incorporar PR #63. Só integrar a homolog após evidência dos critérios de aceite técnico; aprovação operacional continua pendente.


## Segunda auditoria — 04/12/2026

- Revisão estática do diff: reforço na confirmação de renovação DISC, inclusive após recarga e fora do filtro atual; acesso direto ao convite nativo pelo histórico externo e mensagem de bloqueio de simulação. Não altera chave aprovada nem permissões.
- Mineração: vocabulário profissional fechado para termos enviados ao provedor, termos desconhecidos permanecem locais, filtros de atributos sensíveis e solicitações negativas; testes unitários adicionados. Três verificações isoladas da lógica pura (normalização, vocabulário fechado, UF) executadas com adaptação mecânica de anotações TypeScript para JavaScript, aprovadas. Isso não substitui Vitest, typecheck ou build.
- Reversão: revisão do contrato da ação e persistência prevista; não reproduzida em navegador. A interface ainda depende de confirmação operacional.
- Artes e acompanhamento: revisão estática, sem evidência visual ou confronto com a referência externa; não declarar redesign aprovado.
- GitHub sem resultados de CI na consulta; checkout por git no ambiente de execução falhou por falta de resolução de github.com. Sem dependências ou PostgreSQL isolado, não foi possível executar a suíte completa.

**Status: PR em rascunho, bloqueado para integração e publicação até validação técnica.** Não acionar Cloud Build com SHA desta branch. Próximo passo no ambiente autenticado que dispõe de checkout e dependências: npm ci; npm run typecheck; npm test com PostgreSQL descartável; npm run build; testes de interface e segurança. Corrigir resultados, registrar evidências e só então integrar em homolog e fornecer o SHA de merge para o gatilho manual.
