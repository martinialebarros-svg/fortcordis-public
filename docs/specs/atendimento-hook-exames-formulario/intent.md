# Intenção

Décima etapa da divisão de `frontend/app/atendimento/page.tsx`. As etapas 2 a 9
separaram adendos, documentos clínicos, as bibliotecas de frases e de
medicamentos, a lista lateral, os presets de prescrição, as receitas e os
itens da receita em hooks. Esta etapa começa pelos **exames**, separando as
ações que só mexem nos exames do formulário: atualizar um exame, adicionar do
catálogo, aplicar um painel, remover um exame (novo ou já salvo), remover os
vazios, expandir e recolher todos.

## Por que só uma parte dos exames

Exames e anexos juntos somam cerca de 970 linhas e mais de 30 dependências da
página, e boa parte grava no servidor: envio de arquivos, painéis e exames
personalizados do catálogo, liberação no portal. As ações desta etapa só mudam
o formulário. A gravação acontece depois, no salvamento normal do atendimento,
que não muda. Assim dá para conferir com os dados do Stage sem gravar nada.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os estados dos exames (expandidos, busca, filtro, painel selecionado) e as
  listas derivadas continuam na página.
- Envio e abertura de anexos, rascunhos de envio, painéis e exames
  personalizados do catálogo, liberação no portal, impressão da solicitação.
- Rascunho e autosave.

## Risco

Baixo. O código é movido literalmente. O hook recebe 17 parâmetros e é chamado
logo depois de `clearExamDropState`, a última dependência declarada; as
funções declaradas antes que usam essas ações só as chamam quando executadas.
