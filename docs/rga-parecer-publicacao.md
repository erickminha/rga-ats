# Entrevista e parecer RGA

No perfil da participação, revise a ficha de entrevista e salve as observações. As correções ficam vinculadas à entrevista. A geração preenche campos vazios com as informações salvas e preserva a recomendação da equipe. A ausência de uma verificação ou de DISC válido não equivale a resultado negativo.

O texto do parecer é salvo após 1,5 segundo de inatividade. Antes da confirmação, a aba guarda uma cópia temporária por usuário, organização e participação, recuperável por até uma hora. Se a revisão do servidor mudar, compare as alterações antes de continuar. Imagens exigem autorização e salvamento manual. O editor solicita finalidade, autorização e fundamento ao registrar uma verificação complementar.

A emissão RGA usa a mesma divisão de blocos no Word e no PDF. Se a estimativa exceder duas folhas A4, resuma os blocos mais longos. Instale Roboto para conferir o Word. Edições externas e substituições de fontes podem alterar a paginação.

## Configuração da publicação

- A migração aditiva `20261214140000_opinion_delivery` guarda o identificador reservado no Drive e a data do aceite por versão.
- Configure `AUTH_URL` com a origem HTTPS pública do ATS.
- Para usar Groq, configure `RGA_ASSISTANT_ALLOW_EXTERNAL_AI=true`, `RGA_ASSISTANT_PROVIDER=groq`, `RGA_ASSISTANT_MODEL` com suporte a JSON Schema estrito e `RGA_ASSISTANT_TOKEN` no gerenciador de segredos. Sem resposta válida, o editor mantém um rascunho local baseado nos registros.
- Use `RGA_OPINION_GOOGLE_SERVICE_ACCOUNT` com o JSON da conta de serviço de escrita. Habilite a API do Drive e conceda acesso de criação na pasta de um Drive compartilhado. O escopo solicitado é `drive.file`. A conta de importação continua separada.
- `RGA_OPINION_DRIVE_FOLDERS` mapeia organização, vaga e empresa aos IDs já existentes. Confira as permissões herdadas da pasta antes de habilitar o acesso do cliente. Exemplo com identificadores fictícios

```json
{"orgId":{"postingId":{"clientId":"clientCompanyId","folderId":"idDaPastaDaVaga"}}}
```

## Entrega e recuperação

**Aprovar e publicar parecer** confirma a revisão humana. A participação precisa estar ativa, em etapa de finalista, vinculada a vaga publicada e empresa ativa. O PDF do cliente leva identificação, formação, histórico, experiência, competências e recomendação. Confira os campos de texto livre antes de compartilhar. A ação mantém as permissões da pasta e disponibiliza o link temporário do portal para cópia manual se o navegador bloquear a área de transferência.

Em caso de falha após emissão, repita a publicação sem editar o parecer. A mesma versão reutiliza o identificador reservado no Drive. Um link novo pode ser emitido. O aceite pelo portador do link registra o recebimento da versão e não autoriza contratação. Editar o parecer invalida o acesso à versão anterior pelo portal. Revogar o link não remove o arquivo do Drive. Gerencie arquivos e permissões do Drive separadamente.

## Espelhamento e entrega de e-mail

A migração aditiva `20261214160000_google_mirror_resend` registra na fila as novas alterações de candidatos, participações e etapas. A publicação libera o portal e agenda a cópia do parecer no Drive. A primeira tentativa ocorre após a resposta ao navegador. O Neon é a fonte dos dados. Não há carga retroativa automática.

- Defina `RGA_WORKSPACE_ID` para a organização atendida pelo worker. Para Sheets, habilite a API, defina `RGA_MIRROR_SHEET_ID` e conceda acesso de edição à conta de escrita em uma planilha exclusiva da organização. Crie a aba `ATS` com capacidade suficiente. Reserve A:F a partir da linha 2. Use outra aba para ordenar e filtrar, pois cada chave reutiliza a linha atribuída.
- No Cloud Run, agende uma chamada a `/api/cron/google-mirror` a cada cinco minutos com o cabeçalho `Authorization: Bearer <CRON_SECRET>`. Cada execução processa até 12 itens. Após seis falhas, verifique os itens `FAILED` de `GoogleMirror` pelo `orgId` e corrija as permissões ou a capacidade da planilha antes de reenfileirar. Preserve a chave e o número da linha.
- Para correlacionar envios pela API do Resend, defina `RESEND_API_KEY`, `EMAIL_FROM` e `RESEND_WEBHOOK_SECRET`. Se configurado, `SMTP_URL` tem prioridade e os envios por SMTP ficam sem essa correlação. Cadastre `POST /api/email/resend` para `email.delivered`, `email.opened`, `email.bounced` e `email.complained`.
