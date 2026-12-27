# Especificação

## Estrutura resultante

- **`useMensagemAgendaCriada()`** contém:
  - os 6 estados e a referência da chave de envio;
  - `mensagemAgendaServicoInvalido`;
  - `obterMensagemAgendaAtual`, `abrirWhatsAppMensagemAgenda`,
    `copiarMensagemAgenda` e `enviarModeloAgendaPeloFortCordis`.

  A janela chama o hook no lugar dos antigos estados e usa os 16 nomes que
  ele devolve.
- **`TelaMensagemAgendaCriada`** recebe por props tudo o que o bloco usava:
  - os estados e setters da mensagem;
  - as ações;
  - `isEditando` e `onClose`.

  Na janela, `if (mensagemAgendaCriada) { return <TelaMensagemAgendaCriada ... />; }`.
- **Imports da janela:** ela deixa de importar os ícones e funções que só a
  tela ou o hook usam.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AM-01 | Os estados e as funções aparecem uma vez no hook, e o corpo da tela uma vez no componente, com o texto original (a tela com um nível a menos de indentação). Nada disso continua na janela, que só muda nos imports, na chamada do hook e no uso do componente. |
| AM-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AM-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AM-04 | `next build` conclui e gera `/agenda`. |
| AM-05 | Com a API do Stage, só leitura, a janela de novo agendamento aparece igual na versão anterior e nesta. A tela de mensagem depois de salvar (os modelos, a escolha do WhatsApp, copiar, abrir no WhatsApp, enviar pelo FortCordis e voltar ao formulário) se comporta igual nas duas versões. |
