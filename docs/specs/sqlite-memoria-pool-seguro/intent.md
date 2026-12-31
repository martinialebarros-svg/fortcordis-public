# Intenção — pool do SQLite em memória sem fechar conexão em uso

## Problema

Com `DATABASE_URL=sqlite://` (ou `:memory:`), o SQLAlchemy 2.0.23 usa
`SingletonThreadPool(pool_size=5)` no engine do app (`app/db/database.py`):
uma conexão por thread. Quando o número de threads chega a 5, o `_cleanup`
do pool fecha conexões **arbitrárias**, inclusive de outras threads no meio de
uma consulta. A própria documentação do SQLAlchemy avisa disso. Com
`check_same_thread=False`, o fechamento acontece em outra thread e derruba o
processo com `Segmentation fault` dentro do sqlite3.

Isso derrubava a suíte local (8 de 13 rodadas) quando os workers de
segundo plano subiam junto com o `TestClient`. O PR martinialebarros-svg/fortcordis-public#259 tira os workers da
suíte do pytest, mas o defeito continua no engine: qualquer execução com
banco em memória e mais de cinco threads (app local com papel `all`,
`unittest discover` sem a variável, testes com várias threads) está sujeita a
ele.

## Objetivo

O engine do app com SQLite em memória nunca fecha a conexão de uma thread
viva. Ele mantém a semântica de uma conexão (e um banco) por thread e recolhe
as conexões de threads encerradas.

## Não objetivos

- Não muda SQLite em arquivo (continua com o pool padrão) nem PostgreSQL.
- Não troca para `StaticPool` (uma conexão compartilhada por todas as
  threads), que mudaria a visibilidade de dados e transações entre threads
  da qual os testes dependem hoje.
- Não altera workers, testes existentes nem workflows.

## Risco

Baixo. Afeta só URLs SQLite em memória, usadas em teste e desenvolvimento.
Depende de dois métodos internos do `SingletonThreadPool` (`_do_get` e
`_cleanup`), estáveis no SQLAlchemy fixado (`2.0.23`). Os testes novos
quebram se uma atualização mudar esse contrato. Rollback: reverter o PR.
