# Intenção

Quarta etapa da divisão de `frontend/app/atendimento/page.tsx`. As etapas 2 e 3
(`atendimento-hook-adendos` e `atendimento-hook-documentos`) separaram adendos e
documentos clínicos em hooks. Esta etapa separa a **biblioteca de frases
clínicas**: as frases prontas que preenchem os campos da consulta e o banco
configurável em "Bibliotecas clínicas".

## Por que frases agora

As duas áreas grandes que restam, receitas e prescrição (53 declarações, 23
dependências externas) e exames e anexos (42 declarações, 28 dependências),
estão muito ligadas ao resto da página. Medindo de novo com o compilador do
TypeScript, a biblioteca de frases é a área mais isolada que sobrou: 30
declarações e só 6 dependências externas. Dessas, só `setErro` e `setSucesso`
pertencem às frases; as outras são de medicamentos e do painel de bibliotecas,
que ficam na página.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- A biblioteca de medicamentos e a abertura e o fechamento do painel
  "Bibliotecas clínicas", que ficam para a etapa de receitas.

## Risco

Baixo. O código é movido literalmente; a página desestrutura do hook os mesmos
nomes que usava.
