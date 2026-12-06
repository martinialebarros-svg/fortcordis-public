# Verificacao

| Criterio | Evidencia | Status |
|---|---|---|
| FP-001/FP-002 | `PeriodoParaIntervaloTest`: 01/11..30/11 vira `[01/11 03:00 UTC, 01/12 03:00 UTC)` | aprovado localmente |
| FP-003 | Todos os pontos listados no `spec.md` usam `filtros_periodo(periodo_para_intervalo(...))`; nenhum `<= data_fim` restante em `financeiro.py` fora dos filtros `func.date` fora do escopo | aprovado localmente |
| FP-004/FP-005 | Lados vazios nao filtram; `30/11/2026` responde 422 | aprovado localmente |
| FP-006 | Diff altera apenas condicoes de data; `test_gestao_financeira.py`, `test_financeiro_transacoes_pagination.py` e `test_recebimento_desconto_baixa_credito.py` aprovados | aprovado localmente |
| CA-001 | DRE, categorias, dados-grafico mensal, taxas e listagem de transacoes incluem 30/11 00:00, 15:00 e 23:59 (-03) | aprovado localmente |
| CA-002 | 01/12 00:00 -03 fica fora de novembro em todos os cenarios | aprovado localmente |
| CA-003 | Contas a pagar e a receber com vencimento em 30/11 aparecem; vencimento 01/12 nao | aprovado localmente |
| CA-004 | Mesma classe de testes em SQLite e em PostgreSQL 16 local descartavel (sessao em UTC), schema por teste | aprovado localmente |
| CA-005 | `test_relatorios_agregacao_memoria.py` e `test_gestao_financeira.py` aprovados | aprovado localmente |
| Teste detecta o bug | Com `financeiro.py` anterior, os 9 cenarios de endpoint falham em SQLite e em PostgreSQL | aprovado localmente |
| Regressao backend | Gate `unittest discover` completo: 2.878 testes OK (156 ignorados); em `stage` 2.857 OK, a diferenca sao os 21 novos | aprovado localmente |
| Stage | Deploy `Deploy to Stage (VPS)` run `47679511078` (merge `bd9f8d37`) aprovado. Com sessao autenticada, `GET /financeiro/relatorios/dre` e `GET /financeiro/resumo` (personalizado) conferidos mes a mes de 03/2026 a 11/2026: receita bruta = entradas e despesas = saidas em todos os meses. O Stage nao tem lancamentos no ultimo dia de mes, entao o caso de fronteira em si nao aparece la; ele esta coberto pelos testes automaticos (SQLite e PostgreSQL) | aprovado em Stage |
| Producao | Conferir DRE de novembro/2026 contra o Saldo/resumo do mesmo periodo, incluindo lancamentos de 30/11. So e possivel apos a promocao, porque o Stage nao tem dados no ultimo dia de mes | pendente |

## Comandos executados

- `python -m unittest discover -s tests -p 'test_financeiro_fronteira_periodo.py'` com e sem
  `FINANCEIRO_TEST_POSTGRES_URL=postgresql://postgres@127.0.0.1:55432/fronteira_test`
- mesmo comando com `financeiro.py` revertido (via `git stash`), para confirmar a falha
- `python -m pytest -q tests/test_relatorios_agregacao_memoria.py tests/test_gestao_financeira.py tests/test_financeiro_transacoes_pagination.py tests/test_recebimento_desconto_baixa_credito.py tests/test_financeiro_fronteira_periodo.py`
- `python -m unittest discover -s tests -p 'test_*.py'` (gate oficial), no branch e em `stage`

Ambiente: Python 3.11, dependencias de `requirements.txt` + `requirements-test.txt`.
Data da verificacao local: 2026-12-06 (America/Fortaleza).
