# Intenção

Em 30/12/2026 foi observado que `GET /api/v1/assistente-ia/clinicas-360` responde 500 no Stage com os parâmetros padrão (`periodo_dias=90`, `incluir_inativas=false`, `limit=100`), enquanto as demais leituras do assistente respondem 200. O pedido é achar a causa, reproduzir em teste, corrigir e conferir no Stage apenas com leituras.

Escopo: serviço `backend/app/services/assistente_ia_clinics360.py` e seus testes. Sem migração de schema, sem escrita em dados e sem mudança de contrato da resposta.
