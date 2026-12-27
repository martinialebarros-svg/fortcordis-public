# Verificação

Base: `stage` em `10f1b38`. `NovoAgendamentoModal.tsx` passou de 3.644 para
3.368 linhas. `useRacasAnimal.ts` tem 176 linhas e `utilitarios.ts` foi de 337
para 509 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| AR-01 | aprovado localmente | Um script confere que as 14 funções (153 linhas) estão uma vez em `utilitarios.ts`, com o texto original menos um nível de indentação, e que as 17 partes do hook (118 linhas) estão uma vez em `useRacasAnimal.ts`. Nenhuma delas continua na janela. A janela só ganhou os 13 nomes no import de `utilitarios`, o import do hook e a chamada dele. Ela perdeu o import de `@/lib/racas`, que agora só o hook usa. O conteúdo anterior de `utilitarios.ts` ficou intacto, e só ganhou dois tipos no import de `./tipos`. |
| AR-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`), sem nenhum novo. Nenhum arquivo contém caminho absoluto. |
| AR-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AR-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` tem 64,1 kB antes e 64,5 kB depois. |
| AR-05 | aprovado localmente | Rodei o build de `stage` (`10f1b38`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API. **Roteiro de 18 estados:** na primeira rodada, a lista de serviços e de tutores chegou do Stage depois da captura em uma das versões. Com a ordem invertida, o texto ficou idêntico, e 16 das 18 capturas ficaram iguais pixel a pixel. Nas outras 2, só mudaram 12 pixels de suavização num canto arredondado da janela, como nas etapas anteriores. **Roteiro novo de raças, com 8 capturas e espécie Canina:** cadastrar "Raca Teste Um", tentar de novo em minúsculas (recusada como já cadastrada), editar para "Raca Teste Dois", recarregar a página (a raça continua salva no navegador) e excluir. O texto, o conteúdo salvo no navegador a cada passo e as 8 capturas ficaram idênticos nas duas versões. Nada disso chega à API. Nenhuma escrita chegou ao Stage. A conferência depois do merge fica registrada à parte. |
