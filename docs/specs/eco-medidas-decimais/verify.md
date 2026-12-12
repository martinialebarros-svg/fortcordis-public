# Verificação — casas decimais nas medidas do eco

Registro histórico de trabalho paralelo de Stage, mantido para preservar a estrutura SDD. O código desta frente não integra a promoção do aviso de idade. CA-008 continua pendente para essa frente em Stage; não é requisito do aviso de idade nem comprova homologação dos passos decimais.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `lib/echo-measure-step.test.ts`: vírgula e ponto, + e −. |
| CA-002 | aprovado localmente | Testes `0,29`, `1,10`, `9,99`. |
| CA-003 | aprovado localmente | Testes `12,345`, `0,005`, `12`, `12,3`, `12,`, `,5`. |
| CA-004 | aprovado localmente | Testes `0,00`, `0`, `0,01` com −. |
| CA-005 | aprovado localmente | Testes de vazio e só espaços. |
| CA-006 | aprovado localmente | Testes `abc`, `12,3,4`, `1.2,3`, `-1`, `1e3`, `12 mm`, `,`, `.`, inteiro acima do limite seguro. |
| CA-007 | aprovado por revisão | `adjust` retorna antes do cálculo quando `readOnly`; os botões não são renderizados nesse modo. |
| CA-008 | fora desta promoção | Conferir em Stage, com laudo fictício, tela, prévia e PDF na criação e na edição. |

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

Os editores não foram operados no navegador nesta etapa; CA-008 fica para Stage.
