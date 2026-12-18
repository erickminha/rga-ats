# RGA RH · prévia interna 01

Esta prévia complementa o [plano diretor 6.1–6.10](../rga-modulo-6-plano-diretor.md). Não habilita empresas clientes. Não insira dados reais.

## Acesso local

1. Use a instalação de desenvolvimento com autenticação existente e banco local descartável, sem credenciais de produção. Mantenha o servidor em loopback.
2. Configure apenas no servidor `RGA_WORKSPACE_ID` com o ID do workspace RGA local e `RGA_RH_DEMO_ENABLED=true`. Inicie com `npm run dev -- --hostname 127.0.0.1`.
3. Entre normalmente como ADMIN ou SUPER_ADMIN desse workspace. Em Configurações escolha **Demonstrar portal RH** ou abra `/demo-rh`. A flag ausente, ID não configurado, outro workspace e perfil sem administração não liberam a prévia.
4. Remova a flag e reinicie ao terminar. A navegação do ATS não deve solicitar rotas da demonstração. Compare no painel Rede com o mesmo usuário antes e depois, incluindo Configurações. Confira também acesso direto com e sem o cabeçalho RSC igual a 1.

## Roteiro de reunião

- Na Aurora Têxtil, abra Pendências, volte à agenda e entre em Gerenciar vagas. São duas fichas e duas decisões pendentes em 18/12/2026.
- Solicite Compras, duas posições, prazo 05/01/2027, requisito Excel. Filtre pela etapa Solicitada. Repita o cargo e prazo para conferir o bloqueio.
- Limpe o filtro, abra Analista de logística, justifique a devolutiva de Dani e confirme. Confira o histórico e o painel com três vagas e uma pendência. Aprove Caio e verifique que a previsão de admissões não mudou.
- Selecione Bosque Solar. Confira duas vagas e uma pendência. Volte à Aurora e confira a preservação das decisões. Em Colaborador, alterne entre Bia e Ivo e leia os comunicados. Reiniciar com confirmação restaura ambas as empresas.
- Pergunte quem tomaria essas decisões e qual etapa reduziria o tempo de resposta à consultoria.

## Extensão

O layout independente mantém Session durante navegação com Link. A página também chama requireDemo porque uma navegação RSC pode reutilizar o layout. Novas rotas precisam entrar na lista permitida da página e no menu de portal.tsx. A visão corresponde à rota. Mudar de visão é uma simulação administrativa e não altera o login.

Em model.ts, initial cria as empresas e seus próprios dados. Use person com a empresa ativa e IDs locais. Aplique transições imutáveis via apply e substitua apenas a empresa afetada. A decisão guarda data, resultado e motivo por finalista. No 02, use o ID do aprovado para impedir conversão repetida. Modules reserva equipes, benefícios em centavos, solicitações, documentos versionados, pesquisas e avaliações. Use datas civis ISO e a referência today, injetável nas decisões. Ao trocar empresa ou reiniciar, revision remonta a interface local.

Nada é persistido. Sair do layout ou recarregar descarta a sessão. Fixtures no navegador não oferecem isolamento de produção. Dados reais exigiriam autorização por vínculo e recurso no servidor, além da governança prevista no plano.

## Capturas sintéticas

Componentes em Chromium isolado com CSS do build local, fontes locais Poppins e Lato e navegação simulada. [Painel 1440](painel-1440.png) · [Vagas 1440](vagas-1440.png) · [Colaborador 360](pessoal-360.png).

## Identidade RGA

A referência é o [painel de homolog](../../src/app/(app)/dashboard/screen.tsx) e o [guia de identidade](../rga-ux-design-system.md). Mantenha o escopo `rga-workspace` e o elemento `main#rga-main` para aplicar a paleta, os campos e o foco do produto. A navegação usa os pictogramas RGA e o nome textual da marca. Não consulte o logo nem carregue a barra operacional do ATS.

Nas próximas telas, reutilize Hero para o cabeçalho e rga-card para os cartões. Confira o título branco sobre o gradiente, o foco ao pressionar Tab e a navegação sem rolagem horizontal em 360, 390, 768, 1024 e 1440 px.
