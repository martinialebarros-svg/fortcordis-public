# Intenção

Etapa 2 da divisão de `frontend/app/agenda/page.tsx`, a tela da Agenda. Depois
da etapa 1 ela ficou com 3.445 linhas. Esta etapa tira da tela cinco janelas
(modais) que não dependem umas das outras e passa cada uma para um componente
próprio em `frontend/app/agenda/componentes/`:

- a janela que confirma a exclusão de um agendamento;
- a janela que reabilita uma reserva expirada;
- a janela que pergunta se o atendimento foi em horário comercial ou plantão;
- a janela de recebimento do pagamento;
- a janela que avisa que a ordem de serviço foi gerada.

É o mesmo molde da etapa 2 das telas de Financeiro e Configurações.

## Fora do escopo

- Os estados, os efeitos e as funções da tela, que continuam em `page.tsx`.
  Cada janela recebe o que usa por props.
- Qualquer mudança de comportamento, de texto ou de chamada à API.

## Risco

Baixo. O texto de cada janela é o mesmo; só passou a ficar dentro de um
componente que recebe os mesmos nomes por props.
