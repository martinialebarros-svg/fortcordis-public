# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/agenda/novo-agendamento/tipos.ts` | As 23 interfaces e tipos que ficavam no topo do arquivo, exportados. |
| `frontend/app/agenda/novo-agendamento/utilitarios.ts` | As 26 constantes e funções auxiliares sem estado (limites de proximidade, etapas do assistente, memória do último WhatsApp, montagem dos formulários iniciais, busca, formatação de endereço, resumo de deslocamento), exportadas. |
| `frontend/app/agenda/novo-agendamento/SearchableSelect.tsx` | A caixa de seleção com busca, como exportação padrão. |
| `frontend/app/agenda/NovoAgendamentoModal.tsx` | Importa dos três arquivos o que usa; o corpo do componente fica igual. Deixa de importar o que só o código movido usava. |

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| NA-01 | As linhas movidas são cópias literais das originais, na mesma ordem; a única diferença é a palavra `export` na declaração. O corpo do componente é idêntico. |
| NA-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| NA-03 | A suíte Vitest passa inteira, sem teste alterado. |
| NA-04 | `next build` conclui e gera `/agenda`. |
| NA-05 | Em Stage, depois do merge, abrir a agenda e a janela de novo agendamento (só leitura): busca de tutor e paciente, seleção de clínica e serviço, etapas do assistente e sugestões de horário funcionam como antes. |
