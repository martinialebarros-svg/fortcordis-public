# Verificação — diagnóstico da VPS sem credenciais

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `test_diagnostico_vps_sigilo.py` confere `definida` e ausência dos marcadores de senha e chave. |
| CA-002 | aprovado localmente | Testes conferem `Tipo de banco configurado: PostgreSQL` e `SQLite`. |
| CA-003 | aprovado localmente | Teste PostgreSQL confere a frase fixa e a ausência de host, usuário e banco. Nenhum `{e}` resta no script. |
| CA-004 | aprovado localmente | `test_postgres_inacessivel_nao_expoe_url_nem_erro_bruto`. |
| CA-005 | aprovado localmente | `test_sqlite_acessivel_nao_expoe_caminho_nem_chave`. |
| CA-006 | aprovado por revisão | Diff restrito às seções de variáveis, tipo de banco e mensagens de erro. |

## Verificações executadas

Base: `origin/stage` `336384f`, Python 3.11 com `backend/requirements.txt`.

- O teste novo **falha no script anterior**: a saída mostrava
  `DATABASE_URL: postgresql://usuario:senha@host/...`, `SECRET_KEY: ChaveMarca...`
  e mensagens `psycopg2.OperationalError` / `[SQL: ...]` completas.
- Com a correção: `python -m unittest discover -s backend/tests -p "test_diagnostico*.py"`
  → 2 testes aprovados.
- `fix_vps.sh` não foi executado (cria tabelas e reinicia serviço).

A execução na VPS real não foi feita.
