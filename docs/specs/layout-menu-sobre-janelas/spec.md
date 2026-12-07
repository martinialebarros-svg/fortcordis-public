# Especificação

No desktop (`lg`), o `aside` do menu recebe `z-index: auto` (`lg:z-auto`). No
celular, mantém `z-[60]`.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| LM-01 | Com a prévia do recibo aberta em 1024, 1280, 1440 e 1920 px, o ponto no canto esquerdo da janela pertence à própria janela, e não ao menu. |
| LM-02 | No celular, com o menu aberto, a gaveta continua `fixed` com `z-index: 60` e fica acima do conteúdo. |
| LM-03 | `tsc`, `eslint` e a suíte Vitest completa passam sem alteração de testes. |
| LM-04 | Em Stage, a prévia do recibo aparece inteira e o menu fica escurecido atrás da janela. |
