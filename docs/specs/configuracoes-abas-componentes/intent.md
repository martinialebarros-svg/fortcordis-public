# Intenção

Esta é a etapa 2 da divisão de `frontend/app/configuracoes/page.tsx` (4.149
linhas depois da etapa 1). As abas Minha Conta e Desempenho e as quatro seções
da aba Usuários (formulário, lista de usuários, permissões e auditoria) viram
componentes próprios, no mesmo modelo da etapa 2 da agenda. Cada uma recebe o
que usa por propriedades, e a página continua sendo a dona do estado.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- A aba Empresa, que é a maior (cerca de 1.600 linhas) e fica para uma etapa
  própria.
- Os estados e as funções da página, que continuam onde estão.

## Risco

Baixo. O texto de cada bloco é movido literalmente, só com a indentação
ajustada. A página passa a ter, no lugar de cada bloco, o componente com as
mesmas variáveis.
