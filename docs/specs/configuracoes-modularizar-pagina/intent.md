# Intenção

`frontend/app/configuracoes/page.tsx` é hoje um dos maiores arquivos do
frontend (4.413 linhas). No topo do arquivo, antes do componente, há tipos,
listas de opções das notificações e funções auxiliares, misturados ao resto da
página.

Esta é a etapa 1 da divisão, no mesmo modelo usado no Financeiro, no
Atendimento e na Agenda: tirar do arquivo tudo o que fica antes do componente
(tipos, constantes e funções auxiliares sem estado) e deixar no arquivo só a
página.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O corpo do componente `ConfiguracoesPage` e as abas da página, que ficam para
  as próximas etapas.

## Risco

Baixo. O código é movido literalmente, e o corpo do componente fica idêntico.
