# Verificação

Base: `stage` em `38e26ce`. `NovoAgendamentoModal.tsx` passou de 3.368 para
3.182 linhas. `useEnderecoTutor.ts` tem 126 linhas e
`useEdicaoWhatsappDestinatario.ts` tem 184.

| Critério | Status | Evidência |
| --- | --- | --- |
| AE-01 | aprovado localmente | Um script confere que os 5 blocos movidos (218 linhas: estados e funções de endereço e de WhatsApp) estão uma vez no hook novo, com o texto original, e não estão mais na janela. Comparada ao original sem esses blocos, a janela só ganhou os dois imports dos hooks e as duas chamadas. Ela perdeu duas linhas em branco entre as funções retiradas e os imports de `normalizarWhatsappsParaApi` e `prepararWhatsappsFormulario`. |
| AE-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`). Nenhum arquivo contém caminho absoluto. |
| AE-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AE-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` tem 64,3 kB antes e 64,9 kB depois. |
| AE-05 | aprovado localmente | Rodei o build de `stage` (`38e26ce`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API. **Roteiro de 18 estados:** texto idêntico; 16 capturas iguais pixel a pixel e 2 com 27 pixels de suavização num canto. **Roteiro novo de endereço e WhatsApp, com 16 capturas:** novo tutor com CEP de teste preenchendo o endereço, georreferenciar sem número (aviso), georreferenciar com número (gravação bloqueada pelo navegador do teste, com a mesma mensagem de erro), trocar o CEP e consultar de novo; reserva com destinatário tutor (editar, digitar, salvar bloqueado, cancelar) e clínica (editar, adicionar outro número, remover). O texto ficou idêntico nas duas versões, depois de desconsiderar três coisas que mudam a cada rodada: o prazo "Confirmar até", que é a hora atual mais 3 horas; a ordem de duas consultas independentes; e a conexão contínua da agenda. As diferenças de pixels são o horário desse prazo, um botão no meio da animação de foco e suavização. Nenhuma escrita chegou ao Stage. A conferência depois do merge fica registrada à parte. |
