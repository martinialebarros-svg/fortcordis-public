# Plano

1. Mapear com a árvore de sintaxe do Python (`ast`) as dependências de cada
   nome de `laudos.py`, e quais rotas chegam a eles.
2. Escolher o grupo do aviso por WhatsApp e da equipe do exame. Fechar o grupo
   pelas dependências e confirmar que nenhum membro chama um nome substituído
   pelos testes.
3. Mover o grupo por script para `app/services/laudo_aviso_whatsapp.py`, com o
   texto literal, e reimportar os nomes em `laudos.py`.
4. Verificar:
   - comparação por `ast`;
   - `pyflakes` antes e depois;
   - `import app.main`;
   - suíte `pytest` completa antes e depois, com as variáveis do CI:
     `DATABASE_URL=sqlite://`, `SECRET_KEY` sintético,
     `FORTCORDIS_PROCESS_ROLE=api` e `PYTHONPATH=tests`.
5. Conferir no Stage, só com leituras: guardar antes do deploy as mesmas 118
   leituras da etapa 3 e comparar depois.

## Rollback

É só organização de código no backend, sem migração: basta reverter o merge.
