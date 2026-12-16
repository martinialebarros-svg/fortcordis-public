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
| FM2-06 | aprovado com dados de Stage | Merge em `stage` (PR #130, `aaadf561`). `Deploy to Stage (VPS)` run `49766061602` aprovado, com canário autenticado em `release=aaadf561`. O mesmo roteiro de FM2-05 rodou no build de `aaadf561` com os dados do Stage, só com leituras: cabeçalho, cards, meios de pagamento, abas e filtros na tela inicial; as três abas; e as janelas Ajustar valor, Receber OS, Prévia do recibo e Editar OS abrindo e fechando. Zero erro de JavaScript e zero escrita. Comparado com o build anterior à mudança, 6 das 8 capturas são idênticas pixel a pixel. As outras duas diferem só em datas do dia: a data de recebimento pré-preenchida (14/12 → 16/12) e o horário de emissão do recibo. |

As capturas não foram commitadas: mostram dados de clientes do Stage, e o
repositório é público.
