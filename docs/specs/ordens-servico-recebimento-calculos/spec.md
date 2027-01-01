# Especificação

## Estrutura resultante

- **`app/schemas/ordem_servico.py`** (novo) contém os 10 modelos de entrada
  com o texto original: `OrdemServicoUpdate`, `OrdemServicoAjustarValorInput`,
  `OrdemServicoPagamentoItemInput`, `OrdemServicoReceberInput`,
  `OrdemServicoReceberLoteItemInput`, `OrdemServicoPagamentoLoteItemInput`,
  `OrdensServicoReceberLoteInput`, `OrdemServicoWhatsAppInput`,
  `OrdensServicoWhatsAppAgrupadoInput` e `OrdemServicoWhatsAppTemplateKey`.
- **`app/services/ordens_servico_recebimento_calculos.py`** (novo) contém,
  com o texto original: `_normalizar_codigo_pagamento`,
  `_resolve_forma_pagamento_config`, `_obter_bandeira_nome`,
  `_montar_momento_recebimento`, `_calcular_valores_pagamento`,
  `_calcular_saldo_credito_cliente`, `_ratear_centavos` e
  `_preparar_rateio_recebimento_lote`.
- **`app/api/v1/endpoints/ordens_servico.py`**:
  - deixa de definir esses 18 nomes e passa a importá-los dos dois módulos;
  - perde os imports que ficaram sem uso: `datetime.date`,
    `pydantic.BaseModel`, `pydantic.ConfigDict`, `BandeiraCartao` e
    `FormaPagamentoConfiguracao`. Nenhum teste nem outro módulo os buscava
    lá;
  - fora isso, não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| RC-01 | Cada um dos 18 nomes aparece uma vez no módulo novo correspondente, com o texto original, e não é mais definido em `ordens_servico.py`. Fora os imports, o resto do arquivo fica idêntico. |
| RC-02 | `pyflakes` não aponta nada nos módulos novos. Em `ordens_servico.py`, as únicas novidades são reexportações intencionais. `python -c "import app.main"` carrega sem erro, e o esquema OpenAPI gerado é idêntico ao da `stage`. |
| RC-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado na `stage` e com a mudança, a não ser por falhas intermitentes já conhecidas. Nenhum teste é alterado. |
| RC-04 | `ordens_servico.<nome>` continua existindo para os 18 nomes e é o mesmo objeto do módulo novo. |
| RC-05 | Depois do deploy no Stage, o passo do deploy que verifica as ordens de serviço com dados descartáveis passa. As leituras de ordens de serviço devolvem o mesmo conteúdo de antes, e os PDFs, o mesmo texto fora a hora de emissão. |
