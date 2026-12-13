# Verificação — casas decimais nas medidas do eco

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `lib/echo-measure-step.test.ts`: vírgula e ponto, + e −. |
| CA-002 | aprovado localmente | Testes `0,29`, `1,10`, `9,99`. |
| CA-003 | aprovado localmente | Testes `12,345`, `0,005`, `12`, `12,3`, `12,`, `,5`. |
| CA-004 | aprovado localmente | Testes `0,00`, `0`, `0,01` com −. |
| CA-005 | aprovado localmente | Testes de vazio e só espaços. |
| CA-006 | aprovado localmente | Testes `abc`, `12,3,4`, `1.2,3`, `-1`, `1e3`, `12 mm`, `,`, `.`, inteiro acima do limite seguro. |
| CA-007 | aprovado por revisão | `adjust` retorna antes do cálculo quando `readOnly`; os botões não são renderizados nesse modo. |
| CA-008 | aprovado em Stage | 12/12/2026, deploy `b86fedc`: laudo QA 64 (edição) e laudo novo com paciente fictício. Tela `12,34` → + `12,35` → − `12,34`; `9,99` → `10,00`; `0,00` − fica `0,00`; `abc` e vazio inalterados. Prévia PDF nos dois editores: "DIVEd … 12.35 mm". Reconferido em 13/12 (deploy `1464fcb`) em 1280 e 390 px. |

## Verificações executadas

Base: `origin/stage` `336384f`.

- `vitest run lib/echo-measure-step.test.ts`: 9 testes aprovados.
- `vitest run --maxWorkers=4`: 180 arquivos e 3.247 testes aprovados.
- `tsc --noEmit`: aprovado.
- `eslint --max-warnings=0` nos quatro arquivos alterados: aprovado.
- `node --test`: os 23 testes Node aprovados. No Node 22.23 local o comando
  também tenta executar os arquivos `*.test.ts` do Vitest e os marca como
  falha; isso já ocorria em `stage` antes desta mudança (80 falhas sem ela,
  81 com o novo arquivo Vitest) e não é causado por ela.

Os editores não foram operados no navegador na etapa local; CA-008 foi conferido em Stage (abaixo).

## Conferência em Stage

- 12/12/2026, deploy `b86fedc` (PRs #116 e #117): Playwright autenticado no
  Stage, laudo QA 64 (paciente e tutor fictícios) e laudo novo com paciente
  fictício "QA DECIMAIS STAGE 20261212". Valores e prévias conforme CA-008.
  Nenhum laudo emitido; a medida do rascunho do laudo 64 foi restaurada.
- 13/12/2026, deploy `1464fcb`: `12,34` → + → `12,35` → − → `12,34` no laudo
  novo em 1280 e 390 px.
