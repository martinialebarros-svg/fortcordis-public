# Validação da equipe cirúrgica em homologação

Preparar base isolada com paciente fictício, duas clínicas e parceiros de teste. Desativar entregas externas. Aplicar a migração antes de iniciar a API. Conferir que registros antigos continuam acessíveis sem equipe.

- [ ] Abrir atendimento pela agenda. Conferir campos opcionais entre cadastro complementar e triagem.
- [ ] Buscar por nome e CRMV. Conferir preferência pelos vinculados à clínica e disponibilidade de parceiros externos.
- [ ] Selecionar cirurgião e cadastrar anestesista. Verificar que o vínculo opcional não ativa o recebimento de todos os laudos.
- [ ] Salvar o atendimento, recarregar e conferir nomes e funções. Alterar peso, salvar e conferir novamente.
- [ ] Remover apenas o cirurgião. Salvar, reabrir e confirmar que o anestesista permaneceu.
- [ ] Abrir outro atendimento para o mesmo paciente e confirmar que começa sem equipe. Verificar que o primeiro permaneceu intacto.
- [ ] Confirmar que não houve criação de permissões de laudo nem chamadas de WhatsApp. Simular falha na busca e testar recuperação.

Registrar versão, ambiente, resultado e evidência de cada item. Bloquear promoção se houver perda de dados, vínculo indevido ou comunicação externa.

## Avisos na lista e no detalhe de laudos

Após a liberação habitual do laudo, abrir Avisar por WhatsApp. A equipe depende do vínculo do exame com o atendimento. O cadastro da equipe não altera as regras de acesso do solicitante e dos profissionais de difusão da clínica.

- [ ] Conferir nome, função e CRMV. Um parceiro em duas funções deve aparecer uma vez.
- [ ] Deixar um novo destinatário desmarcado e confirmar que não há liberação ou envio para ele.
- [ ] Marcar um profissional sem acesso. Conferir a ação Liberar e enviar e o acesso restrito ao exame escolhido.
- [ ] Simular falha do provedor. O acesso continua ativo e pode ser revogado. Verificar status e repetir só o aviso necessário.
- [ ] Trocar a equipe no atendimento e verificar que o profissional anterior com acesso segue visível apenas para revogação.
- [ ] Revogar em outra janela e verificar que a seleção anterior de reenvio é recusada.

- [ ] Verificar a rotina fiscal e a concorrência de edição e documentos com as chaves opcionais e a tabela de parceiros presente.

- [ ] Exercitar a mesclagem de pacientes em PostgreSQL isolado e preservar o vínculo da equipe no atendimento.
