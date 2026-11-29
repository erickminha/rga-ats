# Sincronização do Banco de Talentos

O Google Apps Script extrai o currículo original, com OCR quando necessário. A aba **Respostas ao formulário 1** fornece o arquivo (J), a autorização registrada (K), o ID Origem (R) e o **Texto CV** integral (S). A planilha alimenta o ATS. A ficha no ATS permite consultar dados cadastrais, currículo, Texto CV, histórico de seleção e avaliações.

## Prévia, confirmação e relatório

Em **Configurações → Dados → Importações**, abra **Ver prévia da sincronização**. A prévia mostra alterações cadastrais, textos que podem ser gravados e linhas com motivo de revisão. Na primeira aplicação real ou no reprocessamento, registre autorização e backup antes de confirmar. Cada lote processa até 100 cadastros e até 100 textos. Gere outra prévia quando houver mudança na fonte, no vínculo ou quando o prazo expirar. A opção **Reprocessar também os registros com erro** faz nova tentativa das linhas que mantiveram a entrada anterior, após revisão.

Em **Banco de talentos → Sincronização**, confira o cursor, as linhas processadas, os erros, as transcrições gravadas e o estado da execução. O relatório administrativo apresenta número da linha e motivo, com referências restritas à sessão administrativa. Casos ambíguos ficam pendentes. Compare os registros na origem e no ATS antes de corrigir o vínculo.

O ATS usa a referência de importação do ID Origem e o arquivo do Drive. Um ID repetido pode ser resolvido quando o arquivo é único na planilha e já tem vínculo inequívoco com uma ficha no ATS. Um ID divergente e único, um arquivo partilhado ou um vínculo ainda sem comprovação exige revisão. Para respostas posteriores a `RGA_TALENT_DRIVE_ID_FROM`, sem ID, com aceite explícito e arquivo único, a rotina deriva um ID determinístico do arquivo. Cadastros antigos sem evidência ficam para revisão.

O hash de `TalentCvText` preserva o texto de origem e suas quebras de linha. Um texto válido pode ser atualizado mesmo quando nenhum campo cadastral mudou. Células vazias e erros de extração preservam a versão válida existente. Edições feitas na ficha têm precedência. A gravação de Texto CV depende de autorização vigente para armazenamento, da organização correta, do vínculo comprovado e da ausência de anonimização, restrição de retenção ou participação confidencial. Uma revogação segue a rotina existente de privacidade.

A importação valida o termo de consentimento registrado na origem antes de criar a autorização aplicável e conserva as revogações anteriores. A triagem e a mineração usam o Texto CV e evidências profissionais. Resumos salvos permanecem disponíveis na ficha como histórico protegido. Os flags e o processamento de geração de resumos foram retirados.

## Cópia privada de um currículo histórico

A ficha do talento oferece **Conferir currículo da planilha original** para perfis de recrutamento autorizados da organização configurada. O ATS cruza a referência de importação com o ID original e verifica na API do Drive se o documento pertence diretamente à pasta autorizada. A prévia apresenta a versão e o tamanho. A confirmação tem validade de 15 minutos. O vínculo exige consentimento vigente para armazenamento do perfil e cadastro sem bloqueio de retenção.

A conta de serviço precisa de permissão de leitura na pasta histórica; a aplicação pede o escopo Drive somente leitura para consultar metadados e baixar o arquivo. Em homologação, configure `RGA_RESUME_FOLDER_ID` e `RGA_RESUME_R2_BUCKET`. O nome autorizado deve coincidir com `S3_BUCKET`. Use o adaptador S3, o endpoint privado autenticado do R2 e as referências do Secret Manager para suas credenciais. Mantenha desativados o domínio público do bucket e os domínios personalizados. Configure o verificador de malware privado exigido pelos uploads em produção.

O arquivo original permanece no Drive. O ATS valida conteúdo, tamanho e integridade antes de vincular o documento, extrai o texto pelos mecanismos existentes e registra a proveniência da versão. Conteúdo idêntico já copiado para a mesma pessoa é ignorado. Alterações de conteúdo geram outra versão e preservam o currículo principal existente e os documentos de cada seleção. Referências ambíguas, atalhos, arquivos fora da pasta e formatos incompatíveis exigem revisão.

Em **Importações → Conciliação de currículos do Drive**, a prévia apresenta até cinco documentos por vez. A busca cruza os IDs do lote inteiro, exclui vínculos ambíguos e conta as pessoas sem autorização. Confirme a cópia ou confira os próximos cinco documentos. Após interrupção, gere outra prévia. Cada confirmação bem-sucedida registra um marcador; se a conexão cair entre a gravação e o marcador, a impressão do conteúdo evita repetir a versão. Use a ficha individual para conferir uma nova versão publicada posteriormente no mesmo arquivo do Drive. Um link novo na origem volta a aparecer como pendente.

## Execução diária e retomada

- Configure `RGA_TALENT_SYNC_ORG_ID`, `RGA_TALENT_SYNC_ADMIN_ID` e `RGA_TALENT_SHEET_ID` com a organização, a conta administrativa ativa e a fonte autorizada. Vincule `RGA_GOOGLE_SERVICE_ACCOUNT` por referência ao Secret Manager e limite o compartilhamento à planilha e à pasta autorizadas.
- Reuse os jobs do Cloud Scheduler. O POST diário em `/api/cron/rga-talentos` abre ou retoma a execução às 03h em São Paulo. O POST em `/api/cron/rga-talentos-processar` continua em páginas de 100 linhas a cada cinco minutos. Configure OIDC, e-mail e audiência compatíveis com o serviço Cloud Run.
- O cursor, as alterações e os totais são persistidos na mesma transação. Falhas temporárias retomam o mesmo lote com espera crescente. Mudança na identidade ou ordem da fonte interrompe a execução para nova leitura. As leituras pedem o escopo Google somente leitura e limitam cada resposta a 32 MiB.
- Habilite `RGA_TALENT_SYNC_DAILY=true` depois que a RGA aprovar a prévia, o backup e a primeira execução. Consulte o Scheduler para verificar o próximo disparo efetivo. O [procedimento de homologação](rga-fechamento-final-modulo-5.md) descreve a ordem de implantação, a conferência das dependências e a recuperação.
