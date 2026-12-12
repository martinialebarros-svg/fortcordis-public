# Especificação — prévia do eco explica o que falta

- CA-001. `useEchoPdfPreview` exporta `EchoPreviewBlockedError`. Quando
  `requestPreview` lança esse erro, o estado de erro exibe a mensagem dele.
- CA-002. Qualquer outro erro (Error comum, resposta não-PDF, timeout)
  mantém as mensagens genéricas atuais, sem expor o texto original.
- CA-003. No editor novo, sem nome do paciente, a prévia mostra "Preencha o
  nome do paciente na aba Paciente antes de gerar a prévia." e não chama o
  endpoint de prévia.
- CA-004. As pendências de recuperação e de imagens não enviadas, nos dois
  editores, usam `EchoPreviewBlockedError` com os textos fixos já existentes.
  "O rascunho não foi confirmado para a prévia" segue genérica, porque se
  resolve tentando de novo.
- CA-005. Depois de corrigir a pendência, uma nova tentativa gera a prévia
  normalmente.
