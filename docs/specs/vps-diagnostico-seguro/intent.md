# Intenção — diagnóstico da VPS sem credenciais

## Problema

`backend/diagnostico_vps.py`, chamado também por `backend/fix_vps.sh`, imprime
dados sensíveis no terminal:

- `DATABASE_URL` só era ocultada quando o texto continha a palavra
  "password". Uma URL comum (`postgresql://usuario:senha@host/banco`) não
  contém essa palavra e era impressa inteira, **com a senha**.
- Os 10 primeiros caracteres de `SECRET_KEY` eram exibidos.
- As mensagens de erro do banco eram impressas cruas, com host, usuário,
  comandos SQL e, em alguns casos, parâmetros.

Essa saída pode ficar no histórico do terminal, em logs de suporte ou em prints
compartilhados. Origem: achado S03 do relatório de melhorias de 11/12/2026
(prioridade alta), confirmado em `stage` com teste automatizado.

## Objetivo

O diagnóstico continua útil (presença das variáveis, tipo de banco, conexão,
tabelas, contagens), mas não mostra nenhum trecho de credencial, URL ou
mensagem bruta de erro.

## Não objetivos

- Não altera `fix_vps.sh` (ele só imprime o tipo do banco) nem a aplicação.
- Não executa o script de reparo, que cria tabelas.
- Não verifica nem troca credenciais na VPS. Se o diagnóstico antigo já foi
  executado, a troca preventiva da senha do banco e da `SECRET_KEY` é uma
  decisão operacional fora deste PR.

## Risco

Baixo. Script de suporte executado manualmente. Rollback: reverter o PR.
