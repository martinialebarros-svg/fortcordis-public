# Especificação

## Estrutura resultante

- **`app/services/ordens_servico_recibo_pdf.py`** (novo) contém os 6 nomes
  listados em `intent.md`, com o texto original, e só os imports que eles
  usam: `datetime`, `BytesIO`, `typing` e `reportlab`.
- **`app/api/v1/endpoints/ordens_servico.py`** deixa de definir esses nomes e
  passa a importá-los do módulo novo.
  - Saem os imports que ficaram sem uso: `html.escape`,
    `reportlab.lib.pagesizes.landscape` e `reportlab.platypus.PageBreak`.
    Nenhum teste e nenhum outro módulo os buscava em `ordens_servico`.
  - Fora isso, o arquivo não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| RP-01 | Cada um dos 6 nomes aparece uma vez em `ordens_servico_recibo_pdf.py`, com o texto original, e não é mais definido em `ordens_servico.py`. Fora os imports, o resto de `ordens_servico.py` fica idêntico. |
| RP-02 | `pyflakes` não aponta nada no módulo novo. Em `ordens_servico.py`, a única novidade é uma reexportação intencional. `python -c "import app.main"` carrega sem erro. |
| RP-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado na `stage` e com a mudança: os mesmos números de aprovados e pulados, nenhum erro e nenhum teste alterado. |
| RP-04 | `ordens_servico.<nome>` continua existindo para os 6 nomes e é o mesmo objeto do módulo novo. `portal._gerar_pdf_recibos_ordens` também é o mesmo objeto. |
| RP-05 | Depois do deploy no Stage, as leituras de ordens de serviço devolvem o mesmo conteúdo de antes. Os PDFs de recibo (individual e agrupado) e o de pendências têm o mesmo texto; só pode mudar a hora de emissão impressa. |
