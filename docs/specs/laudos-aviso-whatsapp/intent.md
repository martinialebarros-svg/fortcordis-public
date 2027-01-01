# Intenção

Esta é a etapa 4 da divisão de `backend/app/api/v1/endpoints/laudos.py`, que
depois da etapa 3 tem 4.089 linhas. A etapa tira desse arquivo os 14 nomes
(funções e constantes) do **aviso de laudo liberado por WhatsApp e da equipe
do exame**:
- os números de WhatsApp cadastrados da clínica e dos parceiros;
- as chaves de destino e de idempotência dos envios;
- o resumo e a mensagem do último aviso;
- a equipe cirúrgica do exame;
- os envios ao tutor.

Eles vão para o módulo novo `backend/app/services/laudo_aviso_whatsapp.py`.

## Por que este grupo

- Cada nome só depende de outros do mesmo grupo, de modelos, dos serviços de
  WhatsApp e de `_partners_liberados_by_exame_id`, que já está em
  `laudo_portal_liberacao.py`.
- Nenhum deles chama, por dentro, uma função que os testes substituem
  (`patch`/`monkeypatch`) em `laudos`.

## Fora do escopo

- Qualquer mudança de comportamento, de texto ou de rota da API.
- As rotas de aviso e envio e o modelo `PortalReportWhatsAppRequest`, que
  continuam em `laudos.py`.
- O núcleo que grava o PDF no portal e libera o laudo. Várias funções desse
  núcleo são substituídas pelos testes e chamam umas às outras, então precisam
  de outra estratégia.

## Risco

Baixo:
- O texto de cada função é movido literalmente.
- `laudos.py` reimporta os 14 nomes, então `laudos.<nome>` continua valendo.
