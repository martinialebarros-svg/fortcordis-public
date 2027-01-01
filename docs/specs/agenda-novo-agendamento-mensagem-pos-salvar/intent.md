# Intenção

Esta é a etapa 6 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 3.182 linhas depois da etapa 5. Ela tira da janela tudo o que
pertence à tela de mensagem, aquela que aparece depois de salvar um
agendamento ou uma reserva:

- `novo-agendamento/useMensagemAgendaCriada.ts`: os estados da mensagem
  (agendamento criado, modelo, WhatsApp escolhido, situação do envio, aviso) e
  as ações de montar o texto, copiar, abrir no WhatsApp e enviar pelo FortCordis;
- `novo-agendamento/TelaMensagemAgendaCriada.tsx`: a própria tela, que antes
  era o bloco `if (mensagemAgendaCriada) { ... return (...) }` da janela.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- `construirMensagemAgendaPosCriacao` e o trecho de `handleSubmit` que abre a
  tela de mensagem. Os dois dependem de muitos dados do formulário e
  continuam na janela.

## Risco

Baixo:
- O texto dos estados, das funções e do corpo da tela é movido literalmente
  (a tela com um nível a menos de indentação).
- O hook não recebe parâmetros e não tem efeito, então a ordem dos efeitos da
  janela não muda.
- O bloco da tela não tinha hooks, então pode virar componente sem mudar a
  ordem dos hooks.
- A única diferença estrutural: a raiz da tela de mensagem passa a ficar dentro
  de um componente. Ao trocar do formulário para a mensagem, o React remonta
  essa raiz em vez de reaproveitar a `div` do fundo escuro. O fundo não tem
  animação nem estado, então nada muda na tela.
