# Especificação

## Estrutura resultante

- **`app/services/laudo_dados_apoio.py`** (novo) contém, com o texto original:
  - **Paciente:** `_gerar_nome_key`, `_legacy_now_dt`, `_to_float_or_none` e
    `_resolver_ou_criar_paciente`.
  - **Datas e filtros:** `DATE_ONLY_PATTERN`, `OPERATIONAL_TIME_ZONE`,
    `_parse_data_exame`, `_parse_filtro_data`, `_naive_datetime` e
    `_extrair_clinic_id`.
  - **Anexos:** `_ANEXOS_UNSET`, `_carregar_anexos_dict`, `_serializar_anexos`,
    `ELETROCARDIOGRAMA_EXTERNAL_PDF_KEY`, `_serializar_pdf_externo_laudo` e
    `_extrair_pdf_externo_laudo`.
  - **Origem e agendamento:** `ORIGEM_ATENDIMENTO_DOMICILIAR`,
    `ORIGEM_ATENDIMENTO_CLINICA`, `_normalizar_origem_laudo`,
    `_origem_agendamento`, `_resolver_origem_laudo`, `_laudo_e_domiciliar`,
    `_carregar_agendamento_laudo` e `_carregar_agendamento_por_id`.
- **`app/api/v1/endpoints/laudos.py`** deixa de definir esses nomes e passa a
  importá-los do módulo novo. Também deixa de importar `date`, `unicodedata`,
  `ZoneInfo` e `alteracoes_idade`, que só eram usados pelos nomes movidos.
  Fora isso, nada muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| LD-01 | Cada um dos 24 nomes aparece uma vez em `laudo_dados_apoio.py`, com o texto original, e não é mais definido em `laudos.py`. O resto de `laudos.py` fica idêntico, exceto pelos imports. |
| LD-02 | `pyflakes` não aponta nada no módulo novo. Em `laudos.py`, não aponta nada novo além das reexportações intencionais. `python -c "import app.main"` carrega sem erro. |
| LD-03 | A suíte `pytest` do backend tem o mesmo resultado antes e depois: mesmos testes aprovados e pulados, nenhum erro, e nenhum teste alterado. |
| LD-04 | `laudos.<nome>` continua existindo para os 24 nomes, como o mesmo objeto do módulo novo, e os testes que substituem nomes em `laudos` passam sem mudança. |
| LD-05 | Depois do deploy no Stage, estas leituras da API devolvem o mesmo conteúdo que antes do deploy: as de laudos da etapa 2, a lista filtrada por data, tipo e busca, e o PDF original do eletrocardiograma. Só pode mudar `horas_uteis_decorridas`, um contador que anda com o relógio. |
