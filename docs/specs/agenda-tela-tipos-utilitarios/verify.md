# Verificação

Base: `stage` em `7381f3d`. Linhas depois da mudança:

- `page.tsx`: de 3.703 para 3.445;
- `tipos.ts`: 109;
- `utilitarios.ts`: 194.

| Critério | Status | Evidência |
| --- | --- | --- |
| AT-01 | aprovado | Um script compara os dois lados: as 253 linhas não vazias movidas são as mesmas nos arquivos novos, tirando o `export`. O resto de `page.tsx`, fora o bloco de imports novo, é idêntico ao original, linha a linha. |
| AT-02 | aprovado | `npx tsc --noEmit -p .` passa. `npx eslint app/agenda/page.tsx app/agenda/tipos.ts app/agenda/utilitarios.ts --max-warnings=0` passa. |
| AT-03 | aprovado | `npx vitest run`, a suíte completa do frontend, dá o mesmo resultado nos dois lados: na `stage`, 194 arquivos e 3.331 testes aprovados; com a mudança, os mesmos 194 e 3.331. Nos testes da pasta `app/agenda`, são 9 arquivos e 46 testes aprovados. `npm run build` passa. Nenhum teste foi alterado. |
| AT-04 | aprovado | Subi localmente, com `next start`, um build da `stage` e um da mudança. Os dois usam a API do Stage por um repassador que recusa tudo que não é `GET`, e o navegador também bloqueia chamadas à API que não sejam de leitura. O relógio ficou fixo e foram percorridos 6 endereços: lista; panorâmica do dia; panorâmica da semana; lista filtrada por Confirmado; semana filtrada por domiciliar; e parâmetros inválidos. O texto das telas é idêntico nas duas versões, tirando o nome dos arquivos JS do build que aparece nas mensagens de erro do console. As imagens das 5 primeiras telas são idênticas pixel a pixel. Duas rodadas da `stage` deram o mesmo resultado. No sexto endereço, as duas versões mostram a mesma tela de erro, e a única diferença nas imagens são 3×9 pixels do ícone de lápis. O erro vem de um defeito que já existe na `stage`: `?data=2026-13-45` derruba a tela. Ele fica para uma correção separada. |
| AT-05 | pendente | Será conferido depois do merge e do deploy no Stage. |
