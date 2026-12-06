# Fronteira de data nos relatorios financeiros

## Problema

Os relatorios e listagens do Financeiro deixavam de fora o ultimo dia do periodo.
Os filtros faziam `datetime.strptime(data_fim, "%Y-%m-%d")` (ou comparavam com a
string `data_fim`) e aplicavam `coluna <= data_fim`. Como `data_fim` vira
meia-noite do ultimo dia, qualquer lancamento desse dia com horario depois de
00:00 era excluido: transacoes gravadas como 30/11 00:00 -03 (03:00 UTC),
recebimentos de OS feitos durante o dia e contas com vencimento no ultimo dia.

O Saldo (`relatorios.py` / `relatorios_helpers.py`) usa `func.date(...)` e inclui
esses lancamentos, entao DRE, categorias e graficos divergiam do Saldo.

## Resultado desejado

Um periodo `data_inicio..data_fim` informado em dias do calendario local
(America/Fortaleza) inclui o ultimo dia inteiro e exclui o primeiro instante do
dia seguinte, com a mesma regra centralizada em todos os filtros afetados.

## Fora do escopo

- alterar status considerados, formulas ou categorias dos relatorios;
- filtros que ja usam `func.date(...)` (resumo, fluxo de caixa, comparativo
  mensal, custos de frota, `relatorios.py`);
- filtros com o mesmo padrao fora do Financeiro (`fiscal_service.listar_notas_fiscais`,
  `atendimento/consultas.py`), registrados como acompanhamento no PR;
- migracao de dados.
