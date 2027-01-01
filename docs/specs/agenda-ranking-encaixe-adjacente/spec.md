# Especificação

## Contexto atual

O frontend pede ofertas em `POST /agenda/assistente/ofertas` com `limite: 8`. O orquestrador consulta `sugerir_horarios_agenda`, classifica cada data e mostra no máximo 2 horários por data. A janela **Novo agendamento** só exibe a lista na ordem da API.

A geração de candidatos e os filtros de conflito, bloqueio, deslocamento e primeira saída continuam iguais. A mudança é só de ordenação e de quais itens entram no teto de exibição.

## Dados de região e rota já existentes

- Clínica: `regiao_operacional`, `cidade`, `estado`, `bairro`, `latitude`, `longitude`.
- Destino operacional passa a carregar `regiao_operacional`.
- Mesma região: mesma `regiao_operacional` quando as duas estão preenchidas; senão bairro/cidade/UF ou o agrupamento já usado em `_destinos_operacionais_mesma_regiao`.
- Mesma rota: deslocamento até o vizinho dentro de `max_neighbor_travel_min`.

## Requisitos

| ID | Contrato |
| --- | --- |
| RF-001 | Em dia com atendimento, a lista ordena primeiro encaixes da mesma clínica, depois da mesma região/rota, depois o restante por data e hora. |
| RF-002 | Dentro de cada faixa de encaixe, a menor folga até o vizinho vem primeiro. |
| RF-003 | Nenhum horário novo entra na lista: conflito, duração, janela e agenda fechada permanecem. |
| RF-004 | Com teto de exibição (`limite` e 2 itens por data no assistente), os encaixes priorizados aparecem entre os itens mostrados. |
| RF-005 | Dia sem atendimento conserva a ordenação anterior por score, risco e início. |
| RF-006 | Data com encaixe de mesma região/rota conta como âncora no panorama, para o vão do dia não ficar atrás de horários distantes. |

## Critérios de aceitação

| ID | Critério |
| --- | --- |
| CA-001 | No cenário Vet World 12:00–12:45 e pedido para Casa Pet em 29/12/2026, os primeiros horários encostam nesse atendimento, inclusive o vão até 14:15, e 14:15 não é a primeira oferta. |
| CA-002 | Com `limite=2`, os dois itens mostrados são encaixes priorizados. |
| CA-003 | Havendo âncora na mesma clínica, ela continua à frente do encaixe só de região. |
| CA-004 | Dia vazio segue a ordem por score já usada hoje, inclusive a preferência de fim de rota perto da base. |
| CA-005 | O panorama do assistente para a data pedida começa pelo vão adjacente, não por 14:15. |
