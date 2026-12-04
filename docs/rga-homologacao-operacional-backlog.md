# Homologação operacional RGA ATS — 03/12/2026

Base consultada: `homolog`, commit `d91d780c5b7e54466ba68a9dda6f75822ee46090`. Revisão publicada ainda não confirmada. Executar um passo por vez, com confirmação do responsável, no perfil correspondente e com dados fictícios. Não enviar mensagens a pessoas reais, nem expor vagas fictícias a candidatos reais. Não alterar código nem implantar nesta rodada.

## Controle de aceite

| ID | Teste | Situação |
|---|---|---|
| H01 | Recrutadora: abertura de vaga, vínculo com empresa e anúncio institucional; PNG, texto, link de candidatura | Executado parcialmente; WhatsApp aprovado, ajustes e segurança pendentes |
| H02 | Cliente: link de acompanhamento da vaga, atualização de etapas e permissões | Não testado |
| H03 | Candidato: cadastro fictício no banco, extração e sincronização pelas planilhas, consentimento, currículo e duplicidade | Não testado |
| H04 | Recrutadora: busca e inclusão na vaga, triagem, agendamento, entrevista, ficha e histórico | Iniciado: seleção individual; demais ações não testadas |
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
