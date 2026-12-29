# Verificação

| Critério | Evidência | Estado |
| --- | --- | --- |
| CA-001 | `backend/tests/test_agenda_ranking_encaixe_adjacente.py::test_exemplo_vet_world_prioriza_vao_apos_12h45_para_casa_pet` | passou |
| CA-002 | `backend/tests/test_agenda_ranking_encaixe_adjacente.py::test_limite_exibe_encaixes_priorizados` | passou |
| CA-003 | `backend/tests/test_agenda_ranking_encaixe_adjacente.py::test_mesma_clinica_continua_na_frente_da_mesma_regiao` | passou |
| CA-004 | `backend/tests/test_agenda_ranking_encaixe_adjacente.py::test_dia_sem_agendamentos_mantem_ordem_atual` | passou |
| CA-005 | `backend/tests/test_agenda_ranking_encaixe_adjacente.py::test_assistente_mostra_vao_da_data_pedida_antes_de_horario_distante` | passou |

Em 29/12/2026, `python3 -m unittest discover -s tests -p 'test_agenda*.py'` rodou 297 testes: 291 passaram e 6 foram pulados. Isso inclui `test_agenda_sugestao_janela_operacional.py`, `test_agenda_preferencias_encaixes.py` e `test_agenda_assistente_orquestrador_metricas.py`.

A janela **Novo agendamento** continua exibindo `panorama_ofertas.items` na ordem da API; não houve mudança de frontend. A conferência visual no navegador não foi feita neste ambiente.
