# Verificação da modularização

A base de comparação final é `stage` em `26feeb395fd12f4c6c1cd6739809fa822aadb233`. Comparamos a aplicação original com os novos pacotes antes e depois da retirada de `atendimento.py` e `agenda.py`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | validado | Os imports anteriores preservam os 246 nomes de atendimento e os 149 de agenda. As assinaturas de funções e classes coincidem com as da base. Os handlers registrados são os mesmos objetos exportados pelos pacotes. |
| CA-02 | validado | O OpenAPI integral e a sequência de 515 rotas da aplicação coincidem com os da base, incluindo métodos, caminhos, nomes e identificadores de operação. São 62 rotas de atendimento e 21 de agenda. |
| CA-03 | validado | A comparação por AST conferiu 370 definições de funções, classes e constantes. Os 24 módulos de atendimento e os 25 de agenda admitem ordenação topológica por suas dependências internas. |
| CA-04 | validado | A suíte completa do backend passou antes e depois da remoção com SQLite e PostgreSQL 16.16. Cada rodada teve 3.131 testes e 2.899 subtestes aprovados. O teste de lock foi ignorado na parametrização SQLite e executado em PostgreSQL. |

## Ordem de validação

1. Com os arquivos originais presentes, executamos a suíte do backend. O teste de TLS que antes interrompia a coleta passou com a correção integrada em `stage` pelo [PR #96](https://github.com/martinialebarros-svg/fortcordis-public/pull/96). As seis verificações de CI do PR da modularização também passaram no commit anterior à retirada, `dab86a54cb9e765903279765baba4d6814ef2dd6`.
2. Retiramos os dois arquivos. O Python resolveu ambos os caminhos de importação para o respectivo `__init__.py`. Repetimos a comparação de OpenAPI, roteamento, nomes exportados e assinaturas.
3. A suíte do frontend passou com Node.js 20, com 3.235 testes do Vitest e 23 do executor nativo. Também passaram os 82 testes Python de infraestrutura, os dez testes em shell e as 27 rotinas do serviço WhatsApp. Os testes de banco usaram instâncias locais descartáveis. O canário regional de agenda passou em SQLite com zero chamadas reais ao Google.

O [mapa dos módulos](modulos.md) descreve as responsabilidades e os imports. O [inventário da base](inventario.md) registra as 317 funções e sete classes e aponta para as linhas originais.
