# Especificação

## Estrutura resultante

São sete componentes novos em `frontend/app/agenda/componentes/`. Cada um tem
o texto original do bloco e recebe por props os estados e as funções que usa:

- `CabecalhoAgenda.tsx`: título e botões (4 props);
- `CardsResumoAgenda.tsx`: totais por situação (1 prop);
- `ResumoFinanceiroAdmin.tsx`: resumo financeiro do período, só para admin (8 props);
- `AvisoReservasEmAlerta.tsx`: reservas perto de vencer ou vencidas (6 props);
- `FiltrosAgenda.tsx`: visão, período, busca, status, origem, paciente, tutor, clínica e serviço (36 props);
- `ListaAgendamentos.tsx`: visão em lista, com as ações de cada agendamento (28 props);
- `PanoramicaAgenda.tsx`: grade de horários do dia ou da semana (12 props).

`frontend/app/agenda/page.tsx` troca cada bloco pelo componente correspondente,
no mesmo lugar, e deixa de importar o que só esses blocos usavam. O resto do
arquivo não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AB-01 | Nos componentes novos, o texto de cada bloco é igual ao original, fora o recuo. O resto de `page.tsx` não muda, fora os blocos trocados pelos componentes e os imports. |
| AB-02 | `tsc --noEmit`, sem o cache incremental, passa. `eslint --max-warnings=0` passa em `page.tsx` e nos componentes. |
| AB-03 | A suíte completa do `vitest` do frontend dá o mesmo resultado na `stage` e com a mudança. O `next build` de produção passa. Nenhum teste é alterado. |
| AB-04 | A comparação usa um build local da `stage` e um da mudança, os dois com os dados do Stage e só com leituras. Nas duas versões, as visões do roteiro da etapa 1 mostram o mesmo texto e as mesmas imagens. As janelas da etapa 2, abertas pelos botões da lista, também ficam iguais. |
| AB-05 | O deploy no Stage termina com sucesso e o canário é aprovado. O build da `stage` já com o merge, percorrido do mesmo jeito que em AB-04, mostra o mesmo texto que o build de antes do merge. |
