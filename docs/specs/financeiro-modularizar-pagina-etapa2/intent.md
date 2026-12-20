# Intenção

Segunda etapa da divisão de `frontend/app/financeiro/page.tsx`. A primeira
(`financeiro-modularizar-pagina`, PR #107) levou a página de 4.848 para 2.970
linhas, separando tipos, funções puras, abas e janelas. Ficaram na página o
cabeçalho, os avisos, o seletor de período, os cards de resumo, o painel de
meios de pagamento, a barra de abas, os filtros e os links para relatórios:
cerca de 400 linhas de JSX que não mudam junto com o estado da página.

O objetivo é separar esses blocos em componentes, **sem alterar nenhum
comportamento visível ou chamada à API**, e remover da página os imports que já
não são usados.

## Fora do escopo

- Mover o estado (`useState`) e os handlers da página para hooks. Isso fica
  para uma próxima etapa.
- Qualquer mudança de layout, texto, regra de negócio ou chamada HTTP.

## Risco

Baixo. Mesmo método da etapa 1: o JSX é recortado sem edição e recebe por props
os mesmos valores que antes lia do escopo da página, com os tipos que o
compilador do TypeScript atribui a cada um.
