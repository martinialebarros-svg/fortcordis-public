# Verificação

Base: `stage` em `336384f`.

| Critério | Evidência | Status |
| --- | --- | --- |
| PG-01 | `test_coluna_estado_vale_como_status` falhou antes da mudança (`[] != ['pendente']`) e passa depois. | aprovado localmente |
| PG-02 | `test_tabela_de_etapas_com_resultado_continua_ignorada` passa. | aprovado localmente |
| PG-03 | `python3 -m unittest tests.test_promotion_verify_pending`: 12 testes OK, os 10 anteriores sem alteração. | aprovado localmente |
| PG-04 | `check_promotion_verify_pending.py --base-sha ed05cd0 --head-sha 336384f`: antes "nenhum criterio pendente", agora `FAILED` com 1 pendência. | aprovado localmente |
| PG-05 | Simulação sobre os 9 `verify.md` com coluna `Estado`: a única pendência nova é a de `eco-referencias-felinos-juvenis-aproximacao`. | aprovado localmente |

A pendência do eco já está em produção, promovida com a label
`promocao-com-pendencia`. Ela continua aberta no `verify.md` daquela feature e
vai voltar a aparecer na próxima promoção que tocar a feature, até ser fechada.
