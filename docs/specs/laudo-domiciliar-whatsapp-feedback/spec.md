# Especificação

- RF-001: após sucesso em `/laudos/{id}/whatsapp-tutor`, persistir o resultado
  em `whatsapp_envios.tutor` (`status`, `em`, `erro`), preservando os demais destinos.
  A resposta mantém os campos atuais e acrescenta `whatsapp_envios`.
- RF-002: a lista mostra “WhatsApp tutor enviado”, com a data no título, a partir
  do resultado registrado pela API. Atualizar o estado local após sucesso.
- RF-003: laudos domiciliares sem registro novo recuperam o último evento
  `LAUDO_DOMICILIAR_PDF_WHATSAPP_ENVIADO` na auditoria. Consulta em lote apenas
  para os laudos da página sem status ao tutor; leitura não grava nem reenvia.
- RF-004: erro ou envio incerto não cria indicador de sucesso; manter toast
  de erro e chave de idempotência para tentativa posterior. Repetição idempotente
  com sucesso já registrado preserva sua data. Os indicadores de parceiros continuam independentes.

| Critério | Resultado esperado |
| --- | --- |
| CA-001 | Sucesso na janela de atendimento ou no modelo aprovado persiste no banco e na resposta. |
| CA-002 | Lista mostra envio existente e atualiza o indicador imediatamente após novo envio. |
| CA-003 | Histórico auditado reaparece sem reenvio; ausência de auditoria não vira sucesso. |
| CA-004 | Erro não cria sucesso, retry mantém chave/data conforme idempotência e preserva parceiros. |

“Enviado” significa aceitação do envio pelo serviço; não confirma entrega ou leitura.
Sem migração: o mapa JSON e a tabela de auditoria já existem. O caso real informado
depende da presença do evento de auditoria; não houve consulta aos dados de produção.
