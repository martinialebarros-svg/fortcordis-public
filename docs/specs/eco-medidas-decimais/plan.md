# Plano — casas decimais nas medidas do eco

## Fase única (frontend)

1. Criar `frontend/lib/echo-measure-step.ts` com a função pura e testes Vitest
   em `frontend/lib/echo-measure-step.test.ts` cobrindo CA-001 a CA-006.
2. Substituir `handleIncrement`/`handleDecrement` do `MedidaInput` em
   `frontend/app/laudos/novo/page.tsx` e
   `frontend/app/laudos/[id]/editar/page.tsx` pela função, mantendo o bloqueio
   de `readOnly` (CA-007) e só chamando `onChange` quando o valor muda.
3. Rodar Vitest completo, `tsc --noEmit` e lint dos arquivos alterados.
4. Em Stage: criar e editar um laudo fictício, conferir tela, prévia e PDF
   (CA-008).

## Rollback

Reverter o PR. Não há dados nem esquema alterados.
