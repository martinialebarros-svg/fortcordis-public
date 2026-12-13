# Intenção — laudo novo já usa o estruturado

## Problema

No editor de laudo novo de ecocardiograma, a caixa "Usar o estruturado para
preencher o laudo oficial" começa desmarcada. Na prática o usuário sempre
monta o texto pelos presets e frases do bloco estruturado e marca a caixa em
todo laudo. Se esquecer, o texto do preset não vai para o PDF.

## Objetivo

Todo laudo novo começa com a caixa marcada. O usuário ainda pode desmarcar.

## Não objetivos

- Não muda laudos existentes nem o editor de edição (`/laudos/[id]/editar`):
  laudo antigo sem estruturado continua com o texto legado.
- Não muda backend, PDF nem o significado de `usar_no_laudo`.
- Não muda o default de `criarEcocardiogramaEstruturadoInicial`, que também
  serve de base para normalizar laudos antigos sem estruturado.

## Risco

Baixo, só no frontend do laudo novo. Rollback: reverter o PR.
