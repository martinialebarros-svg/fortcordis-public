# Verificação

Base: `stage` em `2775b51`. `NovoAgendamentoModal.tsx` passou de 2.695 para
2.542 linhas. `useAcoesAdminAssistente.ts` tem 190 linhas, e
`useConfirmacoesAgendamento.ts`, 87.

| Critério | Status | Evidência |
| --- | --- | --- |
| AD-01 | aprovado localmente | Um script confere que as 121 linhas das seis ações estão uma vez em `useAcoesAdminAssistente.ts` e as 65 linhas das três confirmações uma vez em `useConfirmacoesAgendamento.ts`, com o texto original, e que nenhuma delas está mais na janela. Comparada ao original sem esses trechos e sem a linha em branco que vinha depois das ações, a janela só ganhou os dois imports e as duas chamadas, e perdeu os imports dos tipos `ConflitoDeslocamentoDetail` e `ReservaExpiradaDetail`. |
| AD-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`). Nenhum arquivo contém caminho absoluto. |
| AD-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AD-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` tem 65,3 kB antes e 65,7 kB depois. |
| AD-05 | aprovado localmente | Rodei o build de `stage` (`2775b51`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API. **Roteiro de 18 estados:** o texto e as 18 capturas ficaram idênticos, pixel a pixel. **Roteiro novo das ações administrativas, com 13 capturas:** exceção administrativa (abrir, aviso ao conceder sem motivo, conceder, revogar); encerrar sem agendamento, com a gravação bloqueada e o mesmo aviso de erro; ofertas geradas com resposta local e recusa de todas; janela aberta num dia passado sem ofertas e liberação do lançamento retroativo; edição de um agendamento salva com respostas locais em sequência, que mostrou a confirmação de reserva expirada, a de conflito de deslocamento e o erro final. O texto, os avisos, as consultas e as gravações tentadas, com o conteúdo de cada uma, ficaram idênticos nas duas versões. Duas capturas diferem em 6 e 9 pixels, com diferença de cor de no máximo 2 em 255. Nenhuma escrita chegou ao Stage. A confirmação de agenda fechada não é alcançada pelo roteiro, porque depende da configuração de dias fechados, e fica coberta pela comparação literal do texto (AD-01). A conferência depois do merge fica registrada à parte. |
