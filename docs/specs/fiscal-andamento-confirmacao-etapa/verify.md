# Verificacao

| Criterio | Evidencia | Status |
|---|---|---|
| FC-001/FC-002, CA-001 | Teste "a etapa seguinte nasce sem a confirmacao da anterior, sem nenhum instante habilitada": nenhuma habilitacao do botao observada; confirmacao desmarcada; clique sem novo envio | aprovado localmente |
| CA-002 | Com o `FiscalAndamentos.tsx` anterior, o teste falha 5 de 5 vezes, registrando a habilitacao de "Registrar encaminhamento da nota" | aprovado localmente |
| CA-003 | `app/fiscal`: 21 testes aprovados; `RotinaFiscalPage.test.tsx` aprovado em 8 execucoes paralelas (15/15 cada) | aprovado localmente |
| FC-003/FC-004 | Testes existentes de falha com repeticao da mesma chave de idempotencia e de conflito aprovados | aprovado localmente |
| FC-005 | Suite completa: `vitest run` 3.253 testes em 181 arquivos; `node --test` com Node 20 (versao do CI) 23 testes; `tsc --noEmit` e ESLint dos arquivos alterados sem erros | aprovado localmente |
| Stage | Build de `stage` em `1fd7e63` (contem a correcao, commit `14799cd`) contra a API do Stage, autorizado pelo usuario para uma unica gravacao: o repassador local so deixou passar um POST em `/fiscal/os/68/andamento` e o navegador bloqueava qualquer outro envio. Pacote #6 (competencia 10/2026), OS de teste `TESTE-ROTINA-OUT26-P14`, em "Informacoes preparadas" (versao 0, sem eventos). Confirmacao marcada e "Registrar envio ao contador" clicado: resposta 200, etapa "Informacoes enviadas ao contador" (versao 1, 1 evento). Na etapa seguinte, "Registrar nota recebida" aparece desabilitado e com a confirmacao desmarcada; um `MutationObserver` no cartao, ativo do clique ate o fim, nao registrou nenhuma habilitacao de botao "Registrar"; um clique no novo botao nao enviou nada. Sem erros de JavaScript. Data: 2026-12-19 (America/Fortaleza) | aprovado |

## Comandos executados

- `npx vitest run app/fiscal/components/RotinaFiscalPage.test.tsx -t "nasce sem a confirmação"` (antes e depois da correcao)
- `npx vitest run app/fiscal` e 8 execucoes paralelas de `RotinaFiscalPage.test.tsx`
- `npx vitest run`, `npx -p node@20 node --test`
- `npx tsc --noEmit`, `npx eslint app/fiscal/components/FiscalAndamentos.tsx app/fiscal/components/RotinaFiscalPage.test.tsx --max-warnings=0`

Observacao: com Node 22, `node --test` tambem tenta carregar arquivos `.test.ts`
e falha por isso, com ou sem esta mudanca. O CI usa Node 20.

Data da verificacao local: 2026-12-16 (America/Fortaleza).
