# Intenção

Sétima etapa da divisão de `frontend/app/atendimento/page.tsx`. As etapas 2 a 6
separaram adendos, documentos clínicos, as bibliotecas de frases e de
medicamentos e a lista lateral de atendimentos em hooks. Esta etapa separa os
**presets (modelos) de prescrição**: a lista de presets, o nome do preset em
edição e as ações de salvar, aplicar, editar, cancelar a edição e remover.

## Por que os presets agora

Receitas e prescrição é a maior área que resta. Os presets são a parte mais
isolada dela: dependem só do formulário (`form` e `setField`), da lista de
medicamentos, do estado de validação da prescrição e das mensagens. Nenhuma
outra parte da página altera o estado deles.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os dois efeitos que carregam os presets do navegador e os gravam de volta.
  O de carga divide o mesmo efeito com outras cargas da tela; para manter
  exatamente a ordem em que rodam, os dois ficam na página.

## Risco

Baixo. O código é movido literalmente; a página desestrutura do hook os mesmos
nomes que usava. Os presets ficam só no navegador (`localStorage`), sem
chamada ao servidor.
