# Intenção

Hoje a API só aceita a sessão do login, que vence em 12 horas. Toda
conferência em Stage feita por um agente para no meio, à espera de um token
novo.

Queremos chaves de API criadas pelo administrador na tela de Configurações:

- de **só leitura**, para consultas em qualquer ambiente;
- de **leitura e escrita**, para testes completos em Stage (criar, editar,
  excluir). Essa só vale no Stage e nunca em produção.

A chave age em nome de quem a criou, com as permissões dessa pessoa, tem
validade e pode ser revogada a qualquer momento. Nenhuma chave mexe em
usuários, permissões ou outras chaves.
