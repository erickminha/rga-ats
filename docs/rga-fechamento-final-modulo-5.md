# RGA ATS — Fechamento técnico final do módulo 5

Revisão consolidada no [PR #63](https://github.com/erickminha/rga-ats/pull/63), de `codex/rga-modulo5-integracao` para `homolog`. A validação descrita usa PostgreSQL descartável e dados sintéticos. A homologação depende de publicação, validação operacional na revisão publicada e aceite expresso da RGA.

## Diagnóstico e prévia de conciliação

Leituras em 29/11/2026 na aba **Respostas ao formulário 1** e na branch Neon `homolog`, restrita à organização RGA. A análise comparou o ID Origem (R), o vínculo persistido do arquivo do Drive (J), a autorização vigente no ATS e hashes do Texto CV integral (S). Nome, telefone e e-mail ficaram fora da correspondência. Os resultados abaixo agregam os motivos. Nenhum currículo real foi usado como fixture, divulgado nas evidências ou enviado ao Groq.

| Fonte | Medida | Total |
| --- | --- | ---: |
| Sheets | Respostas com dados | 2.231 |
| Sheets | Células de Texto CV preenchidas e válidas | 2.223 |
| Sheets | Células de Texto CV vazias | 8 |
| Sheets | Linhas com ID Origem ausente | 8 |
| Sheets | Linhas pertencentes a grupos de ID Origem repetido | 162 |
| Sheets | Linhas com arquivo do Drive repetido | 0 |
| Neon | Profissionais cadastrados | 2.196 |
| Neon | Elegíveis pela autorização vigente, sem bloqueio de retenção ou anonimização | 2.178 |
| Neon | Com Texto CV no ATS | 2.171 |
| Neon | Elegíveis sem Texto CV no ATS | 7 |
| Neon | Sem autorização aplicável | 18 |
| Neon | Última execução observada | `PARTIAL` |
| Neon | Linhas processadas, erros e pendências nessa execução | 2.229 / 70 / 50 |

A execução registrada terminou às 04h50 de São Paulo. Seus 70 erros e 50 registros pendentes são contadores do código então publicado e podem se sobrepor. A prévia abaixo examina o estado atual das duas fontes e agrupa cada linha uma vez.

| Resultado por linha de origem | Linhas | Evidência e tratamento |
| --- | ---: | --- |
| Transcrição idêntica, com referência direta ou arquivo único confirmado | 2.043 | Referência conciliada e hash do texto integral igual nas duas fontes. |
| ID de origem repetido e transcrição idêntica pelo arquivo único já vinculado | 128 | A referência anterior do ATS e o arquivo identificam a ficha. As 128 transcrições já estão gravadas e têm o mesmo hash. A sincronização usa o vínculo existente nas atualizações. |
| ID repetido com arquivo sem referência confirmada no ATS | 34 | Requer evidência independente de identidade. A rotina bloqueia a escrita por esse ID. |
| Texto vazio em ficha elegível e conciliada | 7 | A célula S precisa de transcrição válida. A rotina preserva o texto existente quando houver. |
| Texto vazio sem ID nem vínculo confirmado | 1 | Requer revisão do arquivo, da identidade e da autorização antes da importação. |
| Cadastro conciliado sem autorização vigente aplicável | 17 | Fora do processamento de Texto CV e da mineração. |
| ID único sem cadastro conciliado | 1 | Requer verificar a referência e as evidências usadas para cadastrar ou vincular. |
| **Total** | **2.231** | **2.171 textos idênticos conciliados.** |

O cadastro restante do Neon sem referência exata na planilha exige conferência administrativa. A contagem por arquivo concilia os 2.171 textos existentes. Restam 52 células preenchidas, das quais 17 pertencem a cadastros sem autorização aplicável, 34 têm identidade ambígua e uma tem ID sem cadastro confirmado. Exceções são visíveis no relatório administrativo após a publicação. A leitura foi a prévia técnica. A aprovação, o backup e a execução real continuam pendentes.

## Texto CV e mineração

- O Apps Script existente extrai e executa OCR. Sheets fornece o texto ao ATS. O ATS grava `TalentCvText` com quebras de linha e hash. O banco executa pesquisa lexical sobre o texto. Compare o relatório de sincronização e a [operação do Banco de Talentos](rga-sincronizacao-talentos.md).
- A sincronização usa páginas de até 100 linhas, cursor, autoria, lease e reprocessamento administrativo após prévia selada. Mudanças de OCR são detectadas mesmo com cadastro estável. Uma célula vazia ou inválida preserva o texto válido. Autorizações revogadas, retenção, anonimização, confidencialidade e isolamento são aplicados antes da gravação e da mineração. A rotina preserva alterações da recrutadora.
- A geração de resumos, seu enfileiramento, o processamento no cron e as ações de geração da ficha e do Drive foram retirados. `TalentSummary` continua disponível como histórico protegido. As buscas consultam o cadastro e as fontes de currículo autorizadas.
- **Banco de Talentos → Busca** usa os filtros existentes por pessoa, localidade, cargo, experiência, formação e competência. O campo geral pesquisa inclusive certificações, CNH e palavras do Texto CV. Dados históricos administrativos continuam acessíveis por autorização do ATS. A busca de conteúdo curricular e a inclusão no funil exigem autorização aplicável.
- **Assistente RGA** interpreta a solicitação profissional em linguagem natural. **Mineração de talentos** mostra os critérios editáveis, aceita busca local e abre as evidências da ficha. Na ficha da vaga, a ação usa os critérios de seleção já registrados, requisitos e atividades da descrição. A seleção individual ou coletiva reutiliza a inclusão no funil, com etapa inicial e confirmação humana.
- PostgreSQL pré-seleciona até 180 perfis elegíveis pelos termos e equivalências profissionais documentados em `src/lib/assistant-search.ts`. O ATS procura trechos por requisito e ordena pela quantidade de evidências profissionais encontradas. Há 12 resultados por página. Menção, evidência encontrada, declaração negativa explícita e requisito não localizado têm rótulos distintos. A busca é lexical, depende da redação e pode omitir equivalentes fora do repertório. A quantidade de evidências ordena a lista. A decisão continua com a recrutadora.
- O Groq examina até quatro perfis por padrão, configurável por `RGA_ASSISTANT_MINING_CANDIDATES` de 0 a 12. O corpo leva no máximo 24 excertos, reduzidos a vocabulário profissional, com identificadores numéricos temporários. A consulta original e os currículos inteiros ficam no ATS. A resposta fornece rótulos de contexto validados contra os excertos enviados. Os trechos originais para conferência vêm do banco. Critérios protegidos, instruções no currículo e texto do provedor ficam fora da seleção e da execução de ações.
- O modelo vem da configuração administrativa. O Assistente usa as cotas diárias e mensais existentes e o orçamento adicional de requisições e tokens do Groq quando definido. Timeout de oito segundos, HTTP 429, falhas e ausência de configuração preservam o resultado local. A auditoria guarda tempo local, tempo total, contagem encaminhada e tokens informados pelo provedor, sem guardar o payload. A mineração revalida autorização a cada busca e não usa cache de texto curricular.

## Integração e migrações

| Frente | Revisão incorporada |
| --- | --- |
| Base consolidada | PR #63 em `769d0c443d39f0a408bb2841319710d08053a200`, base `homolog` em `e314cb2`. |
| Comercial, financeiro e garantia | PR #55. Incorporados `bfb40fe` e `508ea5f7aa27e871860f51bc0e1540a570ae6cfc` como `ebd7549` e `fe35ff1`. O seletor permite percentual da administração ou percentual específico sobre o salário. A proposta aceita e o contrato conservam o cálculo aprovado. |
| Admissão, garantia e desempenho | PR #62 em `d22339e`, já presente no #63. O início efetivo alimenta a garantia do contrato vinculado. Admissão, garantia, reposição e avaliações conservam as chaves existentes. |
| Auditoria funcional | PR #58. Incorporado o ajuste de agenda `0f94419` em `b325e09`. |
| DISC e operação | PRs #43, #44, #45, #46, #47 e #53 reaproveitados pela integração anterior. |
| Texto CV | `20261129160000_talent_cv_search` acrescenta índices GIN de pesquisa textual e trigramas. Mantém o esquema e o conteúdo das tabelas. |

O ciclo reutiliza `Contact`, `ImportRef` e `ConsentRecord` para identidade e autorização, `TalentCvText` para texto e hash, `TalentSyncRun` para cursor e divergências, `StoredFile` para documentos e `Event` para auditoria. A inclusão usa `Posting`, `Stage` e `Opportunity`. Os modelos comerciais, a admissão, a garantia vinculada à contratação e as avaliações permanecem compartilhados pelos fluxos já integrados.

A base publicada requer seis migrações da revisão, em ordem. Comercial `20261128160000_rga_commercial`, garantia `20261128161000_rga_commercial_warranty_origin`, DISC `20261128190000_rga_independent_native_disc`, tarefas `20261128194000_rga_task_operations`, admissão `20261129142000_rga_admission` e busca do Texto CV `20261129160000_talent_cv_search`. O banco novo aplicou 58 migrações. O ensaio de atualização aplicou primeiro o esquema anterior, inseriu registros sintéticos e verificou, após a migração, vínculo entre vaga e participação, edição cadastral, autorização, texto com quebras, resumo revisado, histórico e cursor. O verificador confirmou a validade dos índices.

O plano diretor e os dez prompts do módulo 6 conservam a versão de `homolog`. O blob Git de `docs/rga-modulo-6-plano-diretor.md` continua `741d960ca628b07429095d0ea69e24afad5d4769`.

## Validação dos ciclos

| Ciclo | Evidência local | Verificação em homologação |
| --- | --- | --- |
| 5A | Seis cenários sintéticos, busca convencional e por linguagem natural, requisitos de vaga, evidências, ficha, PDF privado, inclusão e isolamento. Testes de alteração de OCR, revogação e erro de origem. | Executar primeira rodada aprovada e próxima diária, validar recuperação e a abertura autorizada de um original. |
| 5B | Regressões de DISC independente, triagem, referências, versões de parecer, comparação e aprovação de finalistas. Evidências da jornada anterior do #63 preservadas. | Confirmar referência da chave e executar convite, resposta, revisão, parecer e aprovação sintéticos. |
| 5C | Regressões de cadastro, publicação, funil, agenda, tarefas, comunicação e controle de envio. | Confirmar horário, Scheduler e canais em ambiente de teste autorizado. |
| 5D | Regressões de proposta percentual, centavos, contrato, vaga, recebimento, cobrança simulada, nota, exportação e garantia. | Validar parâmetros comerciais, armazenamento e permissões no ambiente publicado. |
| 5E | Regressões com admissão posterior à contratação, documento privado, garantia única e avaliações em 30, 45, 60 e 90 dias. | Conferir checklist, perfis e devolutivas em fichas sintéticas. |
| 5F | Evidências de jornadas desktop e celular do PR #63 e teste de regressão integral na revisão final. | A Rayane percorre descoberta → seleção → admissão → financeiro → garantia na revisão publicada. A RGA registra o aceite. |

Cenários de mineração em 1440 × 960 e 390 × 844. Auxiliar administrativo, auxiliar de estoque, técnico em eletrônica, assistente contábil, profissional de atendimento e liderança operacional. Foram incluídos dados incompletos, interesse sem experiência comprovada, negativa explícita, cidade divergente, ausência de autorização e isolamento. A suíte simulou uma chamada Groq com 151 tokens informados para um perfil e uma resposta 429 que conservou a lista local. Em Chromium, a contingência funcionou com o provedor desativado e o PDF sintético foi entregue com `private, no-store`.

O Chromium também percorreu o fluxo comercial integrado com contrato calculado sobre percentual do salário, recebimento parcial e quitação, nota privada, CSV, contratação, admissão efetiva, conferência de documento, programação de desempenho, garantia única e reposição. A validação móvel abriu a oportunidade e os indicadores financeiros. O Assistente abriu pelo menu mesmo com o Groq desativado e fechou a busca ao abrir a ficha. A medição da busca local com os dados sintéticos registrou 15 consultas, média de 34 ms e p95 de 62 ms no servidor. A latência do Neon e do Groq na revisão publicada fica para a homologação.

A instalação com `npm ci`, `npx prisma validate`, `npm run typecheck`, `npm test` e `npm run build` foram executados com PostgreSQL 16 descartável. A suíte da revisão contém **1.120 testes em 109 arquivos**. Os cenários de geração de resumo retirados foram substituídos por cobertura de preservação histórica, autorização, OCR e mineração. Os fluxos 5D e 5E usam a mesma proposta percentual e conservam o valor do contrato na admissão.

[Mineração em desktop](evidencias-modulo-5-final/mineracao-desktop.png) · [Mineração em celular](evidencias-modulo-5-final/mineracao-celular.png) · [Contrato e garantia em desktop](evidencias-modulo-5-final/contrato-garantia-desktop.png) · [Financeiro em celular](evidencias-modulo-5-final/financeiro-celular.png) · [Evidências da integração anterior](rga-fechamento-modulo-5.md) · [Matriz de aceite operacional](rga-aceite-operacional.md)

## Dependências e preparação da homologação

| Dependência | Conferência nesta revisão | Gate operacional |
| --- | --- | --- |
| Cloud Build e Cloud Run | `Dockerfile`, scripts, entrada de migração e build local conferidos. A tentativa HTTPS ao endereço proposto de homologação recebeu 403 do proxy do ambiente. | Identificar trigger e revisão atuais, reter imagem anterior, validar digest, porta, conta do serviço, logs e referência das migrações do destino. |
| Neon | Leitura restrita na branch `homolog`. Migrações e atualização testadas no PostgreSQL descartável. | Registrar o ponto de restauração aprovado e validar a restauração em destino isolado. |
| Cloud Scheduler | Rotas, autenticação e progressão testadas localmente. Histórico Neon confirma execução anterior. | Conferir jobs de 03h e cinco minutos, timezone, OIDC, audiência, próxima execução e retentativas. |
| Google Sheets e Drive | Aba e contagens confirmadas em leitura. Arquivos conciliados por referência, sem download de currículos reais. | Conferir acesso de leitura da conta de serviço e abertura autorizada com o perfil da Rayane. |
| Cloudflare R2 e ClamAV | Bucket `rga-ats-homolog` com domínio gerenciado desativado, sem domínio personalizado e descarte de multipart incompleto em sete dias. Scanner e acesso privado exercitados com arquivos sintéticos. | Testar upload, rejeição de arquivo de teste, download privado e disponibilidade do scanner na revisão publicada. |
| Resend | Domínio `consultoriarga.com.br` verificado, envio habilitado. A suíte usou transporte simulado. | Conferir a referência ao remetente e testar com destinatário interno expressamente autorizado. |
| Groq | Modelo configurável, cotas, delimitação do payload, resposta válida e 429 testados com provedor simulado. | Rodar teste sintético no modelo efetivo e conferir cotas, latência, tokens e retenção aprovada no painel. |
| Secret Manager | Código e nomes esperados de integração revisados. | Validar referências e permissões mínimas, sem exibir valores. |
| DISC | [Chave e autorização documentadas](rga-disc-chave-historica.md). Regressões com dados fictícios. | Conferir a versão configurada no Cloud Run e executar convite sintético. |

### Implantação única em homologação

1. A RGA aprova a revisão exata do #63. Confirme o projeto `rga-ats-homolog`, o serviço `rga-ats` e a região `us-west1`. Confirme a branch Neon usada por `DIRECT_URL` e `DATABASE_URL` sem imprimir referências sensíveis.
2. Registre o digest da imagem anterior, a revisão e o tráfego no Cloud Run. Confira os jobs existentes em leitura, inclusive a continuidade da sincronização. Drene uma execução em andamento e pause os jobs de escrita com autorização. Registre a prévia real, o ponto de restauração e o backup antes de qualquer reprocessamento.
3. Execute o Cloud Build existente sobre o SHA aprovado. Mantenha o digest da imagem. Aplique `npm run db:deploy` à branch de homologação em uma etapa controlada, ou use a entrada de migração do contêiner na revisão de teste sem tráfego. Use somente um desses responsáveis pela migração. Verifique o ledger de migrações e a integridade dos índices.
4. Crie uma revisão de homologação sem tráfego inicial, preservando as referências atuais de segredos, a conta de runtime e o scanner. Confira saúde, autenticação, isolamento e acesso aos serviços com dados fictícios. Registre revisão, digest, evidência e resultado. Promova o tráfego de homologação após essa checagem.
5. Após autorização expressa para escrever, confirme os lotes aprovados no perfil administrativo. Compare os totais por motivo e preserve a lista de exceções. Reative os jobs existentes quando a primeira execução aprovada terminar. Use os endpoints e a identidade já cadastrados.
6. Execute o checklist abaixo. Registre a aprovação RGA com revisão, data e responsável antes de marcar o módulo como homologado.

### Rollback

1. Em regressão, pause os jobs de sincronização e os outros jobs afetados pelo fluxo. Registre revisão, falha e últimas gravações. Reencaminhe o tráfego de homologação para a revisão anterior identificada e verifique autenticação, funil e download protegido.
2. Preserve tabelas, índices e histórico. As migrações são aditivas. Compare o ledger e os registros criados depois do ponto de corte. Caso seja preciso voltar a uma revisão que gera resumos, mantenha suas flags de geração desativadas e o worker suspenso. Confirme os controles de Texto CV e revogação da revisão de destino antes de retomar o tráfego.
3. Se a recuperação exigir restauração de dados, teste primeiro em branch Neon isolada a partir do backup aprovado. Concilie alterações posteriores e objetos no R2. Reaponte a aplicação somente após autorização e comparação de integridade. Retome os jobs na revisão aprovada e confira a próxima execução.

### Checklist de homologação

- [ ] Revisão do #63 aprovada, build único com SHA e digest registrados.
- [ ] Backup e procedimento de restauração conferidos, seis migrações aplicadas, revisão anterior disponível.
- [ ] Configuração Cloud Run, Secret Manager, R2, ClamAV, Resend e Groq verificada na revisão publicada.
- [ ] Prévia real aprovada, condições da primeira sincronização registradas, exceções administrativas classificadas e próxima diária verificada.
- [ ] Rayane valida desktop e celular, busca por vaga, abertura de ficha e PDF autorizado, inclusão sem duplicidade e negativa entre organizações.
- [ ] DISC com chave aprovada, entrevista, parecer, comunicação e tarefas exercitados com dados sintéticos.
- [ ] Proposta percentual, aceite, contrato, financeiro, nota, admissão, garantia, reposição e avaliação conferidos com dados sintéticos.
- [ ] RGA registra aceite expresso da jornada publicada.
