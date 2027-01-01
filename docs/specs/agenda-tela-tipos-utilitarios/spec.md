# Especificação

## Estrutura resultante

- **`frontend/app/agenda/tipos.ts`** (novo) contém, com o texto original e
  `export`:
  - `Agendamento`, `LaudoVinculado`, `LaudosVinculadosPorAgendamento` e
    `OrdemServicoResumo`;
  - `ClinicaEndereco`, `TutorEndereco` e `FiltroOption`;
  - `PagamentoRecebimentoItem`, `ResumoFinanceiroAgenda`,
    `ToastRealtimeData` e `CarregarAgendamentosOptions`;
  - `AgendaListaStatusDia`, `StatusType`, `ModoVisualizacao` e
    `ReservaPrazoEstado`.
- **`frontend/app/agenda/utilitarios.ts`** (novo) contém, com o texto
  original e `export`:
  - datas: `toDateInput`, `parseDateInput`, `toTimeInput`,
    `parseApiDateTime`, `parseAgendamentoInicioLocal`,
    `parseAgendamentoFimLocal`, `inicioDaSemana`, `gerarSlots`,
    `gerarDatasNoPeriodo` e `hojeLocal`;
  - validação da URL: `isDateInputValida` e `isModoVisualizacaoValido`;
  - reserva e pagamento: `obterEstadoPrazoReserva`, `gerarPagamentoId`,
    `toMoneyInput`, `parseMoneyValue` e `criarIdempotencyKeyWhatsApp`;
  - grade: `SLOT_INTERVALO_PADRAO_MIN`.
- **`frontend/app/agenda/page.tsx`** deixa de definir esses nomes e passa a
  importá-los dos dois arquivos. O resto não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AT-01 | As linhas movidas aparecem nos dois arquivos novos iguais às originais, fora o `export`, e o resto de `page.tsx` fica idêntico, fora o bloco de imports novo. |
| AT-02 | `tsc --noEmit` passa, e `eslint --max-warnings=0` passa nos três arquivos. |
| AT-03 | A suíte completa do `vitest` do frontend dá o mesmo resultado na `stage` e com a mudança. O `next build` de produção passa. Nenhum teste é alterado. |
| AT-04 | Comparação das duas versões: um build local da `stage` e um da mudança, com os dados do Stage e só com leituras. Nas duas, a tela da Agenda mostra o mesmo texto nas visões lista, panorâmica do dia e panorâmica da semana, com e sem filtros de status e de origem. |
| AT-05 | O deploy no Stage termina com sucesso, com canário aprovado. O build da `stage` já com o merge, percorrido do mesmo jeito que em AT-04, mostra o mesmo texto que o build de antes do merge. |
