# Verificacao

| Criterio | Evidencia | Status |
|---|---|---|
| FC-001/FC-002, CA-001 | Teste "a etapa seguinte nasce sem a confirmacao da anterior, sem nenhum instante habilitada": nenhuma habilitacao do botao observada; confirmacao desmarcada; clique sem novo envio | aprovado localmente |
| CA-002 | Com o `FiscalAndamentos.tsx` anterior, o teste falha 5 de 5 vezes, registrando a habilitacao de "Registrar encaminhamento da nota" | aprovado localmente |
| CA-003 | `app/fiscal`: 21 testes aprovados; `RotinaFiscalPage.test.tsx` aprovado em 8 execucoes paralelas (15/15 cada) | aprovado localmente |
| FC-003/FC-004 | Testes existentes de falha com repeticao da mesma chave de idempotencia e de conflito aprovados | aprovado localmente |
| FC-005 | Suite completa: `vitest run` 3.253 testes em 181 arquivos; `node --test` com Node 20 (versao do CI) 23 testes; `tsc --noEmit` e ESLint dos arquivos alterados sem erros | aprovado localmente |
| Stage | Abrir o andamento de um pacote fiscal em Stage e conferir que, apos registrar uma etapa, a seguinte aparece sem confirmacao e com o botao desabilitado | pendente |

## Comandos executados

- `npx vitest run app/fiscal/components/RotinaFiscalPage.test.tsx -t "nasce sem a confirmação"` (antes e depois da correcao)
- `npx vitest run app/fiscal` e 8 execucoes paralelas de `RotinaFiscalPage.test.tsx`
- `npx vitest run`, `npx -p node@20 node --test`
- `npx tsc --noEmit`, `npx eslint app/fiscal/components/FiscalAndamentos.tsx app/fiscal/components/RotinaFiscalPage.test.tsx --max-warnings=0`

Observacao: com Node 22, `node --test` tambem tenta carregar arquivos `.test.ts`
e falha por isso, com ou sem esta mudanca. O CI usa Node 20.

Data da verificacao local: 2026-12-16 (America/Fortaleza).
