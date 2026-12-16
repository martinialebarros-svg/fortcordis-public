# Agendamento

A equipe marca um atendimento para um pet, numa clinica, num horario em que a agenda funciona, e consegue abrir esse agendamento de novo.

## Sub-features

- agenda-fechada-domingo: domingo nao aceita horario.
- criar-agendamento-fortaleza: segunda de manha, clinica de Fortaleza, status Agendado.
- ver-agendamento: a leitura devolve o pet Pet Verificacao e o status Agendado.
- criar-agendamento-rm: terca de manha, clinica de Maracanau.

## How to get to it (user POV)

- Menu Agenda, botao de novo agendamento, escolher pet, clinica, servico e horario.
- A tela grava com `POST /api/v1/agenda` e reabre com `GET /api/v1/agenda/<id>`.

## Driving it with fortcordis-verify

Preconditions: `launch` e `doctor` passaram. O pet, o tutor e as duas clinicas ja estao semeados, com latitude e longitude.

- Domingo: `python verification/fortcordis_verify.py drive` envia um domingo as 10:00 e espera HTTP 422 com "Agenda fechada". A prova e o passo `agenda-fechada-domingo`.
- Criar e ver: o mesmo comando marca as 09:00 de uma segunda e de uma terca que ja passaram, dentro das 08:00–14:00, e le cada um de volta. A prova sao os passos `jornada-fortaleza` e `jornada-rm`, com `agendamento_id` e o nome do pet.

## Gotchas

- O modal de novo agendamento tem milhares de linhas e nao tem um identificador estavel de teste. O drive usa o mesmo POST da tela, nao clica no modal. Nao descreva isso como clique verificado.
- O primeiro atendimento de um dia que ainda vai chegar exige rota do Google a partir da base. Esta instancia nao tem chave nem base configurada. Por isso a prova usa um dia que ja passou. Se esse POST futuro for o que mudou, rode a prova de novo e registre a falha; nao troque a data para "dar certo" sem dizer.
- Domingo fechado e o expediente 08:00–14:00 tambem estao em `python -m pytest verification/tests/test_agenda_horario.py`.
