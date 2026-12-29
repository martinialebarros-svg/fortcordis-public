# Especificação

## Estrutura resultante

- **`app/services/laudo_conteudo_clinico.py`** (novo) contém, com o texto
  original:
  - **Constantes:** `ULTRASSOM_ORGAOS_ABDOMINAIS` e `ULTRASSOM_ORGAOS_LABELS`.
  - **Auxiliar:** `_to_int_or_none`.
  - **Pressão arterial:** `_normalizar_pressao_arterial`,
    `_extrair_pressao_arterial_de_anexos` e `_classificar_pressao_media`.
  - **Paciente:** `_normalizar_sexo_paciente`.
  - **Ultrassonografia abdominal:** `_normalizar_ultrassonografia_abdominal`,
    `_montar_descricao_ultrassonografia_abdominal`,
    `_extrair_ultrassonografia_abdominal_de_anexos` e
    `_extrair_ultrassonografia_abdominal_do_descricao`.
  - **Ecocardiograma:** `_normalizar_ecocardiograma_cabecalho`,
    `_extrair_ecocardiograma_cabecalho_de_anexos`,
    `_listar_campos_qualitativa_ecocardiograma`,
    `_montar_descricao_ecocardiograma`,
    `_get_ecocardiograma_estruturado_aspectos`,
    `_normalizar_ecocardiograma_estruturado`,
    `_montar_bloco_legado_ecocardiograma_estruturado`,
    `_derivar_legado_de_ecocardiograma_estruturado` e
    `_extrair_ecocardiograma_estruturado_de_anexos`.
- **`app/api/v1/endpoints/laudos.py`** deixa de definir esses nomes e passa a
  importá-los do módulo novo, logo depois dos imports de `app.utils`. Fora
  isso, nada muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| LC-01 | Cada um dos 20 nomes aparece uma vez em `laudo_conteudo_clinico.py`, com o texto original, e não é mais definido em `laudos.py`. O resto de `laudos.py` fica idêntico, exceto pelo import novo. |
| LC-02 | Todo nome usado em `laudo_conteudo_clinico.py` está definido ou importado nele, e `python -c "import app.main"` carrega sem erro. |
| LC-03 | A suíte `pytest` do backend tem o mesmo resultado antes e depois: mesmos testes aprovados, pulados e com erro, e nenhum teste alterado. |
| LC-04 | `laudos.<nome>` continua existindo para os 20 nomes, e `laudo_pdf_service.py` e os testes que substituem nomes em `laudos` funcionam sem mudança. |
| LC-05 | Depois do deploy no Stage, as leituras da API de laudos (`GET /laudos`, `/laudos/pendentes`, `/exames`, e `/laudos/{id}` e `/laudos/{id}/comparacao-anterior` de cada laudo) devolvem exatamente o mesmo conteúdo que antes do deploy. |
