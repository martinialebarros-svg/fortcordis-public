# Verificação — prévia do eco explica o que falta

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `useEchoPdfPreview.test.tsx`: "pendência resolvível pelo usuário mostra o motivo…". |
| CA-002 | aprovado localmente | Os testes existentes de falha genérica ("private provider detail" não aparece), não-PDF e timeout continuam passando. |
| CA-003 | aprovado localmente | `echo-draft-new-page.test.tsx`: "sem nome do paciente, a prévia explica o motivo e não chama o servidor". O teste falha no código anterior. |
| CA-004 | aprovado por revisão | Diff: cinco pré-condições trocadas para `EchoPreviewBlockedError` com os textos fixos. |
| CA-005 | aprovado localmente | O teste do hook gera a prévia na segunda tentativa e limpa o erro. |
| Stage | pendente | Depois do deploy, abrir laudo novo sem paciente e conferir a mensagem. |

## Verificações executadas

Base: `origin/stage` `b86fedc`.

- `vitest run --maxWorkers=4`: 180 arquivos e 3.249 testes aprovados.
- `tsc --noEmit`: aprovado.
- `eslint --max-warnings=0` nos cinco arquivos alterados: aprovado.
