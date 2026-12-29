# Plano

1. Mapear com a árvore de sintaxe do Python (`ast`) as dependências de cada
   função e constante de `laudos.py`.
2. Listar os nomes que os testes substituem em `laudos` (`patch`,
   `monkeypatch.setattr`).
3. Escolher um grupo que:
   - não use banco de dados;
   - só dependa de si mesmo e de `app/utils`;
   - não chame, por dentro, nenhum nome substituído pelos testes.
4. Mover o grupo por script para `app/services/laudo_conteudo_clinico.py`,
   com o texto literal, e reimportar os nomes em `laudos.py`.
5. Verificar:
   - comparação por script do texto movido e do que ficou;
   - checagem de nomes não resolvidos no módulo novo;
   - `import app.main`;
   - suíte `pytest` completa antes e depois, com `DATABASE_URL` e
     `SECRET_KEY` sintéticos, como no CI.

6. Conferir no Stage, só com leituras:
   - antes do deploy, guardar as respostas de `GET /laudos`,
     `/laudos/pendentes`, `/exames` e, para cada laudo, `/laudos/{id}` e
     `/laudos/{id}/comparacao-anterior`. Duas capturas seguidas confirmam que
     essas respostas não variam sozinhas;
   - depois do deploy, capturar de novo e comparar byte a byte.

## Rollback

É só organização de código no backend, sem migração: basta reverter o merge.
