# Especificação

## Estrutura resultante

Componentes novos em `frontend/app/agenda/novo-agendamento/`. Cada um tem
exportação padrão e um tipo de propriedades:

| Arquivo | Bloco | Propriedades |
| --- | --- | --- |
| `CamposDataHora.tsx` | Campos de data e hora | 5 |
| `BarraAssistente.tsx` | Título do assistente e botão de sugerir horários | 8 |
| `AvisoBloqueioManual.tsx` | Aviso de bloqueio do horário manual | 5 |
| `PainelAssistente.tsx` | Painel do assistente: etapas, ofertas, crédito do cliente | 28 |
| `SecaoReserva.tsx` | Reserva provisória e destinatário no WhatsApp | 18 |
| `CampoObservacoes.tsx` | Campo de observações | 2 |

Em `NovoAgendamentoModal.tsx`, cada bloco dá lugar ao componente
correspondente. Os comentários que separam as seções e as condições em volta
dos blocos continuam na janela.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AD-01 | O corpo de cada componente é o texto do bloco original, linha a linha, só com a indentação ajustada. Com os blocos repostos no lugar dos componentes, o corpo da janela fica idêntico ao original. Dos imports da janela, só saem os nomes que ficaram sem uso. |
| AD-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AD-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AD-04 | `next build` conclui e gera `/agenda`. |
| AD-05 | Com a API do Stage, só leitura, a janela de novo agendamento aparece igual na versão anterior e nesta, inclusive o assistente, a oferta, o horário manual e o atendimento domiciliar. |
