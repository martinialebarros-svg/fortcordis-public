# Verificação

Base: `stage` em `462c41e`. A página passou de 2.970 para 2.558 linhas. Os 8
componentes novos somam 698 linhas; o maior é `FiltrosFinanceiro.tsx`, com 241
(30 props).

| Critério | Status | Evidência |
| --- | --- | --- |
| FM2-01 | aprovado localmente | Script compara o corpo de cada componente com o `page.tsx` de `462c41e`, linha a linha, ignorando só a indentação: os 8 são idênticos (19, 31, 11, 92, 82, 38, 163 e 38 linhas). Tabs soltas no início de algumas linhas do original viraram espaços. |
| FM2-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/financeiro --max-warnings=0` saem com código 0. Tipos das props vindos do compilador; nenhum `any`. |
| FM2-03 | aprovado localmente | `npx vitest run --maxWorkers=2`: 181 arquivos e 3.252 testes aprovados. `app/financeiro`: 52 aprovados. Nenhum teste alterado. |
| FM2-04 | aprovado localmente | `next build` concluído, `/financeiro` gerado. |
| FM2-05 | aprovado com dados de Stage | Builds de `462c41e` (antes) e desta branch (depois) rodando localmente contra a API do Stage, por repassador que só deixa passar GET, e o navegador bloqueando qualquer outro método. Mesmo roteiro nos dois: zero erro de JavaScript e zero escrita. 7 das 8 capturas são idênticas pixel a pixel. Na prévia do recibo, 91 pixels mudam numa área de 10×15 px, que é o horário de emissão do recibo, gerado na hora. |
| FM2-06 | pendente | Abrir o Financeiro em Stage depois do merge. |

As capturas não foram commitadas: mostram dados de clientes do Stage, e o
repositório é público.
