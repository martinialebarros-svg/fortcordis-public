# Especificação

## Estrutura resultante

- **`app/services/assistente_ia_acoes_apoio.py`** (novo) contém os 20 nomes
  listados em `intent.md`, com o texto original.
  - Os nomes da base que ele usa vêm de `assistente_ia_tool_base`: `LOCAL_TZ`,
    `_json_dumps`, `_json_loads`, `_resolve_named_record`, `_parse_hhmm` e
    `_as_local_datetime`.
  - Começa com `from __future__ import annotations`, como o original.
- **`app/services/assistente_ia_tools.py`** deixa de definir esses nomes e
  passa a importá-los do módulo novo.
  - Nenhum import ficou sem uso, então nenhum sai.
  - Fora isso, o arquivo não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AA-01 | Cada um dos 20 nomes aparece uma vez em `assistente_ia_acoes_apoio.py`, com o texto original, e não é mais definido em `assistente_ia_tools.py`. Fora o import novo, o resto de `assistente_ia_tools.py` fica idêntico. |
| AA-02 | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, as únicas novidades são reexportações intencionais. `python -c "import app.main"` carrega sem erro. |
| AA-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado na `stage` e com a mudança: os mesmos números de aprovados e pulados, nenhum erro e nenhum teste alterado. |
| AA-04 | `assistente_ia_tools.<nome>` continua existindo para os 20 nomes e é o mesmo objeto do módulo novo. `whatsapp_bot_tools`, `assistente_ia_service` e `assistente_ia_autonomy` carregam sem erro. |
| AA-05 | Depois do deploy no Stage, as leituras da API do assistente devolvem o mesmo conteúdo de antes do deploy. Só podem mudar os campos `generated_at`, que marcam a hora da leitura. |
