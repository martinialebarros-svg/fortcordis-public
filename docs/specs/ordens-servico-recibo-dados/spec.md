# Especificação

## Estrutura resultante

- **`app/services/ordens_servico_recibo_dados.py`** (novo) contém os 8 nomes
  listados em `intent.md`, com o texto original. O gerador de PDF vem de
  `ordens_servico_recibo_pdf`.
- **`app/api/v1/endpoints/ordens_servico.py`** deixa de definir esses nomes e
  passa a importá-los do módulo novo.
  - Saem os imports que ficaram sem uso: `decimal.InvalidOperation` e
    `sqlalchemy.exc.SQLAlchemyError`. Nenhum teste e nenhum outro módulo os
    buscava em `ordens_servico`.
  - `_gerar_pdf_recibos_ordens` continua reexportado, porque o portal o
    importa de lá.
  - Fora isso, o arquivo não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| RD-01 | Cada um dos 8 nomes aparece uma vez em `ordens_servico_recibo_dados.py`, com o texto original, e não é mais definido em `ordens_servico.py`. Fora os imports, o resto de `ordens_servico.py` fica idêntico. |
| RD-02 | `pyflakes` não aponta nada no módulo novo. Em `ordens_servico.py`, as únicas novidades são reexportações intencionais. `python -c "import app.main"` carrega sem erro. |
| RD-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado na `stage` e com a mudança, a não ser por falhas intermitentes já conhecidas; nenhum teste alterado. |
| RD-04 | `ordens_servico.<nome>` continua existindo para os 8 nomes e é o mesmo objeto do módulo novo. No portal, `_montar_recibos_os` e `_carregar_dados_emissor_recibo_empresa` também são o mesmo objeto. |
| RD-05 | Depois do deploy no Stage, as leituras de ordens de serviço devolvem o mesmo conteúdo de antes. Os PDFs de recibo (individual, agrupado e em lote) e o de pendências têm o mesmo texto, fora a hora de emissão. |
