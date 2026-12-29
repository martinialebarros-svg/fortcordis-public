# Especificação

## Estrutura resultante

- **`app/services/laudo_anexos_portal.py`** (novo) contém, com o texto
  original:
  - **constantes:** `PORTAL_LAUDO_ATTACHMENT_ORIGIN` e
    `ELETROCARDIOGRAMA_UPLOAD_ATTACHMENT_DESCRIPTION`;
  - **busca de anexos:** `_resolver_atendimento_id_para_anexo_portal`,
    `_buscar_anexo_portal_laudo_existente`, `_buscar_anexo_portal_laudo_atual`
    e `_resolver_atendimento_id_para_anexo_laudo`;
  - **vínculo do PDF externo:** `_vincular_pdf_externo_ao_portal`.
- **`app/api/v1/endpoints/laudos.py`** deixa de definir esses nomes e passa a
  importá-los do módulo novo. O resto não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| LA-01 | Cada um dos 7 nomes aparece uma vez em `laudo_anexos_portal.py`, com o texto original, e não é mais definido em `laudos.py`. Fora o import novo, o resto de `laudos.py` fica idêntico. |
| LA-02 | `pyflakes` não aponta nada no módulo novo nem nada novo em `laudos.py`. `python -c "import app.main"` carrega sem erro. |
| LA-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend tem o mesmo resultado antes e depois: os mesmos números de aprovados e pulados, nenhum erro e nenhum teste alterado. |
| LA-04 | Para os 7 nomes, `laudos.<nome>` continua existindo e é o mesmo objeto do módulo novo. |
| LA-05 | Depois do deploy no Stage, as leituras da API de laudos devolvem o mesmo conteúdo de antes do deploy. A única diferença aceita é `horas_uteis_decorridas`, que anda com o relógio. |
