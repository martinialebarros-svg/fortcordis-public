# Especificação

## Estrutura resultante

- `novo-agendamento/utilitarios.ts` ganha, ao final, 14 funções exportadas:
  `parseApiDateTime`, `toInputDate`, `agoraFortalezaIso`, `toBrDate`,
  `isDataPassada`, `getDiaRelativo`, `toInputTime`, `toApiDateTime`,
  `extrairHoraDataHora`, `extrairMensagemErro`, `extrairConflitoDeslocamento`,
  `extrairReservaExpirada`, `motivoAgendaFechadaConfirmavel` e
  `nomesDeRacaIguais`. O corpo de cada uma é o que estava na janela, com um
  nível a menos de indentação.
- `novo-agendamento/useRacasAnimal.ts` exporta
  `useRacasAnimal(novoAnimal, setNovoAnimal, fortinho)`. Ele contém:
  - os 7 estados de raça;
  - o catálogo e as opções calculados a cada render;
  - os 3 efeitos que carregam e salvam as raças no navegador;
  - as 4 ações de cadastrar, iniciar edição, salvar edição e excluir.

  Ele devolve só os 14 nomes que a janela usa.
- Em `NovoAgendamentoModal.tsx`, a chamada do hook fica no lugar do primeiro
  estado de raça. As funções movidas passam a vir do import de `utilitarios`.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AR-01 | Cada função e cada parte do hook aparece uma vez no arquivo novo, com o texto original (as funções com um nível a menos de indentação), e não aparece mais na janela. Fora isso, a janela só muda nos imports e na chamada do hook. |
| AR-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AR-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AR-04 | `next build` conclui e gera `/agenda`. |
| AR-05 | Com a API do Stage, só leitura, a janela de novo agendamento aparece igual na versão anterior e nesta. A gestão de raças se comporta igual nas duas versões: cadastrar, recusar repetida, editar, manter depois de recarregar e excluir. |
