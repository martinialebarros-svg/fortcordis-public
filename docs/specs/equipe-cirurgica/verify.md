# Validação da equipe cirúrgica em homologação

Preparar base isolada com paciente fictício, duas clínicas e parceiros de teste. Desativar entregas externas. Aplicar a migração antes de iniciar a API. Conferir que registros antigos continuam acessíveis sem equipe.

- [ ] Criar dois agendamentos para o mesmo animal. Na agenda em lista, abrir Equipe cirúrgica no primeiro, selecionar profissionais e salvar.
- [ ] Reabrir o primeiro no calendário e conferir os nomes. Alterar um profissional pelo atalho da consulta vinculada e conferir a alteração na Agenda.
- [ ] Confirmar que o segundo começa vazio, atribuir uma equipe diferente e conferir os dois eventos e os laudos separadamente.
- [ ] Testar cancelamento, remoção, edição simultânea e substituição do animal no mesmo horário. Uma nova consulta sem agendamento não deve oferecer equipe.
- [ ] Conferir que nenhum aviso ou acesso foi gerado ao salvar e que uma seleção antiga é rejeitada depois da mudança.

## Avisos na lista e no detalhe de laudos

Após a liberação habitual do laudo, abrir Avisar por WhatsApp. A equipe depende do agendamento identificado no laudo ou pelo atendimento do exame. O cadastro da equipe não altera as regras de acesso do solicitante e dos profissionais de difusão da clínica.

- [ ] Conferir nome, função e CRMV. Um parceiro em duas funções deve aparecer uma vez.
- [ ] Deixar um novo destinatário desmarcado e confirmar que não há liberação ou envio para ele.
- [ ] Marcar um profissional sem acesso. Conferir a ação Liberar e enviar e o acesso restrito ao exame escolhido.
- [ ] Simular falha do provedor. O acesso continua ativo e pode ser revogado. Verificar status e repetir só o aviso necessário.
- [ ] Trocar a equipe no agendamento e verificar que o profissional anterior com acesso segue visível apenas para revogação.
- [ ] Revogar em outra janela e verificar que a seleção anterior de reenvio é recusada.

- [ ] Verificar a rotina fiscal e a concorrência de edição e documentos com as chaves opcionais e a tabela de parceiros presente.

- [ ] Exercitar a mesclagem de pacientes em PostgreSQL isolado e preservar o vínculo da equipe no agendamento.

- [ ] Validar a ordem e as exportações com test_contrato_pacotes_agenda_atendimento.py.
