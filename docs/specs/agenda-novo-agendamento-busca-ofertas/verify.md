# Verificação

Base: `stage` em `4454fb7`. `NovoAgendamentoModal.tsx` passou de 2.542 para
2.464 linhas, e `useBuscarSugestoesHorario.ts` tem 182.

| Critério | Status | Evidência |
| --- | --- | --- |
| AB-01 | aprovado | Um script confere que as 105 linhas de `buscarSugestoesHorario` estão uma vez em `useBuscarSugestoesHorario.ts`, com o texto original, e não estão mais na janela. Fora isso, a janela só ganhou o import do hook e a chamada no mesmo lugar, e perdeu o import do tipo `AssistenteOfertaResponse`. |
| AB-02 | aprovado | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`). Nenhum arquivo contém caminho absoluto. |
| AB-03 | aprovado | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AB-04 | aprovado | `next build` concluído nas duas versões; `/agenda` tem 65,5 kB antes e 66,2 kB depois. |
| AB-05 | aprovado | Rodei o build de `stage` (`4454fb7`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API. **Roteiro de 18 estados:** o texto e as 18 capturas ficaram idênticos, pixel a pixel; ele inclui o assistente pedindo os dados que faltam. **Roteiro da etapa 8, com 13 capturas:** gera duas ofertas com resposta local e as recusa; gera zero ofertas num dia passado e libera o lançamento retroativo; inclui ainda a exceção administrativa e as confirmações ao salvar. O texto, os avisos, as consultas e as gravações tentadas, com o conteúdo completo dos dois pedidos de ofertas, ficaram idênticos nas duas versões. Quatro capturas diferem entre 6 e 32 pixels, só na borda da janela sobre o fundo desfocado, que é suavização de borda. Nenhuma escrita chegou ao Stage. **Depois do merge (#228):** o deploy do Stage concluiu (`release=2b48524f`, canário aprovado, nenhuma migração pendente). A árvore de `stage` é igual à do PR. Os dois roteiros, rodados de novo contra o Stage atualizado, deram o mesmo texto, os mesmos avisos e os mesmos pedidos que antes do merge, sem nenhuma escrita no Stage. |
