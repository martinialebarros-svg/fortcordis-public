# Plano

1. Confirmar o remoto público e isolar worktree a partir de `origin/stage`.
2. Acrescentar persistência ao envio existente, conservando resultado e idempotência.
3. Recuperar evidências anteriores pela auditoria em consulta agrupada da lista.
4. Exibir o indicador na lista e atualizar seu estado com a resposta da API.
5. Validar com banco SQLite temporário e serviços WhatsApp simulados; verificar
   regressões de portal, frontend, tipos, lint e guardrail SDD.

Rollback: reverter os arquivos de código; `whatsapp_envios.tutor` pode permanecer
no banco sem afetar o comportamento anterior. Não há migração nem operação de dados.
Publicação em stage/produção é etapa separada da implementação local.
