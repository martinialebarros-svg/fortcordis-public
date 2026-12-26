# Intenção

Esta é a etapa 3 da divisão de `frontend/app/configuracoes/page.tsx` (3.224
linhas depois da etapa 2). A aba Empresa, que sozinha tinha cerca de 1.600
linhas, é separada em componentes, no mesmo modelo das etapas anteriores:

- cada cartão da aba vira um componente;
- o cartão Jornada da Agenda, o maior, fica na página com o título, o aviso de
  só leitura e o botão de salvar, e as suas quatro partes internas viram
  componentes.

A página continua sendo a dona do estado.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os estados e as funções da página, que continuam onde estão.

## Risco

Baixo. O texto de cada bloco é movido literalmente, só com a indentação
ajustada. Na página, cada bloco dá lugar ao componente, que recebe as mesmas
variáveis.
