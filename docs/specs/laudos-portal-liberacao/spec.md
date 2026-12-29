# Especificação

## Estrutura resultante

- **`app/services/laudo_portal_liberacao.py`** (novo) contém, com o texto
  original:
  - **Constantes:** `ORIGEM_PARCEIRO_NOMEADO` e `ORIGEM_PARCEIRO_VINCULO`.
  - **Auxiliar:** `_to_optional_int`.
  - **Destinatários e parceiros:** `_veterinarios_destinatarios_do_laudo`,
    `_load_veterinario_parceiro_or_422`, `_portal_veterinario_liberado`,
    `_difusao_by_clinic_id` e `_partners_liberados_by_exame_id`.
  - **Estado e downloads:** `_load_exam_id_by_laudo_id_map`,
    `_load_portal_downloads_by_laudo_id` e `_serialize_portal_release_state`.
  - **Gravação e mensagem:** `_upsert_portal_partner_release_target` e
    `_build_portal_release_success_message`.
- **`app/api/v1/endpoints/laudos.py`** deixa de definir esses nomes e passa a
  importá-los do módulo novo, logo depois do import de
  `laudo_conteudo_clinico`. Também deixa de importar `PortalPartnerClinicLink`,
  que só era usado pelas funções movidas. Fora isso, nada muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| LP-01 | Cada um dos 13 nomes aparece uma vez em `laudo_portal_liberacao.py`, com o texto original, e não é mais definido em `laudos.py`. O resto de `laudos.py` fica idêntico, exceto pelos imports. |
| LP-02 | `pyflakes` não aponta nada no módulo novo, não aponta nada novo em `laudos.py`, e `python -c "import app.main"` carrega sem erro. |
| LP-03 | A suíte `pytest` do backend tem o mesmo resultado antes e depois: mesmos testes aprovados e pulados, nenhum erro, e nenhum teste alterado. |
| LP-04 | `laudos.<nome>` continua existindo para os 13 nomes, como o mesmo objeto do módulo novo, e os testes que substituem nomes em `laudos` passam sem mudança. |
| LP-05 | Depois do deploy no Stage, as leituras da API de laudos (`GET /laudos`, `/laudos/pendentes`, `/exames`, e `/laudos/{id}`, `/laudos/{id}/comparacao-anterior` e `/laudos/{id}/portal/equipe` de cada laudo) devolvem o mesmo conteúdo que antes do deploy. Só pode mudar `horas_uteis_decorridas`, um contador que anda com o relógio. |
