# Especificação

- RF-001: existe no máximo uma janela de aviso na tela; ela some após o sucesso.
- RF-002: a espera na tela é limitada a 60 segundos, na lista e no detalhe.
- RF-003: a janela pode ser fechada durante o envio, que continua. O resultado
  aparece na própria página, acima da janela, sem `alert` do navegador.
- RF-004: sem resposta ou com erro 5xx, a tentativa seguinte repete a chave de
  idempotência; após sucesso ou recusa 4xx, a chave é renovada.
- RF-005: envio incerto (tempo de leitura esgotado, conexão perdida, 503, ou 409
  "pending or ambiguous") não dispara o modelo sem link no lugar do modelo com
  link. Recusa definitiva continua degradando para o modelo sem link.
- RF-006: a mensagem de envio incerto orienta a conferir a conversa. Agenda e
  recibos mantêm seus textos de erro atuais.

| Critério | Resultado esperado |
| --- | --- |
| CA-001 | Após resposta de sucesso não resta janela na tela e o botão volta a funcionar. |
| CA-002 | Fechar durante a espera funciona e o resultado aparece depois na página. |
| CA-003 | Tempo esgotado encerra a espera e a nova tentativa usa a mesma chave. |
| CA-004 | Recusa definitiva seguida de nova tentativa usa chave nova. |
| CA-005 | Envio incerto no modelo com link gera uma única chamada ao serviço. |
| CA-006 | Em navegador real, com resposta de sucesso simulada, avisar pelo detalhe do laudo fecha a janela e mostra o resultado. |

O CA-006 previa conferência em Stage, mas o WhatsApp de Stage não tem token e não
produz o caso de sucesso. O envio real só pode ser conferido em produção.

Limite conhecido: uma entrega que o serviço marcou como ambígua recusa a mesma
chave. Depois de conferir a conversa, recarregar a página gera uma chave nova.
