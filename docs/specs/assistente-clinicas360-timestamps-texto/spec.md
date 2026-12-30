# Especificação

## Causa

No Postgres de Stage, colunas legadas que os models declaram como `DateTime` são `TEXT`: `clinicas.created_at`, `clinicas.updated_at`, `agendamentos.created_at` e `agendamentos.updated_at`. O SQLAlchemy não converte o resultado de `DateTime` no dialeto Postgres (delega ao psycopg2), então esses atributos chegam como `str`. `_local()` acessava `value.tzinfo` e levantava `AttributeError`.

Toda clínica passa por `_source("clinics", ..., last_updated_at=clinic.updated_at or clinic.created_at)`, por isso a falha atingia a lista inteira (`/clinicas-360`), o perfil individual (`/clinicas-360/{id}`) e a comparação. A suíte usa SQLite com tabelas criadas a partir dos models, onde essas colunas são `DATETIME` de fato, e não cobria o caso.

## Requisitos

- RF-001: a normalização de instantes do serviço aceita `datetime`, `date` e texto ISO 8601 (com espaço ou `T`, com ou sem fuso, com sufixo `Z`).
- RF-002: texto vazio ou ilegível vira `None` (ausência de dado) e não interrompe a leitura.
- RF-003: filtros por período em memória (agenda, transações, ordens de serviço, vencimentos) ignoram registros cujo instante não puder ser interpretado, em vez de falhar.
- RF-004: o formato da resposta não muda.

## Critérios de aceitação

- CA-001: um perfil de clínica com `created_at`/`updated_at` em texto (inclusive vazio) e agendamento com `updated_at` ilegível é calculado sem erro; a proveniência da clínica traz a data interpretada e a da agenda vem nula.
- CA-002: `_local` interpreta texto ISO com e sem fuso e `date`, e devolve `None` para texto vazio ou ilegível.
- CA-003: no Stage, `GET /api/v1/assistente-ia/clinicas-360` com os parâmetros padrão responde 200 depois do deploy.

## Limites

Não corrige o tipo das colunas no banco; isso seria uma migração separada, com impacto em outros módulos que leem essas colunas.
