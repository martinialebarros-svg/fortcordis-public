# Plano

1. Isolar worktree a partir de `origin/stage` e registrar intenção, especificação e plano.
2. Serializar `agendamento_id` em `obter_laudo` com leitura segura do atributo, no mesmo padrão de `origem_atendimento`.
3. Completar o fake do teste de idade histórica com `agendamento_id` e `origem_atendimento`.
4. Rodar o teste de idade, os testes de laudo domiciliar/WhatsApp e a suíte backend do quality-gate.
5. Registrar evidências em `verify.md` e abrir PR para `stage`.

Rollback: reverter o commit. Não há migração nem alteração de dados.

## Fases

- Fase 1: serialização do detalhe.
- Fase 2: fake do teste e regressão do PR #159.
- Fase 3: verificação e PR.
