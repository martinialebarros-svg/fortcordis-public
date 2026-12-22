# Plano

1. Isolar worktree a partir de `origin/stage` e registrar intenção, especificação e plano.
2. Adicionar a coluna `laudos.origem_atendimento` no modelo e na migração `20261222_116`, com backfill a partir de agendamentos domiciliares.
3. Resolver a origem no upload de ECG e na criação dos demais laudos; dispensar parceiro só no upload domiciliar; manter as recusas de portal e OS.
4. Liberar `whatsapp-tutor` para laudo domiciliar com ou sem agendamento; expor o indicador na lista e no detalhe.
5. Atualizar o formulário de upload, o detalhe do laudo e, no editor de novos laudos, o envio de `origem_atendimento`.
6. Cobrir com testes de backend e frontend; registrar evidências em `verify.md`.

Rollback: reverter o código. A coluna pode permanecer no banco sem alterar o fluxo antigo de clínica parceira. Não há operação destrutiva de dados.

## Fases

- Fase 1: migração e modelo.
- Fase 2: regras de API (upload, criação, listagem, detalhe, WhatsApp).
- Fase 3: formulário de upload, lista e detalhe.
- Fase 4: testes e verificação.
