# Verificação

Base de comparação: `stage` em `271da5b9eb5414118eb6872a95b33d10d56ba567`. Os dois arquivos originais continuam presentes. O Python resolve os imports para os novos pacotes, como confirmado por `agenda.__file__` e `atendimento.__file__`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | validado | Comparação das assinaturas das funções e classes locais e dos 246 nomes públicos de atendimento e 149 de agenda. O teste de contrato também confere a identidade de todos os handlers registrados. |
| CA-02 | validado | O JSON OpenAPI integral da aplicação coincide com o da base. A sequência das 515 rotas coincide em caminho, métodos, nome e identificador de operação, incluindo 62 rotas de atendimento e 21 de agenda. |
| CA-03 | validado | O grafo dos imports entre módulos irmãos admite ordenação topológica nos dois pacotes. A comparação por AST verificou 370 definições originais de funções, classes e constantes, descontando o registro de rotas e as referências que passaram a apontar para o módulo responsável. |
| CA-04 | pendente | Os testes PostgreSQL executaram os mesmos 372 casos com sucesso na base e na branch. O caso de lock é ignorado na parametrização SQLite e exercitado na parametrização PostgreSQL. A remoção dos originais depende de todos os testes passarem. |

A verificação adicional de `scripts/tests` reproduziu em uma worktree limpa de `stage` o erro de coleta de `test_repair_stage_alias_tls.py`. O teste lê `.github/workflows/repair-stage-alias-tls.yml`, ausente no repositório. Os outros 68 testes Python desse diretório e os dez scripts de teste em shell passaram na branch.

O canário regional executado em SQLite confirmou o cenário de agenda com zero chamadas reais ao Google. O mapa de responsabilidades e dependências está em [modulos.md](modulos.md).
