# Intenção — botões +/− das medidas do eco visíveis

## Problema

Nos editores de ecocardiograma (novo e edição), a aba **Medidas** usa três
colunas a partir de 1024 px. O campo de cada medida (`MedidaInput`) é um
`input` com `flex-1`, mas sem `min-w-0`: o navegador mantém a largura mínima
padrão do campo (~20 caracteres, cerca de 236 px). Em colunas mais estreitas
que isso, os botões **−** e **+** são empurrados para fora da coluna e ficam
por baixo da coluna vizinha, sem poder ser clicados.

Medido no Stage em 12/12/2026 (laudo fictício, cliques de teste do Playwright):
58 de 78 botões inacessíveis em 1024 e 1280 px, 36 de 78 em 1440 px e nenhum em
1920 px. Encontrado durante a verificação de `eco-medidas-decimais`.

## Objetivo

Todos os botões +/− das medidas ficam visíveis e clicáveis em qualquer largura.

## Não objetivos

- Não altera o cálculo dos botões, a digitação, o salvamento nem o PDF.
- Não redesenha a aba de medidas nem a acessibilidade dos botões (achados
  U09/I02 do relatório de melhorias seguem separados).

## Risco

Muito baixo: uma classe CSS em dois campos. Rollback: reverter o PR.
