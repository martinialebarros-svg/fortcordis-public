# Verificação

Base: `origin/stage` em `82ecc4b`. Worktree `cursor/laudo-domiciliar-tutor-whatsapp-5ee8`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | verificado | `test_laudo_eletro_upload_domiciliar.py`: upload avulso e upload ligado a agendamento domiciliar salvam sem clínica e sem veterinário parceiro, com `origem_atendimento=domiciliar`. Frontend: upload avulso e agendamento domiciliar enviam o campo e não exigem parceiro. |
| CA-002 | verificado | Backend recusa upload sem parceiro quando a origem não é domiciliar. Frontend mantém a mesma mensagem e não chama a API. Upload com clínica continua salvando. |
| CA-003 | verificado | `test_laudo_domiciliar_whatsapp.py`: envio para laudo domiciliar agendado e avulso; recusa laudo de clínica, laudo avulso sem flag e tutor divergente. |
| CA-004 | verificado | Lista mostra o botão para laudo domiciliar, inclusive avulso, e oculta no fluxo de clínica. Detalhe mostra o botão, chama `/laudos/{id}/whatsapp-tutor` e atualiza o estado após sucesso. |
| CA-005 | verificado | `test_liberar_laudo_sem_clinica_e_bloqueado` permanece. Gerar OS em upload domiciliar sem pagador parceiro continua 422. Testes de OS e WhatsApp de portal passaram. |
| CA-006 | verificado | Criação de ecocardiograma ligado a agendamento domiciliar grava `origem_atendimento=domiciliar`. Listagem marca laudo avulso com a flag própria. Migração faz backfill a partir do agendamento. |

Validação local em 22/12/2026:

- Backend: 75 testes aprovados (`test_laudo_domiciliar_whatsapp.py`, `test_laudo_eletro_upload_domiciliar.py`, `test_laudo_origem_atendimento_migration.py`, `test_laudo_eletro_ordem_servico.py`, `test_laudo_portal_release.py`, `test_laudo_portal_whatsapp_status.py`, `test_laudo_portal_whatsapp_parceiro.py`, `test_laudo_portal_whatsapp_seletor.py`).
- Frontend: `npx vitest run app/laudos`, 619 testes em 40 arquivos aprovados, incluindo upload, lista e detalhe.
- TypeScript: `tsc --noEmit --incremental false`, aprovado.
- ESLint dos arquivos frontend alterados com `--max-warnings=0`, aprovado.
- `git diff --check`, aprovado.

Testes usam dados fictícios e mocks, sem mensagens reais. Sem validação visual em navegador nesta sessão: o ambiente não subiu o app autenticado; a cobertura ficou nos testes de página e de API.
