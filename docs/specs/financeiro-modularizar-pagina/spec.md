# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/financeiro/tipos.ts` | Interfaces da tela (`Transacao`, `OrdemServico`, `Resumo` etc.). |
| `frontend/app/financeiro/constantes.ts` | Categorias e modelos/placeholders de mensagens de cobrança e recibo. |
| `frontend/app/financeiro/utilitarios.tsx` | Funções que não dependem do estado da página: formatação de valores e datas, ícone e cor de status, montagem de query string, links de WhatsApp/e-mail, download e compartilhamento de arquivo. |
| `frontend/app/financeiro/componentes/ReciboPdfPreview.tsx` | Renderização do PDF do recibo (já era um componente separado no mesmo arquivo). |
| `frontend/app/financeiro/componentes/Aba*.tsx` | Conteúdo das abas Transações, Cobranças e Ordens de Serviço. |
| `frontend/app/financeiro/componentes/Modal*.tsx` | Janelas de editar OS, ajustar valor, compartilhar recibo, prévia do recibo, receber OS e receber OS em lote. |
| `frontend/app/financeiro/page.tsx` | Estado, carregamento de dados, handlers e a montagem da tela. |

A condição que decide se uma aba ou janela aparece continua na página. O
componente recebe apenas o conteúdo.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| FM-01 | O JSX de cada componente extraído é idêntico ao bloco original de `stage`, diferindo apenas em indentação. |
| FM-02 | As funções movidas para `utilitarios.tsx`, `constantes.ts` e `tipos.ts` são cópias literais das originais, com `export` acrescentado e a indentação ajustada. |
| FM-03 | `tsc --noEmit` e `eslint --max-warnings=0` passam sem erros. Cada prop dos componentes tem tipo explícito, sem `any` novo. |
| FM-04 | A suíte Vitest do frontend passa inteira, sem alteração em nenhum teste, incluindo os 52 testes de `app/financeiro/page.test.tsx`. |
| FM-05 | `next build` conclui e gera as rotas `/financeiro`, `/financeiro/frota` e `/financeiro/relatorios`. |
| FM-06 | Em Stage, as abas Transações, Cobranças e Ordens abrem, e as janelas de receber OS, ajustar valor e prévia de recibo abrem e fecham como antes. |
