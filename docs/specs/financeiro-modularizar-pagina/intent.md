# Intenção

A tela do Financeiro (`frontend/app/financeiro/page.tsx`) tinha 4.848 linhas num
único arquivo, quase todas num único componente. Isso torna cada correção lenta
e arriscada: o bug de fronteira de período, corrigido em
`financeiro-fronteira-periodo`, mostrou quanto custa achar a regra certa no meio
do arquivo.

O objetivo é dividir a página em arquivos menores, cada um com uma
responsabilidade, **sem alterar nenhum comportamento visível ou chamada à API**.

## Fora do escopo

- Mudanças de layout, texto, regra de negócio ou chamadas HTTP.
- Mover o estado (`useState`) e os handlers da página para hooks. Isso fica para
  uma próxima etapa, depois que esta estiver validada em produção.
- `financeiro/frota` e `financeiro/relatorios`.

## Risco

Baixo. Os blocos de JSX são movidos sem edição e recebem por props os mesmos
valores que antes liam do escopo da página. O TypeScript confere cada prop.
