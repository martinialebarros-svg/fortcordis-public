# Especificação

## Estrutura resultante

- **`app/services/assistente_ia_tool_base.py`** (novo) contém, com o texto
  original:
  - `LOCAL_TZ` e `ACTIVE_APPOINTMENT_STATUSES`;
  - `AssistenteIAToolContext`;
  - `_json_dumps` e `_json_loads`;
  - `_normalize_text`, `_fuzzy_name_score`, `_confident_fuzzy_match` e
    `_resolve_named_record`;
  - `_parse_iso_date`, `_parse_hhmm`, `_as_local_datetime` e
    `_as_utc_datetime`.
- **`app/services/assistente_ia_analises.py`** (novo) contém, com o texto
  original:
  - `FORECAST_APPOINTMENT_STATUSES` e `_first_day_shifted`;
  - `analisar_faturamento`, `analisar_servicos_realizados`,
    `projetar_faturamento_agenda` e `relatorio_debitos_pendentes`.

  Os nomes da base que ele usa vêm de `assistente_ia_tool_base`.
- **`app/services/assistente_ia_tools.py`** deixa de definir esses nomes e
  passa a importá-los dos dois módulos.
  - Saem os imports que ficaram sem uso: `json`, `unicodedata`, `dataclass`,
    `SequenceMatcher`, `ZoneInfo`, `AssistenteIAConversa`, `ContaReceber`,
    `Transacao`, `OrdemServico`, `TabelaPreco` e `calcular_preco_servico`.
    Nenhum teste e nenhum outro módulo os buscava em `assistente_ia_tools`.
  - Fora isso, o arquivo não muda.
- Os dois módulos novos começam com `from __future__ import annotations`,
  como o original, para as anotações de tipo serem lidas do mesmo jeito.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| IA-01 | Cada um dos 19 nomes aparece uma vez num dos dois módulos novos, com o texto original, e não é mais definido em `assistente_ia_tools.py`. Fora os imports, o resto de `assistente_ia_tools.py` fica idêntico. |
| IA-02 | `pyflakes` não aponta nada nos módulos novos. Em `assistente_ia_tools.py`, as únicas novidades são as reexportações intencionais. `python -c "import app.main"` carrega sem erro. |
| IA-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado antes e depois: os mesmos números de aprovados e pulados, nenhum erro e nenhum teste alterado. |
| IA-04 | `assistente_ia_tools.<nome>` continua existindo para os 19 nomes e é o mesmo objeto do módulo novo. `whatsapp_bot_tools`, `assistente_ia_service` e `assistente_ia_autonomy` carregam sem erro. |
| IA-05 | Depois do deploy no Stage, as leituras da API do assistente devolvem o mesmo conteúdo de antes do deploy. Só pode mudar o `generated_at` de `resumo-executivo`. |
