# Intenção — casas decimais nas medidas do eco

## Problema

Nos editores de ecocardiograma (laudo novo e edição), os botões **+** e **−**
ao lado de cada medida liam o valor com `parseFloat`, que ignora tudo depois de
uma vírgula. O campo sugere vírgula (`placeholder="0,00"`), então ao digitar
`12,34` e clicar em **+** a medida virava `12.01`. O valor errado pode chegar
ao laudo emitido sem que o profissional perceba.

Origem: achado U01 do relatório de melhorias de 11/12/2026 (prioridade alta),
confirmado no código de `stage` em `frontend/app/laudos/novo/page.tsx` e
`frontend/app/laudos/[id]/editar/page.tsx`.

## Objetivo

O ajuste por botões deve partir exatamente do valor digitado, com vírgula ou
ponto, e alterar apenas 0,01, sem perder casas nem sobrescrever texto inválido.

## Não objetivos

- Não altera a digitação livre no campo, o salvamento, o backend, o PDF nem
  laudos já emitidos.
- Não revisa nem corrige laudos antigos em lote. Se houver suspeita de laudo
  afetado, a conferência é manual.
- Não altera `EchoOutflowMeasurements`, que já converte a vírgula.

## Risco

Baixo. Mudança restrita ao frontend, sem migração. Rollback é reverter o PR.
