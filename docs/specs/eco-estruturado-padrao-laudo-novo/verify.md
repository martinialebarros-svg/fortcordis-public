# Verificação — laudo novo já usa o estruturado

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `echo-draft-new-page.test.tsx`: "laudo novo já nasce com o estruturado marcado…" confere `usar_no_laudo: true` no rascunho salvo. A restauração de rascunho (`setEcocardiogramaEstruturado(snapshot…)`) não foi alterada. |
| CA-002 | aprovado localmente | Mesmo teste: com estruturado vazio, o `confirm` de salvamento traz "análise qualitativa ainda não foi aplicada". |
| CA-003 | aprovado localmente | Mesmo teste: `POST /laudos` com `ecocardiograma_estruturado: null`. |
| CA-004 | aprovado por revisão | Diff só toca `laudos/novo/page.tsx`; `criarEcocardiogramaEstruturadoInicial` e o editor de edição ficam iguais. |
| Stage | pendente | Abrir laudo novo no Stage e ver a caixa já marcada. |

## Verificações executadas

Base: `origin/stage` `8e20235`.

- `vitest run app/laudos`: 36 arquivos e 601 testes aprovados.
- `tsc --noEmit`: aprovado.
- `npm run lint` (`--max-warnings=0`): aprovado.
