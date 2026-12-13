# Verificação — botões +/− das medidas do eco visíveis

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | Diff: `min-w-0` adicionado ao `input` do `MedidaInput` nos dois editores. |
| CA-002 | aprovado em Stage | Laudo fictício 64, cliques de teste do Playwright nos 78 botões. Código atual: 58 inacessíveis em 1024 e 1280 px, 36 em 1440 px e 0 em 1920 px. Com `min-w-0` aplicado na página: 0 inacessíveis nas quatro larguras. |
| CA-003 | aprovado em Stage | 13/12/2026, deploy `1464fcb`: 390 e 768 px sem rolagem horizontal e 78/78 botões clicáveis nos dois editores. |
| CA-004 | aprovado por revisão | Só a classe CSS mudou. |

A medição de CA-002 aplicou a classe pelo navegador sobre o build atual de
Stage. A confirmação com o código publicado fica para depois do deploy.

## Verificações executadas

Base: `origin/stage` `b86fedc`.

- `vitest run --maxWorkers=4`: 180 arquivos e 3.247 testes aprovados.
- `tsc --noEmit`: aprovado.
- `eslint --max-warnings=0` nos dois arquivos alterados: aprovado.

## Conferência em Stage — código publicado

13/12/2026, deploy `1464fcb` (PRs #119 e #120). Cliques de teste do
Playwright nos 78 botões, em `/laudos/64/editar` (laudo QA) e `/laudos/novo`:
0 não clicáveis em 390, 768, 1024, 1280, 1440 e 1920 px; nenhuma rolagem
horizontal; `min-w-0` presente no campo publicado.
