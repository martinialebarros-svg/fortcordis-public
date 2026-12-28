# Verificação

Base: `stage` em `b0049b3`. `NovoAgendamentoModal.tsx` passou de 2.464 para
2.232 linhas, e `useSugestaoProximidade.ts` tem 363.

| Critério | Status | Evidência |
| --- | --- | --- |
| AP-01 | aprovado localmente | Um script confere que as 261 linhas de `buscarSugestaoProximidade` estão uma vez em `useSugestaoProximidade.ts`, com o texto original, e não estão mais na janela. Fora isso, a janela só ganhou o import do hook e a chamada logo depois de `buscarSugestoesOperacionais`, e perdeu cinco imports que ficaram sem uso. |
| AP-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`). Nenhum arquivo contém caminho absoluto. |
| AP-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AP-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` tem 65,9 kB antes e 66,4 kB depois. |
| AP-05 | aprovado localmente | Rodei o build de `stage` (`b0049b3`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API. **Roteiro de 18 estados e roteiro das ações do assistente, com 13 capturas:** o texto, os avisos, as consultas e as gravações tentadas ficaram idênticos. **Roteiro novo da proximidade, com 6 capturas:** abre a edição de um agendamento, troca a clínica e o serviço e passa por três casos, com respostas locais para a sugestão de proximidade e para os horários operacionais. (1) Sugestão dentro do limite, confirmação aceita: a data passa para 29/12/2026 e o horário 10:30 é aplicado. (2) Sugestão acima do limite, confirmação recusada: a data fica como estava. (3) Resposta sem sugestão. O texto, as confirmações, as consultas e o conteúdo completo dos pedidos ficaram idênticos nas duas versões. Algumas capturas diferem em até 64 pixels. As diferenças fortes estão só nos cantos arredondados de baixo da janela, sobre o fundo desfocado, e as demais não passam de 2 em 255, ou seja, suavização de borda. Nenhuma escrita chegou ao Stage. A conferência depois do merge fica registrada à parte. |
