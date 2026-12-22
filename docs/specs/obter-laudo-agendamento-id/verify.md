# Verificação

Base: `origin/stage` em `95266fc`. Worktree da branch `cursor/fix-obter-laudo-agendamento-id-b1cd`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | verificado | `test_upload_domiciliar_avulso_salva_sem_parceiro` confirma `agendamento_id=null` no detalhe. `test_upload_herda_domiciliar_do_agendamento_sem_parceiro` confirma o `agendamento_id` persistido. |
| CA-002 | verificado | `test_obter_laudo_serializes_missing_agendamento_id_as_null` chama `obter_laudo` com fake sem `agendamento_id` e recebe `null`. |
| CA-003 | verificado | `test_historical_age_matches_exam_for_all_report_types_and_pdf_paths` passou, inclusive os 20 subtestes `saved_report` que falhavam no quality-gate. |
| CA-004 | verificado | 75 testes aprovados em `test_laudo_domiciliar_whatsapp.py`, `test_laudo_eletro_upload_domiciliar.py`, `test_laudo_origem_atendimento_migration.py`, `test_laudo_eletro_ordem_servico.py`, `test_laudo_portal_release.py`, `test_laudo_portal_whatsapp_status.py`, `test_laudo_portal_whatsapp_parceiro.py` e `test_laudo_portal_whatsapp_seletor.py`. Upload domiciliar sem parceiro e envio ao tutor seguem aceitos; portal e OS continuam exigindo parceiro. |

Validação local em 22/12/2026:

- Reprodução pré-correção: 20 erros `AttributeError: 'types.SimpleNamespace' object has no attribute 'agendamento_id'` em `obter_laudo`.
- `python -m unittest discover -s backend/tests -p "test_*.py"`: 2901 testes, OK (skipped=156).
- `PYTHONPATH=.:tests pytest` nos arquivos de laudo domiciliar/portal acima: 75 passed.
- `git diff --check`: aprovado.

Testes usam dados fictícios e mocks, sem mensagens reais.
