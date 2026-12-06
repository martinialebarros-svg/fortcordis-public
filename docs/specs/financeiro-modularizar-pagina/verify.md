# Verificação

Base: `stage` em `ed8cd0c`. A página passou de 4.848 para 2.970 linhas. O maior
componente novo (`AbaOrdens.tsx`) tem 460 linhas.

| Critério | Evidência | Status |
| --- | --- | --- |
| FM-01 | Script compara o corpo de cada um dos 9 componentes com o `page.tsx` anterior, normalizando só os espaços: os 9 aparecem literalmente no original. | aprovado localmente |
| FM-02 | Trechos movidos por recorte de linhas, sem redigitação. Única edição: `export` no início e 2 espaços a menos de indentação nas funções que estavam dentro do componente. | aprovado localmente |
| FM-03 | `npx tsc --noEmit -p .` e `npx eslint app/financeiro --max-warnings=0` saem com código 0. Os tipos das props vêm do compilador. Nenhuma prop usa `any`. | aprovado localmente |
| FM-04 | `npx vitest run`: 178 arquivos e 3.235 testes aprovados, mesmo total de `stage`. `app/financeiro/page.test.tsx`: 52 aprovados. Nenhum teste alterado. | aprovado localmente |
| FM-05 | `next build` concluído. `/financeiro` gerado com 37,4 kB. | aprovado localmente |
| FM-06 | Conferência manual em Stage após o deploy. | pendente |

## Observação sobre `node --test`

Neste ambiente, com Node 22, `node --test` também recolhe arquivos `.ts` do
Vitest e reporta 79 falhas. A mesma contagem aparece em `stage` sem nenhuma
alteração. Os 23 testes nativos passam. O CI usa Node 20, que não recolhe esses
arquivos.
