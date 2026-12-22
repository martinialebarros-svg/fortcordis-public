# Intenção

O merge do PR #159 em `stage` passou a expor `agendamento_id`, `origem_atendimento` e `atendimento_domiciliar` em `GET /laudos/{id}`. O quality-gate do deploy de stage falhou em `test_historical_age_matches_exam_for_all_report_types_and_pdf_paths`: o fake `SimpleNamespace` do laudo não define `agendamento_id`, e `obter_laudo` acessa o atributo diretamente.

Objetivo: `obter_laudo` serializa `agendamento_id` mesmo quando o objeto não traz o atributo, o teste de idade histórica volta a passar, e o comportamento de laudo domiciliar sem parceiro e envio do PDF ao tutor permanece.

Não objetivos: alterar regras de upload, WhatsApp ao tutor, portal ou listagem de laudos; mudar o cálculo de idade histórica.

Restrições: laudo ORM real continua devolvendo o `agendamento_id` persistido, inclusive `None`. A correção não pode reabrir o bloqueio de parceiro em atendimento domiciliar.
