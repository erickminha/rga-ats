# H05 e H06 — DISC e parecer profissional

Base de implementação: `homolog` em `1c49c28cd6aaee0822a4c6a1fc94d92d77daa57a`. Escopo de BL-025 a BL-027 conforme o prompt da branch documental.

## BL-025 — DISC

A ficha mostra convite, preenchimento, pendência de revisão, resultado revisado, expiração, cancelamento e inconclusão. A Central mantém os registros anteriores e oferece revisão contextual. Uma submissão com a mesma ordem nos dez grupos fica inconclusiva no servidor. Respostas, estado e evento são preservados. O alerta não implica conclusão sobre a pessoa. A ocorrência pode ser revisada e um novo convite mantém a tentativa anterior no histórico, sem gerar pontuação, interpretação ou recomendação para a ocorrência inconclusiva.

A simulação é identificada e fica fora do preenchimento do parecer. As condições para simulação e uso real permanecem as do ADR. O lançamento de convites reais exige versão, autorização/licença, chave verdadeira e vetores de conferência. O material de workflow e o script integral foram consultados. A chave oficial, autoria, edição e licença do instrumento permanecem sem comprovação. A análise metodológica continua no PR separado.

## BL-026 e BL-027 — Parecer

A aba de configuração do Autocrat de `PARECERES` associa os jobs Parecer ao Google Doc **Parecer de Candidato novo 1**. O DOCX usa uma cópia sanitizada do modelo em branco, com imagens da marca, faixas, Roboto, margens A4 e ordem dos quadros. O PDF usa os mesmos elementos e campos, com paginação variável para texto longo. O título flutuante do Word foi normalizado para evitar sobreposição na exportação. As seções de entrevista, formação, trajetória, instrumentos, perfil, referência, verificações autorizadas e conclusão são preservadas. Atributos pessoais sem pertinência profissional, textos de aptidão pré-fixados e marcadores do Autocrat foram retirados.

O export `GS.txt` confirma salvamento de rascunho e sinalização do Autocrat só após a conclusão explícita. A planilha disponível de respostas DISC vincula os campos de comportamento esperado e avaliação de perfil a cabeçalhos que diferem das posições relatadas. O ATS mapeia pelo significado de cada campo e usa o resultado autorizado e revisado localmente para perfil, interpretação, forças e pontos de atenção. A formação, experiência, competências, entrevista e requisitos vêm dos registros disponíveis. Referências são escolhidas pela equipe. Campos ausentes aparecem no editor, e a conclusão depende de revisão humana.

O rascunho salvo pode ser exportado em DOCX. A reimportação é local no navegador e aceita texto dos campos identificados na revisão atual da mesma participação. A equipe compara, aplica e salva as alterações. Após confirmação humana, DOCX e PDF internos usam a mesma versão registrada. O compartilhamento preserva a seleção autorizada e a redução de dados. A imagem de referência interna exige confirmação de autorização e ocultação de dados desnecessários. Ela é convertida para PNG sem metadados e guardada no armazenamento privado, vinculada à pessoa para retenção e exclusão. Verificação complementar continua opcional, com finalidade, autorização e fundamento exigidos quando preenchida.

## Validação operacional restante

O bloqueio da metodologia real de BL-024 permanece até conferência da chave no ambiente autorizado. BL-023 continua sujeito ao teste específico do arraste após publicação. O aceite visual do parecer e a avaliação operacional de H05/H06 cabem à RGA, com dados fictícios antes de qualquer envio. O Cloud Build fica a cargo do responsável.

## Evidências técnicas de 06/12/2026

- TypeScript, build de produção e suíte com 1.115 testes em 107 arquivos, aplicando migrações do zero em PostgreSQL local isolado.
- Chromium a 1440 e 390 px, com conta ADMIN fictícia. A submissão repetitiva gerou aviso, registro inconclusivo e revisão sem pontuação. A nova tentativa fechou o questionário, apareceu como pendente na ficha e exibiu a origem simulada após a revisão.
- Com dados de entrevista e currículo fictícios, o rascunho preencheu formação, histórico, experiência, entrevista, competências, instrumentos e conclusão registrada. A síntese simulada ficou vazia. O navegador baixou o DOCX, importou texto editado, anexou imagem fictícia autorizada e emitiu a mesma conclusão em DOCX e PDF versionados após confirmação.
- Inspeção visual do modelo em branco, de DOCX renderizado e de PDFs A4 curtos e longos. O PDF testado tinha logotipo, faixas, quadro de referência e conclusão revisada. Os anexos fictícios não fazem parte do template nem de versões públicas.
