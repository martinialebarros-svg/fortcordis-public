# Intenção

No desktop, o menu lateral fica por cima das janelas (modais) de todas as telas.
A prévia do recibo no Financeiro aparece cortada na borda esquerda, porque é a
única janela larga o bastante para alcançar o menu. Nas demais, o menu continua
claro e clicável enquanto a janela está aberta, em vez de ficar escurecido pelo
fundo da janela.

## Causa

O `aside` do menu em `frontend/app/layout-dashboard.tsx` tem `z-[60]` para
funcionar como gaveta no celular. No desktop ele vira `lg:static`, mas continua
sendo item de um contêiner `flex`. Item de flex respeita `z-index` mesmo com
`position: static`. Assim o menu fica na camada 60, acima do fundo das janelas,
que usa `z-40`.

## Fora do escopo

- O sino de alertas (`z-[70]`) continua acima das janelas, como antes.
- A camada da gaveta no celular não muda.
