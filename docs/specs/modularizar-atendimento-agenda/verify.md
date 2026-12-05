# Verificação da modularização

A base de comparação é `stage` em `26feeb395fd12f4c6c1cd6739809fa822aadb233`. Comparamos a aplicação original com os novos pacotes antes e depois da retirada de `atendimento.py` e `agenda.py`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | validado | Os imports anteriores preservam os 246 nomes de atendimento e os 149 de agenda. As assinaturas de funções e classes coincidem com as da base. Os handlers registrados são os mesmos objetos exportados pelos pacotes. |
| CA-02 | validado | O OpenAPI integral e a sequência de 515 rotas da aplicação coincidem com os da base, incluindo métodos, caminhos, nomes e identificadores de operação. São 62 rotas de atendimento e 21 de agenda. |
| CA-03 | validado | A comparação por AST conferiu 370 definições de funções, classes e constantes, considerando as referências movidas para outro módulo. Os imports entre módulos irmãos admitem ordenação topológica nos dois pacotes. Os colaboradores do pacote público são consultados durante a execução. |
| CA-04 | validado | A suíte completa do backend passou antes e depois da remoção com SQLite e PostgreSQL 16.16. Cada rodada teve 3.131 testes e 2.899 subtestes aprovados. O teste de lock foi ignorado na parametrização SQLite e executado em PostgreSQL. |

## Validação da retirada dos arquivos originais

1. Com os arquivos originais presentes, executamos a suíte do backend. O teste de TLS que antes interrompia a coleta passou com a correção integrada em `stage` pelo [PR #96](https://github.com/martinialebarros-svg/fortcordis-public/pull/96). As seis verificações de CI do PR da modularização também passaram no commit anterior à retirada, `dab86a54cb9e765903279765baba4d6814ef2dd6`.
2. Retiramos os dois arquivos. O Python resolveu ambos os caminhos de importação para o respectivo `__init__.py`. Repetimos a comparação de OpenAPI, roteamento, nomes exportados e assinaturas.
3. A suíte do frontend passou com Node.js 20, com 3.235 testes do Vitest e 23 do executor nativo. Também passaram os 82 testes Python de infraestrutura, os dez testes em shell e as 27 rotinas do serviço WhatsApp. Os testes de banco usaram instâncias locais descartáveis. O canário regional de agenda passou em SQLite com zero chamadas reais ao Google.

O [mapa dos módulos](modulos.md) descreve as responsabilidades e os imports. O [inventário da base](inventario.md) registra as 317 funções e sete classes e aponta para as linhas originais.

## Verificação após a revisão

- A consulta de horários pelo WhatsApp, a escolha de ofertas fora da data preferencial e o rollback da finalização por falha no preço voltaram a passar com os testes originais de `stage`. Os três casos exercitam a substituição de colaboradores pelo caminho de importação anterior. Um teste adicional verifica que substituir a auditoria da agenda preserva a auditoria de atendimento.
- O teste de contrato compara os métodos e caminhos registrados com uma lista fixa, na ordem dos 21 endpoints de agenda e 62 de atendimento em `stage`. Ele falhou nos dois controles negativos exercitados localmente, ao remover `DELETE /{agendamento_id}` e ao inverter duas rotas.
- A comparação entre processos Python independentes confirmou o mesmo OpenAPI integral, os 515 registros de rotas com suas dependências e os 395 nomes exportados. Das 90 assinaturas públicas dos dois domínios, sete referenciam classes de payload agora definidas em `agenda.modelos`. O pacote `agenda` exporta as mesmas classes.
- A importação em processos novos passou para os dois pacotes, o assistente de IA, o portal, os laudos e a aplicação principal. Os dez cenários do canário regional passaram com SQLite e zero chamadas reais ao Google.
- Conferimos os 330 arquivos de testes de `stage` contra seus identificadores de conteúdo no Git e executamos essa cópia intacta com o backend final. Passaram 3.129 testes e 2.811 subtestes. Com os testes da branch, passaram 3.133 testes e 2.901 subtestes. As duas execuções usaram SQLite e PostgreSQL 16.16. Em cada uma, o teste de lock específico de PostgreSQL foi pulado em SQLite e passou em PostgreSQL.
- O frontend passou nos 3.235 testes Vitest e nos 23 testes nativos do Node.js 20. Também passaram os 82 testes Python de infraestrutura, os dez scripts de teste em shell e as 27 rotinas do serviço WhatsApp.
