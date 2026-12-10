# Verificação

Base: `stage` em `fd3873a`.

| Critério | Evidência | Status |
| --- | --- | --- |
| LM-01 | Build local com API falsa, Playwright. Antes, a 1440 px, a janela vai de x=144 a 1296 e `elementFromPoint(164, título)` devolve `nav.fc-sidebar-nav`. Depois, devolve o `h3` do título em 1024, 1280, 1440 e 1920 px. Nenhum erro de JavaScript. | aprovado localmente |
| LM-02 | iPhone 13 emulado: com o menu fechado, o `aside` fica fora da tela (`right=0`). Aberto, fica `fixed` com `z-index 60`, de 0 a 256 px, e o ponto no meio do menu pertence ao `aside`. | aprovado localmente |
| LM-03 | `tsc --noEmit` e `eslint app/layout-dashboard.tsx --max-warnings=0` sem erros. `vitest run`: 178 arquivos e 3.235 testes aprovados. | aprovado localmente |
| LM-04 | Merge em `stage` (PR #110, `4ecd05d5`). `Deploy to Stage (VPS)` run `47815327282` aprovado: backend saudável e canário autenticado com `release=4ecd05d5`. Build de `4ecd05d5` com os dados reais do Stage, por repassador somente leitura: o título da prévia do recibo fica visível no canto esquerdo da janela em 1024, 1280, 1440 e 1920 px, com o menu escurecido atrás. O roteiro completo do Financeiro (abas e janelas Ajustar valor, Receber OS, Prévia e Editar OS) passou sem erro de JavaScript, com 197 leituras e nenhuma escrita. | aprovado com dados de Stage |

LM-01 a LM-03 usaram API falsa porque as credenciais deste ambiente estavam
expiradas ("Credenciais invalidas"). O problema é só de empilhamento visual e não
depende dos dados. LM-04 foi conferido depois da renovação do token do Stage.
