# Especificação

## Estrutura resultante

- O módulo novo **`app/services/assistente_ia_catalogo.py`** contém, com o
  texto original, `TOOL_DEFINITIONS`, `tool_result_summary` e
  `tool_result_for_model`.
- **`app/services/assistente_ia_tools.py`** deixa de definir esses nomes e
  passa a importá-los do módulo novo. O resto não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| IC-01 | Cada um dos 3 nomes aparece uma vez em `assistente_ia_catalogo.py`, com o texto original, e não é mais definido em `assistente_ia_tools.py`. Fora o import novo, o resto de `assistente_ia_tools.py` fica idêntico. |
| IC-02 | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, só aparecem a mais as reexportações intencionais. `python -c "import app.main"` carrega sem erro. |
| IC-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado antes e depois: os mesmos números de aprovados e pulados, nenhum erro e nenhum teste alterado. |
| IC-04 | `assistente_ia_tools.<nome>` e `assistente_ia_service.TOOL_DEFINITIONS` são o mesmo objeto do módulo novo. O catálogo continua com as mesmas 25 ferramentas. |
| IC-05 | Depois do deploy no Stage, as leituras (`GET`) da API do assistente devolvem o mesmo conteúdo de antes do deploy. Só pode variar `resumo-executivo`, que muda com o relógio. |
