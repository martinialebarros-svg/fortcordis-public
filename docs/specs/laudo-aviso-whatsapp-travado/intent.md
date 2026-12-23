# Intenção

Ao avisar a clínica por WhatsApp na tela "Visualizar laudo", a janela fica presa
em "Enviando...", sem poder ser fechada. O caso relatado é um eletrocardiograma
avulso, sem agendamento, mas o defeito não depende da origem do laudo.

Causa reproduzida: a janela e o controle de download do portal eram irmãos com a
mesma `key` (`laudo.id`). O React duplicava a janela e deixava uma cópia órfã na
tela, mesmo após o servidor responder com sucesso.

Objetivo: encerrar a janela quando o envio termina, nunca prender a pessoa durante
a espera e não gerar aviso repetido quando o resultado é incerto.
Fora do escopo: envio do PDF ao tutor, templates da Meta e serviço Node do WhatsApp.
