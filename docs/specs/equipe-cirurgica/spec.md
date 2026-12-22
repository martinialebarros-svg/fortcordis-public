# Equipe cirúrgica por agendamento

- O agendamento é a única fonte de cirurgiao_id e anestesista_id. A gravação envia os dois campos (null remove) e a versão lida. Edição concorrente retorna 409.
- Cada novo evento inicia sem equipe. A migração só considera vínculo explícito por agendamento, mesmo paciente e clínica, sem ambiguidade. O paciente não fornece valores padrão.
- Laudos usam a referência direta ao agendamento ou a referência do atendimento ligado ao exame. Referências conflitantes não geram sugestões de equipe.
- A busca inclui CRMV e prioriza os parceiros da clínica. Cadastro rápido pode criar vínculo com difusão desligada.
- A lista e o detalhe abrem o mesmo seletor. O GET de equipe usa o exame vinculado ao laudo e confere paciente, clínica e agendamento. Não infere pelo paciente isoladamente.
- As sugestões adicionais começam desmarcadas. Uma pessoa em duas funções aparece uma vez. Os destinatários regulares preservam as regras existentes.
- A chave da equipe inclui exame, parceiro e ação. Revalidar antes de conceder acesso e avisar. Envio sem seleção explícita não inclui novos membros. Mudança de equipe não revoga acesso já concedido. Acesso individual permanece revogável mesmo se a mensagem falhar.
- Manter bloqueios de laudo incompleto e download suspenso.

As bases isoladas com integridade referencial criam portal_partner_profiles antes de atendimentos_clinicos.

O cadastro de parceiros também é dependência das bases temporárias de mesclagem de pacientes e tutores.

As rotas GET e PUT /{agendamento_id}/equipe integram a interface pública do pacote agenda após as rotas anteriores.
