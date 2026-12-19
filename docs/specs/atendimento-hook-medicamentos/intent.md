# Intenção

Quinta etapa da divisão de `frontend/app/atendimento/page.tsx`. As etapas 2 a 4
separaram adendos, documentos clínicos e a biblioteca de frases em hooks. Esta
etapa separa a **biblioteca de medicamentos**: a lista de medicamentos
carregada do servidor, a busca e o cadastro (editar, duplicar manipulado,
desativar e salvar).

## Por que medicamentos agora

Receitas e prescrição é a maior área que resta e está muito ligada ao resto da
página. A biblioteca de medicamentos é a parte mais isolada dela: depende só da
biblioteca de busca aproximada (`FuseLib`), de `setErro`, `setSucesso` e
`setWorkspacePainel`. Separá-la antes deixa a prescrição menor e mais fácil de
dividir depois.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os itens da receita: aplicar um medicamento na prescrição, a busca por item,
  a busca rápida da receita e os cálculos da prescrição. Eles usam a lista de
  medicamentos, mas pertencem à prescrição e continuam na página.

## Risco

Baixo. O código é movido literalmente; a página desestrutura do hook os mesmos
nomes que usava.
