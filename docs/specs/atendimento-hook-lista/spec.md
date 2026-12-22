# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useListaAtendimentos.ts` | Estados da lista (`lista`, `clinicaFiltroAplicado`, `busca`, `statusFiltro`, `clinicaFiltro`, `dataInicioFiltro`, `dataFimFiltro`, `documentacaoIncompletaFiltro`, `paginaLista`, `totalLista`), os derivados `filtered` e `totalPaginasLista` e as ações `carregarLista`, `aplicarFiltrosLista` e `limparFiltrosLista`. |
| `frontend/app/atendimento/page.tsx` | Chama `useListaAtendimentos({ setErro })` e desestrutura só os nomes que ainda usa. |

A chamada fica onde estava o primeiro estado da lista. `setErro` é declarado
antes. O TypeScript recusaria qualquer uso durante a renderização antes da
declaração (TS2448), e a checagem passa.

`carregarLista` continua sendo uma função comum, recriada a cada renderização,
como antes; quem a chama (abertura da tela, salvar, finalizar, excluir e os
botões do painel) recebe a versão da renderização atual, com os filtros
atuais, exatamente como antes.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HL-01 | As linhas de estado, derivados e ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HL-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HL-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HL-04 | `next build` conclui e gera `/atendimento`. |
| HL-05 | Com os dados do Stage, só leitura: no painel "Casos recentes", busca, filtros, limpar, atualizar e a lista vazia produzem as mesmas chamadas à API, a mesma contagem, os mesmos itens e as mesmas capturas da versão anterior. |
| HL-06 | Em Stage, depois do merge, o painel "Casos recentes" lista os atendimentos e os filtros funcionam como antes. |
