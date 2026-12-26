# Verificação

Base: `stage` em `960e706`. `page.tsx` passou de 4.413 para 4.149 linhas.
Arquivos novos: `tipos.ts` (199 linhas) e `utilitarios.ts` (99).

| Critério | Status | Evidência |
| --- | --- | --- |
| CF-01 | aprovado localmente | Um script confere que as 25 declarações movidas (16 tipos e 9 auxiliares) estão idênticas às originais, linha a linha, tirando o `export`, e na mesma ordem relativa. As 56 linhas de imports do começo e o trecho de `page.tsx` a partir de `export default function ConfiguracoesPage` são idênticos aos originais. |
| CF-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/configuracoes --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` não aponta nada em `app/configuracoes`. Nenhum arquivo contém caminho absoluto. |
| CF-03 | aprovado localmente | `npx vitest run`: 193 arquivos e 3.298 testes aprovados. Nenhum teste foi alterado. |
| CF-04 | aprovado localmente | `next build` concluído nas duas versões, com `/configuracoes` em 33,9 kB antes e depois. |
| CF-05 | aprovado | Merge em `stage` (`86e9821`); deploy concluído (run 51941025727, canary `release=86e9821f` PASSED). Em 26/12, rodei o build do `stage` atual e o da versão anterior ao merge (`960e706`) contra a API do Stage, só leitura e com uma chave de API, no mesmo roteiro: abas Empresa, Minha Conta, Usuários, Desempenho, Google Maps e de volta a Empresa. O texto das páginas, os campos, os seletores e as chamadas à API ficaram idênticos. A única diferença é o tempo de carregamento que a própria página mede. As 12 capturas (tela e página inteira) ficaram iguais pixel a pixel. Na aba Minha Conta aparecem as opções de notificação de agenda, financeiro e WhatsApp e os perfis prontos (Recepção, Financeiro, Médico), que vêm das constantes movidas. Nas abas Usuários e Desempenho, as consultas de administração (`/admin/...`) são recusadas para chaves de API de propósito, e as duas versões mostram o mesmo estado. Os tipos movidos não têm efeito na execução. Nenhuma escrita chegou ao Stage: o único envio, a medição de desempenho da página, foi barrado no navegador. |
