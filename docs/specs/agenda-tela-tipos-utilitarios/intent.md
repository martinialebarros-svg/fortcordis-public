# Intenção

Etapa 1 da divisão de `frontend/app/agenda/page.tsx`, a tela da Agenda, que
tem 3.703 linhas. É o primeiro passo, no mesmo molde da etapa 1 das telas de
Financeiro e Configurações: tirar da tela o que não depende de estado nem do
React.

- **Tipos** da tela vão para `frontend/app/agenda/tipos.ts`. São 15 nomes:
  agendamento, laudo vinculado, resumo da OS, endereços, opções de filtro,
  itens de pagamento, resumo financeiro, aviso em tempo real, estado da
  agenda no dia, modo de visualização e prazo da reserva.
- **Funções auxiliares sem estado** vão para
  `frontend/app/agenda/utilitarios.ts`. São 18 nomes:
  - datas e horários: conversão, início da semana, grade de horários, dias
    do período, hoje e validação dos parâmetros da URL;
  - prazo da reserva;
  - valores em dinheiro;
  - chaves de envio pelo WhatsApp;
  - o intervalo padrão da grade.

## Fora do escopo

- O componente `AgendaPage`, seus estados, efeitos e a interface.
- Qualquer mudança de comportamento, de texto ou de chamada à API.

## Risco

Baixo. O texto de cada tipo e de cada função é o mesmo; só ganhou `export`.
