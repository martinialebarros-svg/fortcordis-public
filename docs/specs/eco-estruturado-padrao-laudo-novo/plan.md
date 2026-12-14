# Plano — laudo novo já usa o estruturado

1. Em `frontend/app/laudos/novo/page.tsx`, iniciar o estado com
   `usar_no_laudo: true` e criar `qualitativaEstruturadaAplicada`
   (caixa marcada e algum texto). Usá-la no aviso de salvamento, na aba de
   destino desse aviso e em `qualitativeApplied` da conferência final.
2. Teste em `frontend/app/laudos/echo-draft-new-page.test.tsx`: rascunho salvo
   com `usar_no_laudo: true`, aviso de qualitativa pendente ainda aparece com
   estruturado vazio, payload com estruturado `null`.
3. Vitest de `app/laudos`, `tsc` e lint. Depois do deploy, conferir no Stage.

## Rollback

Reverter o PR.
