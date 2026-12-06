# H05 e H06 — DISC e parecer profissional

Base de implementação: `homolog` em `1c49c28cd6aaee0822a4c6a1fc94d92d77daa57a`. Escopo de BL-025 a BL-027 conforme o prompt da branch documental.

## BL-025 — DISC

A ficha mostra convite, preenchimento, pendência de revisão, resultado revisado, expiração, cancelamento e inconclusão. A Central mantém os registros anteriores e oferece revisão contextual. Uma submissão com a mesma ordem nos dez grupos fica inconclusiva no servidor. Respostas, estado e evento são preservados. O alerta não implica conclusão sobre a pessoa. A ocorrência pode ser revisada e um novo convite mantém a tentativa anterior no histórico, sem gerar pontuação, interpretação ou recomendação para a ocorrência inconclusiva.

A simulação é identificada e fica fora do preenchimento do parecer. As condições para simulação e uso real permanecem as do ADR. O lançamento de convites reais exige versão, autorização/licença, chave verdadeira e vetores de conferência. O material de workflow foi consultado. A fonte integral da correção metodológica e a chave usada no instrumento legado não foram confirmadas.

## BL-026 e BL-027 — Parecer

A aba de configuração do Autocrat de `PARECERES` associa os jobs Parecer ao Google Doc **Parecer de Candidato novo 1**. O DOCX usa uma cópia sanitizada do modelo em branco, com imagens da marca, faixas, Roboto, margens A4 e ordem dos quadros. O PDF usa os mesmos elementos e campos, com paginação variável para texto longo. O título flutuante do Word foi normalizado para evitar sobreposição na exportação. As seções de entrevista, formação, trajetória, instrumentos, perfil, referência, verificações autorizadas e conclusão são preservadas. Atributos pessoais sem pertinência profissional, textos de aptidão pré-fixados e marcadores do Autocrat foram retirados. [Planilha dos jobs](https://docs.google.com/spreadsheets/d/1oryeNHUcTzTTcG8A8-oLdAnVPF-fWCwKRXxDAMAizbA/edit) · [Modelo do job](https://docs.google.com/document/d/1paCo0nDvYWNh3AL7N10qapRwaKVZmtUpujHKE_iN-B8/edit)

O export `GS.txt` confirma salvamento de rascunho e sinalização do Autocrat só após a conclusão explícita. A planilha disponível de respostas DISC vincula os campos de comportamento esperado e avaliação de perfil a cabeçalhos que diferem das posições relatadas. O ATS mapeia pelo significado de cada campo e usa o resultado autorizado e revisado localmente para perfil, interpretação, forças e pontos de atenção. A formação, experiência, competências, entrevista e requisitos vêm dos registros disponíveis. Referências são escolhidas pela equipe. Campos ausentes aparecem no editor, e a conclusão depende de revisão humana. [Workflow legado](https://drive.google.com/file/d/199HpxIQwXQXeKHoPx_gn8NNDNe989uvu/view) · [Planilha DISC legada](https://docs.google.com/spreadsheets/d/17bA4KxMDFubPhfQTd2pMXuf8M2QZY3hLSfm4S6wV66o/edit)

O rascunho salvo pode ser exportado em DOCX. A reimportação é local no navegador e aceita texto dos campos identificados na revisão atual da mesma participação. A equipe compara, aplica e salva as alterações. Após confirmação humana, DOCX e PDF internos usam a mesma versão registrada. O compartilhamento preserva a seleção autorizada e a redução de dados. A imagem de referência interna exige confirmação de autorização e ocultação de dados desnecessários. Ela é convertida para PNG sem metadados e guardada no armazenamento privado, vinculada à pessoa para retenção e exclusão. Verificação complementar continua opcional, com finalidade, autorização e fundamento exigidos quando preenchida.

## Validação operacional restante

O bloqueio da metodologia real de BL-024 permanece até conferência da chave no ambiente autorizado. BL-023 continua sujeito ao teste específico do arraste após publicação. O aceite visual do parecer e a avaliação operacional de H05/H06 cabem à RGA, com dados fictícios antes de qualquer envio. O Cloud Build fica a cargo do responsável.
