# Homologação operacional RGA ATS — 03/12/2026

Base consultada: `homolog`, commit `d91d780c5b7e54466ba68a9dda6f75822ee46090`. Revisão publicada ainda não confirmada. Executar um passo por vez, com confirmação do responsável, no perfil correspondente e com dados fictícios. Não enviar mensagens a pessoas reais, nem expor vagas fictícias a candidatos reais. Não alterar código nem implantar nesta rodada.

## Controle de aceite

| ID | Teste | Situação |
|---|---|---|
| H01 | Recrutadora: abertura de vaga, vínculo com empresa e anúncio institucional; PNG, texto, link de candidatura | Iniciado, aguardando evidência |
| H02 | Cliente: link de acompanhamento da vaga, atualização de etapas e permissões | Não testado |
| H03 | Candidato: cadastro fictício no banco, extração e sincronização pelas planilhas, consentimento, currículo e duplicidade | Não testado |
| H04 | Recrutadora: busca e inclusão na vaga, triagem, agendamento, entrevista, ficha e histórico | Não testado |
| H05 | Candidato: link DISC e resposta com instrumento autorizado para teste; recrutadora: revisão humana | Não testado |
| H06 | Recrutadora: parecer editável, referências e verificações complementares quando legalmente cabíveis, revisão, emissão e versionamento | Não testado |
| H07 | Cliente: compartilhamento autorizado de parecer/finalistas, retorno do gestor, aprovação/reprovação; contratação e encerramento separados | Não testado |

## Backlog inicial

| ID | Tipo | Achado e critério de aceite | Situação |
|---|---|---|---|
| BL-001 | Melhoria | `src/components/rga-productivity.tsx`: PNG utiliza texto e cores RGA, mas não desenha o logotipo gráfico oficial. Conferir em tela; incorporar marca institucional com legibilidade. | Lacuna confirmada no código; teste pendente |
| BL-002 | Evolução | Link de acompanhamento já existe em `src/app/(app)/postings/[id]/page.tsx` e `src/app/share/[token]/page.tsx`. Validar triagem, entrevistas realizadas, etapa com gestor, decisões, reprovações e encerramentos. Mostrar contagens e informações pertinentes; nomes somente quando autorizados e necessários; preservar expiração/revogação e ocultar notas internas. | Parcialmente existente; teste pendente |
| BL-003 | Homologação / eventual melhoria | `src/components/opinion-editor.tsx`: editor interno antes do PDF versionado já existe. Testar revisão humana, edição e persistência, inclusão manual de referências e verificações pertinentes, reemissão e compartilhamento. Avaliar DOCX se a edição interna não atender. Não publicar resultado de IA sem aprovação humana. | Existente no código; teste pendente |

## Registro por teste

Revisão publicada, perfil, operação, esperado versus observado, tempo, cliques, digitação repetida, dependência de planilha, evidência sem dados pessoais e classificação: aprovado / aprovado com ressalvas / bloqueado / não testado. Não publicar tokens, documentos pessoais ou credenciais. Priorizar redução de trabalho da recrutadora e eliminação de controles paralelos. Nenhuma etapa aprovada sem confirmação operacional.

## Referências

- [Matriz de aceite](rga-aceite-operacional.md)
- [Guia de recrutamento](guia-recrutamento-rga.md)
- [Fechamento 5B/5C](rga-fechamento-5b-5c-operacional.md)
- [Plano revisado](rga-plano-revisado.md)

## H01 — execução inicial

Entrar como recrutadora, criar vaga fictícia de Assistente Administrativo em cliente de teste, salvar rascunho, abrir Gerar anúncio da vaga, validar prévia. Só publicar caso o ambiente de teste não exponha a oportunidade a pessoas reais. Depois revisar texto e exportar PNG, conferir marca e campos; não divulgar externamente. Aguardar relato do responsável.
