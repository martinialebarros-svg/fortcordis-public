# Especificação

## Estrutura resultante

- **`app/services/laudo_aviso_whatsapp.py`** (novo) contém, com o texto
  original:
  - **Números de WhatsApp:** `_registered_clinic_whatsapp_numbers`,
    `_registered_partner_whatsapp_numbers` e `_normalized_whatsapp_numbers`.
  - **Destinos e idempotência:** `DESTINO_AVISO_CLINICA`, com o comentário que
    a explica, `_chave_destino_veterinario`,
    `_partner_whatsapp_idempotency_key`,
    `_partner_whatsapp_idempotency_key_por_vinculo` e
    `_link_fallback_idempotency_key`.
  - **Resumo e mensagem:** `_erro_aviso_whatsapp`, `_iso_ou_nulo`,
    `_resumo_destino_aviso_whatsapp` e `_mensagem_aviso_whatsapp`.
  - **Equipe e tutor:** `_equipe_do_exame` e `_load_envios_whatsapp_tutor`.
- **`app/api/v1/endpoints/laudos.py`** deixa de definir esses nomes e passa a
  importá-los do módulo novo. Fora isso, nada muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| LW-01 | Cada um dos 14 nomes aparece uma vez em `laudo_aviso_whatsapp.py`, com o texto original, e não é mais definido em `laudos.py`. O resto de `laudos.py` fica idêntico, exceto pelo import novo. |
| LW-02 | `pyflakes` não aponta nada no módulo novo. Em `laudos.py`, só aparecem a mais as reexportações intencionais. `python -c "import app.main"` carrega sem erro. |
| LW-03 | A suíte `pytest` do backend, rodada com as mesmas variáveis do CI, tem o mesmo resultado antes e depois: mesmos testes aprovados e pulados, nenhum erro, e nenhum teste alterado. |
| LW-04 | `laudos.<nome>` continua existindo para os 14 nomes, como o mesmo objeto do módulo novo. |
| LW-05 | Depois do deploy no Stage, as leituras da API de laudos, inclusive `/laudos/{id}/portal/equipe`, devolvem o mesmo conteúdo que antes do deploy. Só pode mudar `horas_uteis_decorridas`, um contador que anda com o relógio. |
