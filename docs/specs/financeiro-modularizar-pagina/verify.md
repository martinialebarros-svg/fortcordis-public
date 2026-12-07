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
| FM-06 | Merge em `stage` (PR #107, `feb91b24`). `Deploy to Stage (VPS)` run `47695809955` aprovado: `quality-gate` completo, backend saudável e canário autenticado com `release=feb91b24`. Navegação automatizada (Playwright) no build de `feb91b24` com os dados reais do Stage, por repassador somente leitura: as três abas abrem, um grupo de cobrança expande, e as janelas Ajustar valor, Receber OS, Prévia do recibo e Editar OS abrem e fecham. Zero erro de JavaScript e zero requisição de escrita. O mesmo roteiro no build de `ed8cd0c` (antes da mudança) gerou capturas idênticas, ver nota abaixo. | aprovado com dados de Stage |

## Observação sobre `node --test`

Neste ambiente, com Node 22, `node --test` também recolhe arquivos `.ts` do
Vitest e reporta 79 falhas. A mesma contagem aparece em `stage` sem nenhuma
alteração. Os 23 testes nativos passam. O CI usa Node 20, que não recolhe esses
arquivos.

## Conferência com dados de Stage

O frontend publicado em Stage exige sessão de navegador, que este ambiente não
tem. A conferência usou o mesmo código (`feb91b24`) compilado localmente, com a
API apontando para o Stage por um repassador que só aceita `GET` e `HEAD`. O
navegador tinha uma segunda trava contra qualquer outro método. Nenhuma escrita
foi tentada.

O roteiro rodou também sobre o build de `ed8cd0c`, sem a mudança, e as capturas
foram comparadas pixel a pixel. Seis das oito são idênticas. As duas restantes
variam por tempo: a hora de emissão do PDF do recibo, e a posição do campo de
data na janela Receber OS. Essa posição oscila também entre duas execuções da
mesma versão, e em uma das rodadas as duas versões ficaram idênticas.

A janela de prévia do recibo aparece cortada na borda esquerda em 1440 px de
largura. O corte é igual em `ed8cd0c`, portanto anterior a esta entrega.
