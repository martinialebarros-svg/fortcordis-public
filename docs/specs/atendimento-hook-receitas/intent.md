# Intenção

Oitava etapa da divisão de `frontend/app/atendimento/page.tsx`. As etapas 2 a 7
separaram adendos, documentos clínicos, as bibliotecas de frases e de
medicamentos, a lista lateral de atendimentos e os presets de prescrição em
hooks. Esta etapa separa as **receitas do atendimento** (receita principal e
complementares): a lista de receitas, os indicadores de criação e de troca em
andamento e as ações de selecionar, criar e trocar de receita.

## Por que receitas agora

Depois dos presets, é a parte mais coesa que resta da prescrição. As ações já
ficavam juntas na página e usam os mesmos refs e o mesmo `saveAtendimento`.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- `receitaAtiva` (derivada de `receitas` e do formulário durante a
  renderização) continua na página.
- Os itens da receita, a busca de medicamentos por item e o autosave.

## Risco

Médio-baixo. O código é movido literalmente, mas o hook recebe 20 parâmetros
(refs, setters e ações da página) e a chamada fica mais abaixo no componente,
logo depois de `saveAtendimento`. O TypeScript recusaria qualquer uso durante
a renderização antes da declaração (TS2448).
