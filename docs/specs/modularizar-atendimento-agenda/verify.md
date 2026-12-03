# Verificação

A comparação inicial usou `stage` em `271da5b9eb5414118eb6872a95b33d10d56ba567`. Os dois arquivos originais continuam presentes. O Python resolve os imports para os novos pacotes, como confirmado por `agenda.__file__` e `atendimento.__file__`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | validado | Comparação das assinaturas das funções e classes locais e dos 246 nomes públicos de atendimento e 149 de agenda. O teste de contrato também confere a identidade de todos os handlers registrados. |
| CA-02 | validado | O JSON OpenAPI integral da aplicação coincide com o da base. A sequência das 515 rotas coincide em caminho, métodos, nome e identificador de operação, incluindo 62 rotas de atendimento e 21 de agenda. |
| CA-03 | validado | O grafo dos imports entre módulos irmãos admite ordenação topológica nos dois pacotes. A comparação por AST verificou 370 definições originais de funções, classes e constantes, descontando o registro de rotas e as referências que passaram a apontar para o módulo responsável. |
| CA-04 | pendente | A suíte completa do backend passou na branch com SQLite e PostgreSQL 16.16 habilitados (3.113 testes aprovados, 2.867 subtestes aprovados e um caso ignorado na parametrização SQLite). O teste de lock foi executado em PostgreSQL. A remoção dos originais depende de todos os testes passarem. |

O comando de CI `python -m unittest discover -s backend/tests -p 'test_*.py'` também terminou com sucesso (2.837 casos, 146 ignorados na configuração padrão). Com `stage` em `c488840683d359ce76174f9bef1037ab954eedd8`, a comparação entre a base e a árvore de integração do PR novamente produziu OpenAPI, assinaturas e roteamento idênticos, agora com 514 rotas na aplicação.

A verificação adicional de `scripts/tests` reproduziu em uma worktree limpa de `stage` o erro de coleta de `test_repair_stage_alias_tls.py`. O teste lê `.github/workflows/repair-stage-alias-tls.yml`, ausente no repositório. Os outros 68 testes Python desse diretório e os dez scripts de teste em shell passaram na branch.

A rodada específica de integração com PostgreSQL registrou 372 testes aprovados tanto na base quanto na branch. As 27 rotinas de teste do serviço WhatsApp passaram usando dados sintéticos e um banco local descartável para os testes de integração.

O canário regional executado em SQLite confirmou o cenário de agenda com zero chamadas reais ao Google. O mapa de responsabilidades e dependências está em [modulos.md](modulos.md).
