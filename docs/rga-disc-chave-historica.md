# Chave do questionário DISC de dez grupos

A auditoria comparou o [formulário fornecido pela RGA](https://docs.google.com/forms/d/e/1FAIpQLScUn4ac69ECabILw3Yp5SOrgSydXZi_YorXadRCld6Z2AnrYw/viewform) com a linha de cabeçalhos na aba **Respostas ao formulário 1** e o Apps Script fornecido pela RGA na aba **Página1** da mesma planilha. Consultamos os cabeçalhos, as linhas de metodologia do script e o formulário. Os exemplos abaixo usam respostas fictícias.

## Ordem e pontuação

As colunas N:BA registram a ordem de apresentação. Cada linha da tabela corresponde a um grupo exibido no formulário. A planilha auxiliar Teste DISC (respostas), aba DADOS, tem os mesmos itens separados por dimensão e confirma a associação de cada adjetivo.

| Grupo | D | I | S | C |
| --- | --- | --- | --- | --- |
| 1 | N Direcionado | O Influente | P Estável | Q Cuidadoso |
| 2 | R Confiante em si | S Otimista | T Deliberado | U Contido |
| 3 | V Aventureiro | W Entusiasmado | X Previsível | Y Lógico |
| 4 | Z Decisivo | AA Aberto | AB Paciente | AC Analítico |
| 5 | AD Desafiador | AE Impulsivo | AF Equilibrado | AG Preciso |
| 6 | AH Incansável | AI Emotivo | AJ Protetor | AK Contestador |
| 7 | AL Competitivo | AM Persuasivo | AN Acomodado | AO Curioso |
| 8 | AP Assertivo | AQ Falador | AR Modesto | AS Educado |
| 9 | AT Experimentador | AU Sedutor | AV Fácil de conviver | AW Consistente |
| 10 | AX Rigoroso | AY Sensível | AZ Sincero | BA Perfeccionista |

Cada grupo recebe 1, 2, 3 e 4 uma vez. Somar as dez notas de cada dimensão. As quatro somas ficam entre 10 e 40 e juntas totalizam 100. A IA recebe os resultados e o perfil para auxiliar na redação. A revisão humana confirma o texto antes do relatório.

O Apps Script chama `preencherSoma` com quatro blocos contíguos de dez colunas e escreve BB:BE. Em cada bloco há itens de dimensões diferentes. Além disso, `obterTipoDISC` favorece o último eixo na ordem D, I, S, C em empate na maior soma. Em `obterTipoDISCCombinado`, a ordenação estável favorece os primeiros eixos nessa mesma ordem. As duas rotinas, portanto, podem indicar eixos diferentes a partir das mesmas pontuações.

No ATS, as pontuações iguais permanecem visíveis. Quando a maior soma está empatada, o perfil lista todos os eixos empatados. Com primeiro eixo único e segundo empatado, o perfil indica o primeiro e lista os segundos. Quatro valores iguais recebem o perfil equilibrado. Isso conserva a pontuação e apresenta o empate à pessoa revisora.

| Vetor de dez grupos | D, I, S, C pela dimensão do item | Somas do Apps Script | Perfil no ATS |
| --- | --- | --- | --- |
| Dez grupos `[4,3,2,1]` | 40, 30, 20, 10 | 27, 23, 27, 23 | D/I |
| Dez grupos `[1,2,3,4]` | 10, 20, 30, 40 | 23, 27, 23, 27 | C/S |
| Cinco pares `[4,3,2,1]` e `[1,2,3,4]` | 25, 25, 25, 25 | 27, 23, 23, 27 | Equilibrado |
| Cinco pares `[4,3,2,1]` e `[3,4,2,1]` | 35, 35, 20, 10 | 27, 23, 27, 23 | Empate D e I |

## Configuração da chave

O JSON abaixo registra a chave confirmada pelos cabeçalhos e pelo formulário. A RGA autorizou o uso do formulário em recrutamento com a soma por dimensão e empates explícitos nesta conversa de 28/11/2026. A configuração pode ser aplicada à revisão de homologação após a validação da finalidade profissional e do fluxo pela equipe responsável. Resultados históricos calculados com as faixas contíguas devem conservar sua origem. Qualquer recálculo exige respostas originais, rastreabilidade e revisão.

```json
{
  "version": "rga-disc-10-grupos-1",
  "reference": "docs/rga-disc-chave-historica.md — autorização RGA de 28/11/2026",
  "mapping": [
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"],
    ["D", "I", "S", "C"]
  ]
}
```

Para a simulação, configurar `RGA_DISC_TEST_ORG_ID` com uma organização de teste e usar contato com autorização no banco de talentos e e-mail do domínio reservado `.invalid`. A Central DISC permite gerar o link, retomar o preenchimento, conferir o gráfico, fazer a revisão humana e baixar o PDF sinalizado como simulação. A avaliação simulada fica fora dos pareceres, do reaproveitamento e dos envios reais.
