# Intenção

Etapa 5 da divisão de `backend/app/api/v1/endpoints/laudos.py`, que tem 3.922
linhas depois da etapa 4.

A etapa tira de lá os 7 nomes dos **anexos do laudo no portal** e os leva
para o novo módulo `backend/app/services/laudo_anexos_portal.py`:

- a origem dos anexos que o portal publica;
- a descrição do PDF do eletrocardiograma;
- a busca do anexo do laudo e do atendimento a que ele pertence;
- o vínculo do PDF externo do eletrocardiograma ao portal.

## Por que este grupo

- Cada nome só depende de outros do grupo, de modelos e de
  `build_upload_dedupe_key`.
- Os testes não substituem (com `patch` ou `monkeypatch`) nenhum dos 7 nomes
  em `laudos`.
- Nenhum deles chama, por dentro, um nome que os testes substituem.

## Fora do escopo

- Mudar qualquer comportamento, texto ou rota da API.
- O núcleo que grava o PDF no portal e libera o laudo:
  - `_persistir_pdf_laudo_para_portal`;
  - `_sincronizar_publicacao_laudo_no_portal`;
  - `_liberar_laudo_para_portal`;
  - `_atualizar_laudo_transacional`;
  - e afins.

  Os testes substituem essas funções em `laudos` em 12 arquivos. Movê-las
  exigiria mudar esses testes, e isso fica para uma etapa própria, se for
  feita.

## Risco

Baixo:

- o texto de cada função é movido literalmente;
- `laudos.py` reimporta os 7 nomes, então `laudos.<nome>` continua valendo.
