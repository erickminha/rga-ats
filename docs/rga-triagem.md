# Triagem e busca na vaga

## Operação

Em **Vagas**, abra uma vaga em andamento e selecione **Triagem relâmpago**. A fila traz candidaturas ativas de prospecção, candidatura e triagem, começando pela mais antiga. O texto destaca termos do título e dos critérios da vaga. Quando disponível, **Ver PDF** abre o arquivo privado da candidatura. **Pular por enquanto** mantém a participação na fila para a próxima sessão.

| Atalho | Efeito |
| --- | --- |
| A | Emite um convite oficial de sete dias, envia por e-mail e move para Avaliação DISC. |
| B | Encerra a participação com motivo administrativo Banco de talentos. Preserva o cadastro e as preferências de privacidade. |
| R | Abre os motivos de reprovação. Escolher um motivo confirma o encerramento e mantém a automação de rejeição configurada na organização. |

O envio exige um endereço utilizável, origem pública, transporte de e-mail, DISC oficial habilitado e a etapa Avaliação DISC ou DISC do tipo ONSITE. Quando o envio falha, a fila mantém o candidato e o convite é cancelado. Se o envio ocorreu e a mudança de etapa falhou, confira o perfil antes de agir novamente.

## Busca e identidade

A migração aditiva `20261214090000_talent_pt` usa as extensões `unaccent` e `pg_trgm`, o dicionário português e índices GIN. A construção dos índices pode levar tempo e bloquear escritas em tabelas grandes. Planeje a aplicação antes de publicar a versão.

O cadastro compara CPF, e-mail, WhatsApp e telefone dentro da organização. Informe dados do próprio candidato. As referências do currículo podem conter contatos de terceiros. Conflitos e possíveis duplicatas históricas precisam de revisão. Nenhum cadastro antigo é apagado pela migração.

No perfil, confira as candidaturas anteriores. **Reaproveitar DISC anterior** registra a confirmação, a origem, a finalidade, a data e o responsável. O atalho exige avaliação concluída e datada há menos de seis meses, respeita um prazo configurado mais curto e preserva resultados atuais.

## Copiloto

Abra a busca e pergunte “Quem falta responder o DISC na vaga de Mecânico?”. Confira os nomes antes de clicar em **Cobrar pendentes**. O sistema confere cada convite novamente e limita a cobrança a uma tentativa por convite em 24 horas. O lembrete orienta a abrir o convite original, preservando o link individual e o rascunho.

Também é possível perguntar sobre DISC respondidos, entrevistas de hoje ou futuras, pessoas já entrevistadas, pareceres e referências pendentes e candidaturas sem movimentação há sete dias. Use o título da vaga para restringir o resultado.

A classificação via Groq usa a configuração existente do assistente, com `RGA_ASSISTANT_ALLOW_EXTERNAL_AI=true`, `RGA_ASSISTANT_PROVIDER=groq`, `RGA_ASSISTANT_MODEL` compatível com JSON Schema estrito e `RGA_ASSISTANT_TOKEN`. A pergunta é enviada ao provedor quando habilitado. Evite dados pessoais na pergunta. A identificação das candidaturas e o envio dos lembretes são locais. Há interpretação local para consultas comuns quando o provedor está desligado ou indisponível.

## Conferência em ambiente descartável

Use dois workspaces fictícios, um SMTP de captura local e PostgreSQL descartável. A suíte recria o schema de `TEST_DATABASE_URL` e aceita apenas banco local com “test” no nome. Os testes do épico ficam em `tests/epic-two.test.ts`.

1. Em desktop e mobile, abra o PDF da primeira candidatura e volte para o texto. Aplique A, B e R a pessoas diferentes. Confira os três destinos e um único convite no SMTP.
2. Compare os IDs retornados por “auxiliares”, “Auxiliar” e “auxiliar”. Verifique “joao” em um cadastro com João.
3. Tente cadastrar a mesma pessoa com o CPF pontuado e um WhatsApp com e sem +55. Confira o bloqueio e inspecione o histórico de duas vagas no mesmo perfil.
4. Reaproveite o DISC recente e confira a origem na ficha. Verifique que o atalho desaparece.
5. Pergunte sobre pendentes e cobre o lote. Confira o SMTP, o histórico do candidato e a ausência de convites de outras organizações.
