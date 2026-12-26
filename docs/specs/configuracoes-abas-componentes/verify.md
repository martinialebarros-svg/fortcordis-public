# Verificação

Base: `stage` em `28ebdc8`. `page.tsx` passou de 4.149 para 3.225 linhas. Os
seis componentes novos somam 1.184 linhas, das quais 1.002 vieram da página.

| Critério | Status | Evidência |
| --- | --- | --- |
| CC-01 | aprovado localmente | Um script confere que os seis blocos (1.002 linhas) estão nos componentes linha a linha, só com a indentação ajustada. Repostos os blocos no lugar dos componentes, o trecho a partir de `export default function ConfiguracoesPage` é idêntico ao original. Nos imports da página saíram só `Fragment`, `X`, `RefreshCw` e `PERFIS_PUSH_PRESETS`, que passaram a ser usados apenas nos componentes. |
| CC-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/configuracoes --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` não aponta nada em `app/configuracoes`. Nenhum arquivo contém caminho absoluto. |
| CC-03 | aprovado localmente | `npx vitest run`: 3.298 testes aprovados, sem nenhum teste alterado. |
| CC-04 | aprovado localmente | `next build` concluído nas duas versões, com `/configuracoes` em 33,9 kB antes e 35,5 kB depois. |
| CC-05 | aprovado | Rodei o build de `stage` (`28ebdc8`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API, no mesmo roteiro de 9 estados: Empresa, Minha Conta, aplicação do perfil de notificação Financeiro (só na tela, sem salvar), Usuários, edição de um usuário, detalhes de um evento da auditoria, Desempenho, Google Maps e de volta a Empresa. As rotas de administração (`/admin/papeis`, `/admin/usuarios`, `/admin/permissoes`, `/admin/auditoria` e as duas de desempenho) responderam com dados fictícios no navegador do teste, iguais nas duas versões. O texto das páginas, os campos, os seletores e as chamadas à API ficaram idênticos; a única diferença é o tempo de carregamento que a página mede. As 18 capturas (tela e página inteira) ficaram iguais pixel a pixel. Nenhuma escrita saiu do navegador: o único envio, a medição de desempenho da página, foi barrado. Depois do merge em `stage` (`ef06ef6`, com a mesma árvore de arquivos de `32249fb`), o deploy terminou (run 51991622047, canary `release=ef06ef60` PASSED). Em 26/12, rodei o mesmo roteiro de novo contra o Stage publicado. As 18 capturas ficaram iguais pixel a pixel, o texto foi o mesmo (só o tempo de carregamento medido pela página variou) e nenhuma escrita chegou ao Stage. |
