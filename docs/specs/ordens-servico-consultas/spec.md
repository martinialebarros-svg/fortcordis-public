# Especificação

## Estrutura resultante

- **`app/services/ordens_servico_consultas.py`** (novo) contém, com o texto
  original: `ORIGENS_ATENDIMENTO_OS`, `_normalizar_origem_atendimento_os`,
  `_find_os_with_names`, `_serialize_os_row`, `_valores_recebidos_ativos`,
  `_valor_recebido_ativo`, `_saldo_em_aberto_os`, `_tem_tabelas_recebimentos`,
  `_recebimentos_ativos_por_os_subquery`, `_destinatario_cobranca_sql` e
  `_query_ordens_filtradas`.
- **`app/services/ordens_servico_whatsapp_contexto.py`** (novo) contém, com o
  texto original: `_numeros_whatsapp_os`, `_carregar_contexto_whatsapp_os`,
  `_parametros_cobranca_individual`, `_detalhe_cobranca_agrupada` e
  `_numeros_comuns_contextos_whatsapp`.
- **`app/api/v1/endpoints/ordens_servico.py`**:
  - deixa de definir esses 16 nomes e passa a importá-los dos dois módulos;
  - perde os imports que ficaram sem uso: `String`, `and_`, `cast` e
    `inspect`, do `sqlalchemy`. Nenhum teste nem outro módulo os buscava lá;
  - fora isso, não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CQ-01 | Cada um dos 16 nomes aparece uma vez no módulo novo correspondente, com o texto original, e não é mais definido em `ordens_servico.py`. Fora os imports, o resto do arquivo fica idêntico. |
| CQ-02 | `pyflakes` não aponta nada nos módulos novos. Em `ordens_servico.py`, as únicas novidades são reexportações intencionais. `python -c "import app.main"` carrega sem erro, e o esquema OpenAPI gerado é idêntico ao da `stage`. |
| CQ-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado na `stage` e com a mudança, a não ser por falhas intermitentes já conhecidas. Nenhum teste é alterado. |
| CQ-04 | `ordens_servico.<nome>` continua existindo para os 16 nomes e é o mesmo objeto do módulo novo. |
| CQ-05 | Depois do deploy no Stage, o passo do deploy que verifica as ordens de serviço com dados descartáveis passa. As leituras de ordens de serviço devolvem o mesmo conteúdo de antes, inclusive a lista com filtros de status, origem e paginação, e os PDFs têm o mesmo texto, fora a hora de emissão. |
