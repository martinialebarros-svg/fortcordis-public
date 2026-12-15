# Especificação

## Estrutura resultante

Novos componentes em `frontend/app/financeiro/componentes/`:

| Arquivo | Conteúdo |
| --- | --- |
| `CabecalhoFinanceiro.tsx` | Título "Central financeira" e o botão "Nova Transacao". |
| `AvisosFinanceiro.tsx` | Mensagens de ajuste de OS, de recebimento desfeito e o alerta de seções que não carregaram, com "Tentar novamente". |
| `SeletorPeriodoFinanceiro.tsx` | Botões dia, semana, mês e ano do resumo. |
| `CardsResumoFinanceiro.tsx` | Cards de entradas, saídas, saldo, OS pendentes, taxas de pagamento e créditos gerados. |
| `PainelMeiosPagamento.tsx` | Tabela de formas de pagamento, com cadastro de bandeira e forma, edição de taxas e desativação. |
| `BarraAbasFinanceiro.tsx` | Abas Transações, Cobranças e Ordens de Serviço, com seus contadores. |
| `FiltrosFinanceiro.tsx` | Busca, status, período, filtros de transação e de OS, "Atualizar" e "Limpar filtros". |
| `LinksRelatoriosFinanceiro.tsx` | Atalhos para Relatórios, Dashboard e Contas. |

A página mantém o estado, o carregamento de dados, os handlers e a ordem dos
blocos. Os imports sem uso em `page.tsx` são removidos.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| FM2-01 | O JSX de cada componente novo é idêntico ao bloco original de `stage`, diferindo apenas em indentação. |
| FM2-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. Cada prop tem o tipo declarado na página, sem `any` novo. |
| FM2-03 | A suíte Vitest do frontend passa inteira, sem alteração em nenhum teste, incluindo os 52 de `app/financeiro/page.test.tsx`. |
| FM2-04 | `next build` conclui e gera `/financeiro`. |
| FM2-05 | Com os dados do Stage, o roteiro da etapa 1 (três abas, um grupo de cobrança, janelas Ajustar valor, Receber OS, Prévia do recibo e Editar OS) passa sem erro e gera capturas iguais às da versão anterior. |
| FM2-06 | Em Stage, depois do merge, a tela do Financeiro abre com cabeçalho, cards, meios de pagamento, abas e filtros como antes. |
