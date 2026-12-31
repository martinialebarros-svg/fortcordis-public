# Especificação

No caso "hidrata o animal da edicao fora do lote sem apagar observacoes
alteradas", a verificação do botão do tutor ("Maria Souza") passa a ser feita
dentro de um `waitFor`. O campo Tutor também é resolvido dentro da espera,
para não depender de um elemento obtido antes da renderização que preenche o
tutor.

Nenhum arquivo de código da aplicação muda, nenhum outro caso de teste muda e
nenhum timeout é alterado.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-01 | Uma cópia temporária do teste, observando o DOM, mostra que na primeira mudança em que "Zelda" aparece o botão "Maria Souza" ainda não existe (a janela que causa a falha). |
| CA-02 | `npx vitest run app/agenda/NovoAgendamentoModal.paciente-busca-remota.test.tsx` passa em várias rodadas seguidas, também com a CPU sob carga. |
| CA-03 | `npx vitest run` em `frontend/` passa. |
| CA-04 | O diff fora de `docs/specs/` se limita à asserção do tutor nesse caso de teste. |
