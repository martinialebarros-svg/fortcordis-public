# Verificação

Base `origin/stage` em `dc9ef5e`. Verificações locais em 30/12/2026.

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-001 | aprovado local | `test_profile_tolerates_text_timestamps_from_legacy_postgres_columns` falha sem a correção (`AttributeError` em `_local`) e passa com ela |
| CA-002 | aprovado local | `test_local_accepts_legacy_text_timestamps` falha sem a correção e passa com ela |
| CA-003 | aprovado stage | Em 31/12/2026, após o deploy `Deploy to Stage (VPS)` de `e5458c6` (inclui o merge do PR #258), leituras GET responderam 200: `/clinicas-360` (padrão e `incluir_inativas=true`), `/clinicas-360/{id}` e `/clinicas-360/comparar` |

## Diagnóstico

- No Stage, `/clinicas-360` (com `limit=1` e com `incluir_inativas=true`) e `/clinicas-360/{id}` respondiam 500 para todas as clínicas ativas; `/clinicas-360/{id inexistente}` respondia 404. Isso apontou para um caminho comum a toda clínica, e não para um registro específico.
- Consulta somente a `information_schema.columns` do banco de Stage mostrou `clinicas.created_at/updated_at` e `agendamentos.created_at/updated_at` como `text`. Nenhum dado de registro foi lido.
- Reprodução em Postgres 16 local, com tabelas criadas pelos models e essas quatro colunas alteradas para `text`: `list_clinics_360` e `clinic_360_profile` levantavam `AttributeError: 'str' object has no attribute 'tzinfo'`; com a correção, ambas retornam `ok`. Com o schema dos models (colunas `timestamptz`), ambas já funcionavam, o que explica por que a suíte em SQLite não pegava o erro.

## Comandos

- `DATABASE_URL=sqlite:// SECRET_KEY=<sintetico> FORTCORDIS_PROCESS_ROLE=api PYTHONPATH=tests python -m pytest -q tests/test_assistente_ia_clinics360.py`: sem a correção, 2 falhas e 3 aprovados; com a correção, 5 aprovados.
- Mesmo ambiente, `python -m pytest -q` (suíte completa do backend, Python 3.11): 3051 aprovados, 217 ignorados.

## Conferência no Stage

Em 31/12/2026, só com leituras GET e sem registrar dados de clínicas: antes do deploy as quatro rotas respondiam 500. Depois do deploy de `e5458c6`, todas responderam 200, e a lista padrão voltou com `ok: true`. O deploy de `2973046` (merge do PR #258) foi cancelado pelo grupo de concorrência do workflow, substituído pelo deploy seguinte, que já continha a correção.
