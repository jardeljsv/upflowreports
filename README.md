# UPFLOW Reports 0.3.0 | Homologação

Derivação local do G4F Reports SES 1.8.24 (MIT). Preserva o carregamento, o menu e a lógica de detecção de reaberturas adaptada de src/Ses/Repository.php. Motor de medição e modelos específicos para a UPFLOW. Referência: Memorando 74/2026, SEI 222532228, contrato 055201/2025-SES/DF. O código não altera a entidade, chamados, regras ou calendários.

## Instalação em homologação

1. Verificar GLPI 11, MariaDB com CTE e ROW_NUMBER e navegador atualizado. Conferir se a entidade 2 é a UPFLOW na cópia de homologação. Não instalar sobre g4freports.
2. Extrair a pasta upflowreports em plugins/. Verificar a sintaxe com `find plugins/upflowreports -name '*.php' -exec php -l {} \;`. Instalar e ativar apenas o plugin no ambiente de teste.
3. Configurar as autorizações abaixo. Com um usuário autorizado, selecionar a entidade 2 e abrir Ferramentas → Relatórios UPFLOW. Consultar uma competência e comparar os IDs com o painel Metabase. O plugin lê diretamente o banco GLPI da sessão.
4. Revisar reaberturas com evidência no histórico. Registrar no GLPI a decisão da fiscalização. Exportar Word e Excel antes de recarregar. O plugin não persiste decisões. Arquivar as versões com acesso restrito. Para retirar, desativar e desinstalar o plugin.
5. Testes locais independentes: node tests/check.cjs, python3 tests/scope.py, python3 tests/access.py e php tests/policy.php. Os testes em Python usam SQLite com dados simulados. Não substituem a validação em MariaDB e PHP.

## Autorizações na versão 0.3.0

A atualização substitui a permissão administrativa genérica por autorizações explícitas. Sem pares válidos, todos ficam sem acesso à medição, inclusive administradores. A versão 0.2.0 não possui a mesma proteção. Não manter uma segunda cópia publicada.

1. Selecionar a entidade UPFLOW (2), com perfil habilitado para atualizar a configuração geral do GLPI. Abrir Configurar → Geral → Relatórios UPFLOW. A página alternativa é /plugins/upflowreports/front/access.php.
2. Escolher um perfil da interface central que já tenha leitura de todos os chamados e um grupo cadastrado na entidade 2. Conferir o nome e o ID do grupo 3311. Se o grupo for de outra entidade ou compartilhado a partir da raiz, ele ficará fora da lista. Não ampliar as permissões de um perfil compartilhado apenas para habilitar o relatório.
3. Clicar em Autorizar. Cada linha é um par independente. O perfil ativo precisa coincidir com o perfil da linha e o usuário precisa ser membro direto do grupo dessa mesma linha. Um vínculo sincronizado via LDAP na tabela de membros também vale. O usuário precisa de habilitação na entidade 2 ou de uma habilitação recursiva em ancestral. A entidade ativa deve ser a 2, mesmo para quem acessa a raiz.
4. Para retirar acesso, clicar em Revogar. A remoção do último par fecha o acesso. A configuração usa glpi_configs no contexto plugin:upflowreports. O grupo autoriza a leitura da entidade inteira, sem restringir a seleção aos chamados atribuídos a ele. A gestão das autorizações é reservada aos administradores com UPDATE em configuração e entidade 2 selecionada.
5. Conferir em homologação com um usuário autorizado e outro de outra empresa. Validar a URL direta /plugins/upflowreports/front/report.php, trocar perfil, trocar entidade e remover a associação ao grupo. O servidor deve negar a nova requisição em cada caso sem autorização. O cache do menu pode exigir nova sessão. A página já carregada e as cópias baixadas não podem ser revogadas retroativamente, pois Word e Excel são gerados no navegador com os dados daquela consulta.
6. O controle vale apenas para este plugin. Não modifica permissões do G4F Reports, do Metabase ou do GLPI. Conferir esses acessos de forma independente antes de usar dados reais.

## Regras a conferir antes do uso contratual

- Item 6 indica 07–19h e item 8.4 indica 09–19h. Solicitar definição formal à fiscalização. Confirmar calendário 6, fuso de Brasília, exceções de feriados, início na abertura e prazos úteis de 1/4, 2/8, 4/10 e 8/16 horas. O plugin usa time_to_own, takeintoaccountdate e time_to_resolve. Não recalcula o calendário.
- Código 02 duplicado na referência. Premissa para validação: prioridade 5 = crítica, 4 = alta, 3 = média, 2 = baixa. Conferir as 18 categorias de sistemas. A entidade atual é o filtro, sem restringir pelo grupo ou categoria. Conferir transferências e reclassificações justificadas.
- INS-01 a 04 usam o primeiro evento entre solução e vencimento, inclusive atraso aberto. A solução no limite é tempestiva. A primeira transição para 5 tem precedência sobre criação da solução e solvedate. Sem prazo ou prioridade mapeada, conferir as exceções no Excel antes de medir. Os dados atuais podem divergir de históricos se houver alterações posteriores. Não há livro de fechamento imutável.
- Validar as suspensões individualmente. O GLPI pode descontar esperas sem reconhecimento da fiscalização. Conferir informações, validação, acessos, infraestrutura, terceiros, parada programada e evento externo. Em caso de contorno crítico validado, verificar o registro da retomada e o acompanhamento da correção definitiva.
- INS-05 usa chamados distintos da primeira solução original. Examinar cada retorno de status 5 ou 6 para 1 a 4 e cada solução recusada. Confirmar histórico completo e evidência de atribuição ou exclusão. Revisitar a competência original em caso de reabertura tardia.
- INS-06 usa primeira resposta válida de 1 a 5 por chamado, pela data da resposta. Confirmar no GLPI a escala de cinco níveis, convite automático ao solicitante ou beneficiário, legitimidade do respondente e ações corretivas das notas até 3.
- Prévia mensal. Sem apuração financeira, telefonia, regra de 70%, consolidação anual ou publicação automática. A tela processa a base da entidade no navegador. Validar desempenho em volume real.

## Exportação 0.2.0

O Word tem capa, sumário com links, resumo de aberturas, metas, memória de cálculo e plano de ação sugerido. O Excel tem painel, seis abas de indicadores, início, base, auditoria e metodologia. O rodapé da planilha é visível na impressão. Nas colunas de contagem das abas INS, 1 significa que o chamado compõe o numerador e 0 indica que compõe apenas a base. Para o INS-05, uma decisão pendente mantém o índice em revisão. Os dados de exemplo não são medições da SES. A exportação depende apenas dos arquivos locais do plugin.
