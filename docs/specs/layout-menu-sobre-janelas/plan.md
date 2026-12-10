# Plano

1. Acrescentar `lg:z-auto` ao `aside` e um comentário com o motivo.
2. Reproduzir com o build local e uma API falsa (OS de exemplo e PDF mínimo).
   Antes da correção, `elementFromPoint` no canto esquerdo da janela devolve
   `nav.fc-sidebar-nav`. Depois, devolve o título da janela.
3. Conferir a gaveta no celular (iPhone 13 emulado).
4. Rodar `tsc`, `eslint` e Vitest.

## Rollback

Reverter o merge. Só uma classe CSS muda.
