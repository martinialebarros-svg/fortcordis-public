# Verificação — botões +/− das medidas do eco visíveis

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | Diff: `min-w-0` adicionado ao `input` do `MedidaInput` nos dois editores. |
| CA-002 | aprovado em Stage por simulação | Laudo fictício 64, cliques de teste do Playwright nos 78 botões. Código atual: 58 inacessíveis em 1024 e 1280 px, 36 em 1440 px e 0 em 1920 px. Com `min-w-0` aplicado na página: 0 inacessíveis nas quatro larguras. |
| CA-003 | pendente | Conferir em 390 px depois do deploy em Stage. |
| CA-004 | aprovado por revisão | Só a classe CSS mudou. |

A medição de CA-002 aplicou a classe pelo navegador sobre o build atual de
Stage. A confirmação com o código publicado fica para depois do deploy.

## Verificações executadas

Base: `origin/stage` `b86fedc`.

- `vitest run --maxWorkers=4`: 180 arquivos e 3.247 testes aprovados.
- `tsc --noEmit`: aprovado.
- `eslint --max-warnings=0` nos dois arquivos alterados: aprovado.
