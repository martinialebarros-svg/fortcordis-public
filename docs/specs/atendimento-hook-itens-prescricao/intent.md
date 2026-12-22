# Intenção

Nona etapa da divisão de `frontend/app/atendimento/page.tsx`. As etapas 2 a 8
separaram adendos, documentos clínicos, as bibliotecas de frases e de
medicamentos, a lista lateral de atendimentos, os presets de prescrição e as
receitas em hooks. Esta etapa separa as **ações dos itens da receita**:
atualizar um item, aplicar o cálculo de dose, aplicar a apresentação sugerida,
adicionar um medicamento ou um item em branco, selecionar um resultado da busca
rápida, alternar fórmula manipulada, trocar o medicamento de um item e remover,
mover ou duplicar itens.

## Por que os itens agora

Depois das receitas, são o bloco mais coeso que resta da prescrição. As ações
mexem só em `form.prescricao_itens` e nos mapas de busca e foco por item, e não
chamam a API.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os estados da prescrição (busca rápida, mapas por item, editor manual e
  prévia em PDF) continuam na página, porque são lidos em muitos lugares.
- Protocolos de prescrição, prévia em PDF, impressão e o card de cada item
  (`renderPrescricaoItemCard`).
- Exames e anexos, rascunho e autosave.

## Risco

Baixo. O código é movido literalmente, o hook recebe 10 parâmetros (o
formulário, `setField`, `formRef`, a lista de medicamentos e setters da
página) e é chamado no mesmo ponto em que as ações eram declaradas.
