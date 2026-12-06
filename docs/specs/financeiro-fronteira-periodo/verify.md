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
| Producao | Promocao PR #105 (merge `eca0d1b0`), `Deploy to VPS` run `47685590544` aprovado. Em 2026-12-06, com sessao autenticada e so leitura, `GET /financeiro/relatorios/dre` x `GET /financeiro/resumo` (personalizado) mes a mes de 01/2026 a 11/2026: novembro/2026 igual (receita 22.369,97 = entradas; despesas 1.170,00 = saidas). Divergencia conhecida em 04-05/2026, ver nota abaixo | aprovado em producao |

## Nota: lancamentos legados gravados a meia-noite UTC

Na conferencia em producao, abril e maio de 2026 divergem em R$ 189,00 nas saidas
(DRE abril 3.804,28 x resumo 3.615,28; DRE maio 1.350,00 x resumo 1.539,00). A causa
e a transacao 372 (saida, Pago, R$ 189,00), gravada como `2026-05-01T00:00:00Z`, que
em America/Fortaleza e 30/04 21:00. O DRE, agora no fuso local, a coloca em abril. O
resumo/Saldo, com `func.date` na sessao UTC do PostgreSQL, a coloca em maio.

Ha 10 transacoes gravadas assim (data sem hora salva como meia-noite UTC), todas
entre 02/2026 e 05/2026. So a 372 muda de mes; as demais mudam so de dia. A
correcao desses dados nao faz parte desta entrega e depende de decisao do
responsavel.

No sentido oposto, recebimentos feitos entre 21:00 e 23:59 (horario local) sao
contados no dia certo pelo DRE e no dia seguinte por `func.date` em UTC. Isso ja
estava registrado como fora do escopo no `intent.md`.

## Comandos executados

- `python -m unittest discover -s tests -p 'test_financeiro_fronteira_periodo.py'` com e sem
  `FINANCEIRO_TEST_POSTGRES_URL=postgresql://postgres@127.0.0.1:55432/fronteira_test`
- mesmo comando com `financeiro.py` revertido (via `git stash`), para confirmar a falha
- `python -m pytest -q tests/test_relatorios_agregacao_memoria.py tests/test_gestao_financeira.py tests/test_financeiro_transacoes_pagination.py tests/test_recebimento_desconto_baixa_credito.py tests/test_financeiro_fronteira_periodo.py`
- `python -m unittest discover -s tests -p 'test_*.py'` (gate oficial), no branch e em `stage`

Ambiente: Python 3.11, dependencias de `requirements.txt` + `requirements-test.txt`.
Data da verificacao local: 2026-12-06 (America/Fortaleza).
