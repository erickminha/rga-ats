# Central de tarefas

## Entrega inicial do PR #41

A rota /tasks permite cadastrar tarefa geral ou vinculada a uma participação ativa recente, escolher responsável e prazo, pesquisar por título, filtrar situação/responsável, acompanhar contadores, editar, concluir e reabrir. Mantém tarefas de candidatos e participações pausadas. Usa a tabela Task existente, sem migração nem dados fictícios. Prazos são datas de calendário em Brasília; a gravação mantém UTC à meia-noite para compatibilidade. Não inclui alertas automáticos, recorrência ou prioridade, nem gera tarefas reais por conta própria. Testes de unidade e integração incluídos; validar build e execução autenticada antes do aceite.

## Operação da Central de Tarefas

Na rota `/tasks`, informe descrição, prioridade e um item por linha no checklist. Marque os itens na lista, conclua a tarefa pelo controle da linha ou use **Cancelar tarefa** para encerrar a pendência com histórico. A aba **Canceladas** mantém a consulta ao registro. Tarefas anteriores à migração recebem prioridade normal e preservam os prazos e estados existentes.

Com prazo definido, a recorrência em dias cria a próxima ocorrência ao concluir a atual, preserva o responsável e reinicia o checklist. Quando há atraso, usa a primeira data futura da mesma sequência. Concluir novamente a mesma ocorrência preserva a próxima tarefa já gerada. O lembrete opcional usa o agendador de e-mails existente. Informe 0 para receber no dia do prazo ou o número de dias de antecedência. A rotina registra o envio no histórico após confirmação do transporte. Os e-mails incluem a data e a orientação para abrir a central.

Em **Tarefas automáticas**, a administração pode cadastrar, editar ou pausar regras de movimentação. Informe etapa de destino, título, prioridade, responsável e prazo em dias. A primeira movimentação elegível para a etapa cria uma tarefa por regra e participação. O responsável padrão vem da participação, da vaga ou da pessoa que realizou a ação. A migração `20261128194000_rga_task_operations` começa com as regras de automação vazias.

Validação com PostgreSQL 16 descartável e transporte simulado. Os testes cobrem permissão de administração, isolamento, dois cliques de conclusão, passagem repetida de etapa, cancelamento, perda transitória de transporte e concorrência no envio. A entrega real de lembretes depende do agendador e do SMTP/Resend da revisão publicada.
