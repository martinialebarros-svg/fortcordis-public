# Bloqueio de emissão de laudo incompleto

## Requisitos

- RF-001: ecocardiograma exige texto clínico nos seis grupos já existentes (valvas, câmaras, função, pericárdio, vasos e átrio/ventrículo direitos) e na conclusão.
- RF-002: validar a descrição persistida que o renderizador lê, não apenas o estado da biblioteca estruturada. A biblioteca sem aplicação não satisfaz o requisito.
- RF-003: espaços, caracteres invisíveis, HTML vazio, pontuação e marcadores como N/A, pendente e não informado não satisfazem o requisito. Limitação técnica explicitamente descrita é válida; o sistema não cria achados.
- RF-004: impedir geração e download de PDF oficial, criação de job, liberação no portal e avisos/PDF por WhatsApp. A recusa ocorre antes de publicação ou envio e informa todos os itens ausentes (HTTP 422).
- RF-005: revalidar downloads de jobs antigos e downloads externos, inclusive tokens já emitidos para clínica, veterinário parceiro e tutor (423 no portal, como na suspensão de correções). A suspensão manual de laudos completos mantém a política anterior de acesso do tutor. PDF de job de versão anterior do laudo deve ser regenerado (HTTP 409).
- RF-006: expor as pendências na visualização do laudo, com acesso à edição, e preservar a mensagem do servidor ao baixar PDF.
- RF-007: preservar o salvamento privado/rascunho e a prévia identificada como rascunho. A regra não impede criar ou revisar um laudo ainda incompleto. Uma atualização de laudo publicado que automaticamente o republicaria continua sujeita à validação.
- RF-008: ECG com PDF externo, pressão arterial e ultrassom abdominal mantêm seus contratos específicos; os seis grupos ecocardiográficos não são impostos a outros exames.
- NFR-001: compartilhar uma única política no servidor; a validação no navegador é apenas conveniência e não substitui o bloqueio nos endpoints.

## Aceitação

| ID | Critério |
| --- | --- |
| CA-001 | Ausência total ou parcial de qualitativa ou conclusão bloqueia emissão e lista as pendências. |
| CA-002 | Conteúdo não aplicado e placeholders não são aceitos; limitação técnica escrita é aceita. |
| CA-003 | PDF direto, job, download antigo, portal e WhatsApp não contornam a regra. |
| CA-004 | Eco completo segue o fluxo normal e outros tipos não exigem campos de eco. |
| CA-005 | Usuário vê os campos ausentes e o erro original; fallback de PDF não contorna HTTP 422. |
| CA-006 | Prévia e salvamento privado permanecem disponíveis. |

- NFR-002: testes do visualizador devem aguardar a conclusão observável das consultas assíncronas antes de afirmar a referência recebida, mantendo as verificações de dados e ausência de mutações.
