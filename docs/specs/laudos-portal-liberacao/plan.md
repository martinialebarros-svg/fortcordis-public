# Plano

1. Mapear com a árvore de sintaxe do Python (`ast`) as dependências de cada
   função e constante de `laudos.py`, e quais rotas chegam a elas.
2. Listar os nomes que os testes substituem em `laudos` (`patch`,
   `monkeypatch.setattr`).
3. Escolher o grupo do estado de liberação no portal. Fechar o grupo pelas
   dependências e confirmar que nenhum membro chama um nome substituído pelos
   testes.
4. Mover o grupo por script para `app/services/laudo_portal_liberacao.py`, com
   o texto literal. Reimportar os nomes em `laudos.py` e tirar o import que
   ficou sem uso.
5. Verificar:
   - comparação por `ast` do texto movido e do que ficou;
   - `pyflakes` antes e depois;
   - `import app.main`;
   - suíte `pytest` completa antes e depois, com Python 3.11 e
     `DATABASE_URL`/`SECRET_KEY` sintéticos, como no CI.
6. Conferir no Stage, só com leituras:
   - antes do deploy, guardar as respostas das leituras de laudos, inclusive
     `/laudos/{id}/portal/equipe`, a única leitura por laudo que passa pelas
     funções movidas além de `/laudos/{id}`;
   - depois do deploy, capturar de novo e comparar.

## Rollback

É só organização de código no backend, sem migração: basta reverter o merge.
