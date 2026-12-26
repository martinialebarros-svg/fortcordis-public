# Verificação

Base: `stage` em `296b099`. `page.tsx` passou de 3.224 para 1.767 linhas. Os
13 componentes novos somam 1.944 linhas; 1.581 delas vieram da página.

| Critério | Status | Evidência |
| --- | --- | --- |
| CE-01 | aprovado localmente | Um script confere que os 13 blocos (1.581 linhas) estão nos componentes linha a linha, só com a indentação ajustada. Com os blocos repostos no lugar dos componentes, o trecho a partir de `export default function ConfiguracoesPage` fica idêntico ao original. Dos imports da página saíram só os nomes que passaram a ser usados apenas nos componentes: `formatCalendarDate`, `DIAS_SEMANA_LABELS`, `formatarDiasAFrenteInput`, oito funções do painel do bot e quatro ícones. |
| CE-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/configuracoes --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` não aponta nada em `app/configuracoes`. Nenhum arquivo contém caminho absoluto. |
| CE-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| CE-04 | aprovado localmente | `next build` concluído nas duas versões; `/configuracoes` tem 35,3 kB antes e 36,2 kB depois. |
| CE-05 | aprovado localmente | Rodei o build de `stage` (`296b099`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API, no roteiro de 9 estados da etapa 2. A aba Empresa é capturada inteira, com todos os cartões, inclusive os dados do painel do bot vindos do Stage. As rotas de administração, que a chave não acessa, responderam com dados fictícios no navegador do teste, iguais nas duas versões. O texto das páginas, os campos, os seletores e as chamadas à API ficaram idênticos; só variou o tempo de carregamento que a página mede. As 18 capturas, de tela e de página inteira, ficaram iguais pixel a pixel. Nenhuma escrita chegou ao Stage. A conferência depois do merge, com o build publicado no Stage, fica registrada à parte. |
