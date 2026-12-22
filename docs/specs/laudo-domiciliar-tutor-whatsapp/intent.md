# Intenção

O cardiologista realiza atendimento domiciliar e precisa registrar o PDF do
eletrocardiograma (e demais laudos) e enviar o arquivo direto ao tutor pelo
WhatsApp, sem vincular clínica parceira nem veterinário parceiro.

Hoje o upload de ECG recusa salvar sem parceiro, mesmo em visita domiciliar.
O envio `POST /laudos/{id}/whatsapp-tutor` já existe, mas só aceita laudo
ligado a um `Agendamento` com `origem_atendimento == "domiciliar"`. Laudo
domiciliar avulso, criado sem agenda, recebe 409. O botão de envio ao tutor
aparece na lista de laudos e não na tela de detalhe, para onde o upload
redireciona.

Objetivo: permitir marcar o laudo como atendimento domiciliar, com ou sem
agendamento; salvar o ECG domiciliar sem parceiro; enviar o PDF ao WhatsApp
do tutor nesses casos; e mostrar o botão na lista e no detalhe.

Não objetivos: alterar templates, credenciais ou janela de atendimento do
WhatsApp; liberar portal ou aviso de parceiro sem clínica/veterinário;
gerar OS de pagador parceiro sem o responsável exigido; mudar o fluxo de
clínica parceira.

Restrições: migração no runner versionado do repositório (não há Alembic
aplicado); compatibilidade com laudos já ligados a agendamento domiciliar;
validação de tutor divergente permanece quando houver agendamento.
