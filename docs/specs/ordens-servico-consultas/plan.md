# Plano

1. Conferir que nenhum dos nomes é substituído pelos testes nem chama um nome
   substituído.
2. Mover por script, com o texto literal:
   - primeiro as consultas e os saldos para
     `app/services/ordens_servico_consultas.py`;
   - depois a preparação do WhatsApp para
     `app/services/ordens_servico_whatsapp_contexto.py`.
3. Tirar de `ordens_servico.py` os imports que ficaram sem uso, depois de
   conferir que ninguém os busca lá.
4. Verificar:
   - a comparação por `ast`;
   - o `pyflakes` antes e depois;
   - `import app.main` e a identidade dos objetos;
   - o esquema OpenAPI antes e depois;
   - a suíte `pytest` completa, na `stage` e com a mudança.
5. Conferir no Stage, só com leituras. Antes do deploy, repetir a captura das
   etapas anteriores, agora com a lista filtrada por status, origem e
   paginação, e comparar depois. Ler também o resultado do passo de ordens
   de serviço descartáveis do deploy.

## Rollback

É só organização de código no backend, sem migração. Para desfazer, basta
reverter o merge.
