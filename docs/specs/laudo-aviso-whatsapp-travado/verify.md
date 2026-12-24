# Verificação

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | verificado | `[id]/page.aviso-whatsapp.test.tsx`: a janela some após o sucesso. No código anterior, o mesmo roteiro deixava uma janela em "Enviando..." e o React acusava chave repetida. |
| CA-002 | verificado | Mesmo arquivo: fecha com o envio em curso e mostra o resultado sem `alert`. |
| CA-003 | verificado | Testes do detalhe e da lista: limite de 60 s e mesma chave na nova tentativa. |
| CA-004 | verificado | Teste do detalhe: recusa 409 renova a chave. |
| CA-005 | verificado | `test_laudo_portal_whatsapp_link.py` e `test_whatsapp_template_delivery.py`. |
| CA-006 | verificado | Chromium local em 24/12/2026, API simulada: antes da correção (`f1c4ce8`) a janela seguia em "Enviando..." após o sucesso; com a correção ela some e o resultado aparece na página. |

Validação local em 23/12/2026:

- Backend: 2.903 testes, sem falhas (156 ignorados).
- Frontend: 3.278 testes Vitest em 189 arquivos. Na execução completa falhou apenas
  uma consulta ambígua do teste novo, corrigida e reexecutada com sucesso.
- TypeScript e ESLint completos aprovados.
- `node --test`: os 23 testes `.mjs`/`.js` passaram. O Node 22 local também tenta
  carregar os arquivos `.ts` do Vitest e falha neles; a CI usa Node 20.

Testes com dados fictícios, sem mensagens reais. O envio relatado em produção não
foi consultado: não havia acesso ao banco de produção.

Envio real pelo WhatsApp: não conferido. Stage não tem token; fica para a conferência
após a publicação em produção.
