# Intenção

Esta é a etapa 3 da divisão de `frontend/app/agenda/page.tsx`, a tela da
Agenda. Depois da etapa 2, a tela ficou com 2.957 linhas. Agora saem dela os
sete blocos visuais grandes que ainda estavam no corpo da tela. Cada um vira
um componente em `frontend/app/agenda/componentes/`:

- o cabeçalho;
- os cartões com os totais;
- o resumo financeiro do admin;
- o aviso de reservas em alerta;
- os filtros;
- a visão em lista;
- a visão panorâmica do dia ou da semana.

É o mesmo molde da etapa 2.

## Fora do escopo

- Os estados, os efeitos e as funções da tela continuam em `page.tsx`. Cada
  bloco recebe por props o que usa.
- A barra de aviso do tempo real, o aviso de erro e o componente do novo
  agendamento ficam como estão.
- Nenhum comportamento, texto ou chamada à API muda.

## Risco

Baixo. O texto de cada bloco continua o mesmo. Só passou para dentro de um
componente, que recebe os mesmos nomes por props.
