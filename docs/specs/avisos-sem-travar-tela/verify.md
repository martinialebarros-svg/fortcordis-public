# Verificação

Base: `stage` em `f1e46a4`.

| Critério | Evidência | Status |
| --- | --- | --- |
| AV-01 | Troca feita por script que mantém o argumento de cada chamada: 11 de sucesso, 13 de atenção e 10 de erro. A busca por `alert(` em `app/configuracoes` não encontra nada. | aprovado localmente |
| AV-02 | `lib/avisos.test.tsx` cobre os três tipos, a ausência de `window.alert` e o fechamento. | aprovado localmente |
| AV-03 | Teste automatizado e Playwright: erro em y=24 e atenção em y=92 (1366 px), ambos no topo da pilha. Antes da opção `expand`, o segundo cobria o primeiro. | aprovado localmente |
| AV-04 | Build local com API falsa, em 1366x800 e iPhone 13 emulado: sucesso, erro e atenção visíveis, nenhum aviso após 5 s, nenhuma janela do navegador e nenhum erro de JavaScript ou de CSP. | aprovado localmente |
| AV-05 | `tsc --noEmit`, `eslint .` e `next build` sem erros. Vitest: 195 arquivos e 3.336 testes. `node --test` no Node 20, o do CI: 23 testes. | aprovado localmente |
| AV-06 | Conferir depois do merge em `stage`. | pendente |

No Node 22, `node --test` também tenta rodar os arquivos `.ts` do Vitest e acusa
82 falhas. Todas são de arquivos `.ts` e não ocorrem no Node 20.
