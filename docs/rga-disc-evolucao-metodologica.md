# ADR — Evolução do DISC RGA: motor experimental e ativação do instrumento atual

Status: decisão de arquitetura e backlog de investigação (2026-11-26). Não é autorização de uso real nem entrega de novo instrumento.

## Preservar o que existe
Central DISC por profissional e fluxo nativo por participação, permissões, tokens de convite com expiração, respostas e revisão, histórico, resultados externos, PDF privado, reaproveitamento autorizado e integração ao parecer. Não introduzir segundo servidor, Python, PHP, Django, Svelte ou banco adicional.

## Referências técnicas (código MIT, sujeito aos direitos de terceiros sobre conteúdo)
- https://github.com/dzyla/disc-personality-assessment — estudar separação do motor, itens reversos, controle de respostas repetitivas e inconsistências, resultados próximos e evidências por item. Ler docs/PROVENANCE.md: itens majoritariamente escritos por IA, sem validação em pessoas, explicitamente não destinado à contratação. Não adotar os itens, pesos, limiares ou intervalos como validados. Indicadores individuais não equivalem à confiabilidade psicométrica populacional.
- https://github.com/dyaskur/disc-assessment-test — estudar experiência de aplicação, progressão por grupos, revisão, responsividade, internacionalização e visualização. O cálculo soma por posição, não constitui chave validada. Não importar armazenamento de dados pessoais no navegador ou dependências de UI Svelte. Não copiar conteúdo sem verificar sua procedência.
- Preservar atribuições/licenças se houver reutilização de código.

## Arquitetura proposta
1. Motor TypeScript puro, desacoplado da interface e sem IA para pontuação. Definições de instrumentos e versões imutáveis, IDs estáveis, chave explícita por item, escala declarada e referências de origem.
2. Metodologia experimental de autoconhecimento em escopo de pesquisa voluntária separado do recrutamento. Eventual formato Likert, com itens reversos apenas se metodologicamente justificados, pontuação e indicadores descritivos, tratamento de empates e ausência de respostas. Não apresentar percentis, margens de erro ou graus de confiabilidade sem evidência apropriada. Itens, tradução e regras dependem de revisão especializada.
3. Interface React/Next.js mobile-first, navegação acessível, progresso, rascunho protegido no servidor e envio único. Persistência Neon/Prisma e PDF-lib existente. Definições e resultados experimentais isolados do recrutamento, sem uso em filtros, ranking, parecer de seleção, decisão ou compartilhamento com clientes. Não usar resultados de candidatos reais para validar sem protocolo e autorização específicos.
4. Testar vetores de cálculo, itens ausentes, reversão, empate, invariância à ordem de exibição, integridade de versão, segurança e fluxo completo em PostgreSQL descartável. Nenhuma pontuação experimental deve ser promovida retroativamente a resultado validado. Estudos de validade/confiabilidade, equidade, finalidade e autorização/licença são necessários antes de considerar uso em seleção.
5. Não adicionar chamadas externas para pontuar. Se houver interpretação assistida futura, manter opt-in, cotas, dados mínimos e revisão humana. Nenhuma decisão automática de contratação.

## Ativação em homologação (ATS-01)
O fluxo nativo usa src/lib/native-disc.ts e src/server/native-disc.ts. São dez grupos de quatro adjetivos ordenados de 4 a 1 sem repetição. A chave provisória associa todas as linhas a D/I/S/C pela posição; a soma por dimensão vai de 10 a 40, com total 100. Não há evidência registrada de que esse mapeamento seja a correção oficial. RGA_DISC_APPROVED_KEY requer JSON com version inédita, reference documental e itemMapping com os 40 IDs de g1-i1 até g10-i4. Cada grupo deve seguir D/I/S/C. O motor mantém a chave original dos convites já emitidos. O código verifica estrutura, não validade científica nem titularidade. Não configurar uma versão fictícia para contornar o bloqueio.

Para homologar o instrumento vigente: obter formulário/origem e versão, direito de utilização/digitalização, chave verdadeira (cada adjetivo por linha), regras de pesos/normalização/empates e exemplos anonimizados de entrada e resultado esperado; reproduzir o cálculo antigo e comparar. Se o método não corresponder à soma posicional, adaptar o motor e validar os exemplos antes de configurar a chave. Evidência adequada de uso profissional e revisão humana permanecem requisitos para aplicação em recrutamento. Configuração em homologação, teste de convites/respostas/relatório com dados fictícios e aceite explícito antes de uso real. Não modificar RGA_DISC_TEST_ORG_ID, RGA_DISC_APPROVED_KEY ou permissões apenas para permitir convites.

O questionário independente de vaga permanece uma pendência técnica separada: o fluxo NativeDisc exige Opportunity ativa com Posting; o novo TalentDisc permite registros externos independentes, não convites nativos. Esta ADR não implementa a pendência nem altera dados ou variáveis de ambiente.


No projeto `rga-ats-homolog`, prepare três versões do Secret Manager. A conta de execução do serviço precisa ler essas versões. Use a origem HTTPS pública sem caminho e o ID da organização no Neon. Confira os dois valores antes de aplicar. O script não consulta o banco nem verifica a titularidade do domínio.

O JSON da chave exige `questionnaire=rga-disc-1`, `engine=sum-ranks-4-1`, `state=authorized`, `purpose=recruiting`, `mode=remote`, `qualityRule=human-review`, `version`, `authorEdition`, `reference`, `licenseReference`, `evidenceReference`, `approvalReference` e `itemMapping`. Nunca use os valores fictícios da suíte.

Com Node 24 e gcloud autenticado, passe somente nomes e versões numéricas reais, na ordem chave, origem e workspace. Exemplo de conferência sem alteração do serviço

```sh
node scripts/configure-disc-homolog.mjs --check disc-key:1 auth-url:1 workspace:1
```

Após conferir as referências e publicar o código de homologação, substitua `--check` por `--apply` para atualizar os três vínculos juntos. Se já houver variáveis de texto com esses nomes, verifique conflitos no Cloud Run antes da troca. Para reverter, restaure a revisão anterior. Na Central DISC, confira a origem e a chave. Em desktop e celular sem sessão, use convites distintos para vagas de teste ativas. Após nove grupos 4/3/2/1 e um 3/4/2/1, confira em NativeDisc os campos simulation=false, submittedAt, results com D=39, I=31, S=20, C=10 e analysis.profile=D/I.
