# Verificação

Base: `stage` em `77aa026`. `NovoAgendamentoModal.tsx` passou de 3.182 para
2.873 linhas. `useMensagemAgendaCriada.ts` tem 173 linhas e
`TelaMensagemAgendaCriada.tsx` tem 262.

| Critério | Status | Evidência |
| --- | --- | --- |
| AM-01 | aprovado localmente | Um script confere que os estados (6 linhas) e as funções (128 linhas) estão uma vez no hook, e o corpo da tela (205 linhas, com um nível a menos de indentação) uma vez no componente, com o texto original, e não estão mais na janela. Comparada ao original sem esses trechos, a janela só ganhou os dois imports novos, a chamada do hook e o uso do componente. Ela perdeu os imports que só a tela ou o hook usam: os ícones `Check`, `Copy`, `MessageCircle`, `Send` e `Loader2`, e as funções `montarLinkWhatsAppReserva`, `formatarWhatsAppVisual`, `AGENDA_WHATSAPP_TEMPLATES`, `isValidAgendaWhatsAppServiceName`, `renderAgendaWhatsAppTemplate` e `salvarUltimoWhatsappSelecionado`. |
| AM-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`). Nenhum arquivo contém caminho absoluto. |
| AM-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AM-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` tem 64,7 kB antes e 65,1 kB depois. |
| AM-05 | aprovado localmente | Rodei o build de `stage` (`77aa026`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API. **Roteiro de 18 estados:** texto idêntico; 15 capturas iguais pixel a pixel e 3 com 24 a 27 pixels de suavização. **Roteiro novo da tela de mensagem, com 13 capturas:** edição de um agendamento existente, salvar (resposta local), a tela de mensagem, os 4 modelos com o texto de cada um, a escolha do segundo WhatsApp, copiar (texto lido da área de transferência), abrir no WhatsApp (destino registrado, sem abrir nada), enviar pelo FortCordis (bloqueado, com o mesmo aviso de erro) e voltar ao formulário. O texto, o conteúdo copiado, os destinos abertos e as gravações tentadas ficaram idênticos nas duas versões. Duas capturas diferem em 19 e 29 pixels de suavização de borda, invisíveis a olho nu. Nenhuma escrita chegou ao Stage. A conferência depois do merge fica registrada à parte. |
