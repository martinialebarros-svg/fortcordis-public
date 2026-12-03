# Verificação

Base de implementação: stage, commit 271da5b9eb5414118eb6872a95b33d10d56ba567. Arquivos obtidos da versão pública atual; trabalho isolado em worktree.

| ID | Status | Evidência |
| --- | --- | --- |
| CA-001 | verificado | 8 testes unitários da política, incluindo cada grupo ausente e conclusão vazia. |
| CA-002 | verificado | Testes de placeholders, invisíveis, conteúdo fora da seção e limitação técnica. |
| CA-003 | verificado | 9 testes de guardas de emissão, incluindo cache antigo, token externo, ausência de publicação e ausência de envio. Regressões de portal/WhatsApp aprovadas. |
| CA-004 | verificado | Laudo completo enfileira PDF; ECG, pressão e ultrassom mantêm os fluxos existentes nos testes. |
| CA-005 | parcial | Três cenários de download executados sobre o TypeScript transpilado: 422 inicial, cache recusado e fallback indisponível. Sintaxe das alterações TS/TSX validada. Vitest local não iniciou workers (timeout); execução no CI pendente. |
| CA-006 | verificado | Prévia com marca de rascunho e salvamento incompletos aceitos; PDF oficial bloqueado via HTTP. Regressões de editor/rascunhos aprovadas. |

Não houve envio de mensagens ou alteração de laudos de pacientes durante a validação.

Comandos: `FORTCORDIS_PROCESS_ROLE=api python -m unittest discover -s backend/tests -p "test_laudo*.py"` e suítes `test_portal*.py`, `test_echo_pdf_preview.py`, `test_echo_existing_editor.py`. A execução local usou as versões disponíveis das dependências já instaladas e nenhum serviço real. O processo API evita iniciar os trabalhadores de fundo durante os testes HTTP.

Resultado final local: 327 testes de backend aprovados em 42,951 s. O teste HTTP de prévia comprova que conteúdo incompleto pode ser salvo e visualizado como rascunho, enquanto o PDF oficial retorna 422. Três cenários do download no frontend aprovados em execução independente sobre o código transpilado.
