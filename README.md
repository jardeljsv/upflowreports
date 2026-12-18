# UPFLOW Reports 0.5.0 | Homologação

Derivação local do G4F Reports SES 1.8.24 (MIT). Preserva o carregamento, o menu e a lógica de detecção de reaberturas adaptada de src/Ses/Repository.php. Motor de medição e modelos específicos para a UPFLOW. Referência: Memorando 74/2026, SEI 222532228, contrato 055201/2025-SES/DF. O código não altera a entidade, chamados, regras ou calendários.

## Instalação em homologação

1. Verificar GLPI 11, MariaDB com CTE e ROW_NUMBER e navegador atualizado. Conferir se a entidade 2 é a UPFLOW na cópia de homologação. Não instalar sobre g4freports.
2. Extrair a pasta upflowreports em plugins/. Verificar a sintaxe com `find plugins/upflowreports -name '*.php' -exec php -l {} \;`. Instalar e ativar apenas o plugin no ambiente de teste.
3. Configurar as autorizações abaixo. Com um usuário autorizado, abrir Ferramentas → Relatórios UPFLOW. Consultar uma competência e comparar os IDs com o painel Metabase. O plugin lê diretamente o banco GLPI da sessão.
4. Revisar reaberturas com evidência no histórico. Registrar no GLPI a decisão da fiscalização. Exportar Word e Excel antes de recarregar. O plugin não persiste decisões. Arquivar as versões com acesso restrito. Para retirar, desativar e desinstalar o plugin.
5. Testes locais independentes: node tests/check.cjs, python3 tests/scope.py, python3 tests/access.py e php tests/policy.php. Os testes em Python usam SQLite com dados simulados. Não substituem a validação em MariaDB e PHP.

## Acesso por perfil na versão 0.5.0

A atualização das versões 0.4.x conserva a lista de perfis. Na primeira instalação ou atualização da 0.3.0, a lista começa vazia. As autorizações por perfil e grupo da 0.3.0 ficam armazenadas separadamente e não concedem acesso na 0.5.0. A volta à versão anterior pode reativar as combinações antigas. Revise-as antes de reverter. A desinstalação remove as duas listas.

1. O escopo ativo deve incluir a UPFLOW (2). Pode ser a própria entidade, uma entidade superior com subentidades incluídas ou a visão de todas as entidades autorizadas. A consulta continua limitada à entidade 2. Com permissão de alterar a configuração geral, abra Configurar → Geral → Relatórios UPFLOW.
2. Autorize um perfil específico de gestão. Qualquer usuário habilitado na entidade com esse perfil ativo e leitura de todos os chamados poderá consultar e exportar toda a medição, independentemente de grupo. A lista não altera direitos do GLPI. Administradores também precisam de perfil autorizado para ler o relatório.
3. Confira o acesso em Ferramentas → Relatórios UPFLOW com dois usuários de grupos distintos do mesmo perfil. Troque de perfil e entidade e teste a URL direta /plugins/upflowreports/front/report.php. Após revogar o perfil, novas requisições devem ser negadas. Dados já carregados no navegador e arquivos baixados não podem ser revogados.
4. A configuração se aplica apenas ao UPFLOW Reports. Não altera o G4F Reports ou o Metabase. O acesso de administração continua separado da leitura da medição.

## Regras a conferir antes do uso contratual

- Calendário oficial de atendimento (ID 6) de segunda a sexta-feira, das 7h às 19h, exceto feriados, no horário de Brasília. Os prazos de início e solução contam desde a abertura, dentro dessa janela, com limites de 1/4, 2/8, 4/10 e 8/16 horas úteis conforme a severidade. O plugin usa time_to_own, takeintoaccountdate e time_to_resolve. Não recalcula o calendário.
- Código 02 duplicado na referência. Premissa para validação: prioridade 5 = crítica, 4 = alta, 3 = média, 2 = baixa. Conferir as 18 categorias de sistemas. A entidade atual é o filtro, sem restringir pelo grupo ou categoria. Conferir transferências e reclassificações justificadas.
- INS-01 a 04 usam o primeiro evento entre solução e vencimento, inclusive atraso aberto. A solução no limite é tempestiva. A primeira transição para 5 tem precedência sobre criação da solução e solvedate. Sem prazo ou prioridade mapeada, conferir as exceções no Excel antes de medir. Os dados atuais podem divergir de históricos se houver alterações posteriores. Não há livro de fechamento imutável.
- Validar as suspensões individualmente. O GLPI pode descontar esperas sem reconhecimento da fiscalização. Conferir informações, validação, acessos, infraestrutura, terceiros, parada programada e evento externo. Em caso de contorno crítico validado, verificar o registro da retomada e o acompanhamento da correção definitiva.
- INS-05 usa chamados distintos da primeira solução original. Examinar cada retorno de status 5 ou 6 para 1 a 4 e cada solução recusada. Confirmar histórico completo e evidência de atribuição ou exclusão. Revisitar a competência original em caso de reabertura tardia.
- INS-06 usa primeira resposta válida de 1 a 5 por chamado, pela data da resposta. Confirmar no GLPI a escala de cinco níveis, convite automático ao solicitante ou beneficiário, legitimidade do respondente e ações corretivas das notas até 3.
- Prévia mensal. Sem apuração financeira, telefonia, regra de 70%, consolidação anual ou publicação automática. A tela processa a base da entidade no navegador. Validar desempenho em volume real.

## Exportação 0.2.0

O Word tem capa, sumário com links, resumo de aberturas, metas, memória de cálculo e plano de ação sugerido. O Excel tem painel, seis abas de indicadores, início, base, auditoria e metodologia. O rodapé da planilha é visível na impressão. Nas colunas de contagem das abas INS, 1 significa que o chamado compõe o numerador e 0 indica que compõe apenas a base. Para o INS-05, uma decisão pendente mantém o índice em revisão. Os dados de exemplo não são medições da SES. A exportação depende apenas dos arquivos locais do plugin.

## Novidades da versão 0.5.0

- O Word traz gráficos de aberturas, prazos e sistemas, cores de situação e uma conclusão baseada nos seis indicadores. A lista de atrasos mostra até 12 IDs. A lista completa está no Excel.
- O Excel traz 15 abas. As quatro novas são Vencidos em aberto, Sistemas, Soluções em atraso e Tempos e atribuições. Nesta última, a coluna ID relaciona título e responsáveis à Base de Dados. O campo de sistema usa a categoria imediatamente acima do serviço.
- A base de solução segue a primeira ocorrência entre solução e vencimento. A aba de vencidos não é um inventário de todos os atrasos acumulados de meses anteriores. Uma solução tardia já penalizada em mês anterior não volta à base do período.
- O GLPI fornece os tempos estatísticos de início e solução (takeintoaccount_delay_stat e solve_delay_stat). Se a primeira solução diferir da solução atual, a duração de solução fica sem informação para evitar atribuir tempos de outro ciclo. O excesso de TTR usa Calendar::getActiveTimeBetween no calendário 6 da SES, a partir do vencimento ajustado pelo GLPI até a solução ou o último segundo incluído no corte. O traço indica dado ausente ou não aplicável. As atribuições são as existentes na extração e podem mudar posteriormente.
- O relatório inclui títulos, técnicos e grupos. Restringir a distribuição aos responsáveis autorizados. O controle por perfil e o escopo da entidade 2 continuam em vigor.
- Atualizar pelo gerenciador de plugins do GLPI após trocar a versão e conferir a ativação. Não desinstalar para atualizar. Conferir versões em todos os nós de aplicação.
