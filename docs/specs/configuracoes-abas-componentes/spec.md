# Especificação

## Estrutura resultante

Componentes novos em `frontend/app/configuracoes/componentes/`. Cada um tem a
exportação padrão e um tipo de propriedades:

| Arquivo | Bloco | Propriedades |
| --- | --- | --- |
| `AbaMinhaConta.tsx` | Conteúdo da aba Minha Conta: dados profissionais, assinatura pessoal e preferências de notificação | 9 |
| `AbaDesempenho.tsx` | Conteúdo da aba Desempenho (só admin): latência por endpoint e tempo percebido no navegador | 9 |
| `SecaoFormularioUsuario.tsx` | Aba Usuários: formulário de novo usuário ou de edição | 8 |
| `SecaoUsuariosCadastrados.tsx` | Aba Usuários: lista de usuários cadastrados | 7 |
| `SecaoPermissoes.tsx` | Aba Usuários: permissões por papel | 8 |
| `SecaoAuditoria.tsx` | Aba Usuários: auditoria de ações | 21 |

Em `page.tsx`, cada bloco é trocado pelo componente correspondente. As
condições de exibição das abas, o painel de chaves de API e a aba Empresa
continuam na página.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CC-01 | O corpo de cada componente é o texto do bloco original, linha a linha, só com a indentação ajustada. Repostos os blocos no lugar dos componentes, o corpo da página fica idêntico ao original. Nos imports da página, só saem os nomes que ficaram sem uso. |
| CC-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| CC-03 | A suíte Vitest passa inteira, sem teste alterado. |
| CC-04 | `next build` conclui e gera `/configuracoes`. |
| CC-05 | Com a API do Stage, só leitura, as abas da página aparecem iguais na versão anterior e nesta, inclusive com a lista de usuários, a edição de um usuário, os detalhes da auditoria e a tabela de desempenho preenchidos. |
