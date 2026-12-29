# Plano

1. Mapear, com `ast`, as dependências dos nomes que sobraram em `laudos.py` e
   quais deles os testes substituem.
2. Escolher o grupo dos anexos do portal. Ele é fechado sobre as próprias
   dependências e não toca em nome substituído pelos testes.
3. Por script, mover o grupo com o texto literal para
   `app/services/laudo_anexos_portal.py` e reimportar os nomes em `laudos.py`.
4. Verificar:
   - a comparação por `ast`;
   - o `pyflakes` antes e depois;
   - `import app.main`;
   - a suíte `pytest` completa, antes e depois, com as variáveis do CI:
     `DATABASE_URL=sqlite://`, `SECRET_KEY` sintético,
     `FORTCORDIS_PROCESS_ROLE=api` e `PYTHONPATH=tests`.
5. Conferir no Stage, só com leituras: guardar as mesmas 118 leituras das
   etapas anteriores antes do deploy e comparar depois.

## Observação

Só as rotas de escrita chegam a esses nomes:

- o upload do PDF do eletrocardiograma;
- a troca do PDF do eletrocardiograma;
- a atualização do laudo;
- as duas liberações no portal.

Os testes do backend cobrem essas rotas, por exemplo
`test_portal_access_http_flow.py`, `test_laudo_portal_release.py` e
`test_laudo_difusao_por_vinculo_de_clinica.py`. A conferência no Stage, só
com leituras, confirma que o servidor sobe e responde como antes.

## Rollback

É só organização de código no backend, sem migração: basta reverter o merge.
