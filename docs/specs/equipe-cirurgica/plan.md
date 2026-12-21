# Implementação

1. Aplicar 20261121_115 após 20261120_114. Preservar os campos antigos no banco para consulta histórica, fora dos novos formulários e dos envios.
2. Usar GET e PUT de /agenda/{agendamento_id}/equipe. Compartilhar o editor entre lista, calendário e consulta vinculada. O evento deve estar salvo antes de editar a equipe.
3. Validar o agendamento ao sugerir destinatários e novamente antes de enviar. Conservar os controles de acesso por exame. Não enviar mensagens ao salvar a equipe.
4. Em reversão, preservar as colunas de agenda e revisar divergências antes de reativar qualquer leitor antigo.
