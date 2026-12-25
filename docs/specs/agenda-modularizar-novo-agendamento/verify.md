# Verificação

Base: `stage` em `1a3761c`. `NovoAgendamentoModal.tsx` passou de 5.665 para
4.861 linhas. Novos: `tipos.ts` (355), `utilitarios.ts` (337) e
`SearchableSelect.tsx` (200).

| Critério | Status | Evidência |
| --- | --- | --- |
| NA-01 | aprovado localmente | Script confere que as 772 linhas não vazias movidas aparecem nos três arquivos, iguais e na mesma ordem (a declaração ganha só `export`). O trecho do arquivo da janela a partir de `export default function NovoAgendamentoModal` é idêntico ao original. |
| NA-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` só aponta, na janela, um nome que já estava sem uso antes (`sugestaoProximidade`). Nenhum arquivo de `app/agenda` contém caminho absoluto. |
| NA-03 | aprovado localmente | `npx vitest run`: 3.294 testes aprovados, entre eles os sete arquivos de teste que renderizam a janela. Nenhum teste alterado. |
| NA-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` com 61 kB antes e 61,1 kB depois. |
| NA-05 | aprovado | Merge em `stage` (`6875b9d`); deploy concluído (run 51790035058, canary `release=6875b9d9` PASSED). Em 25/12, build do `stage` atual e build da versão anterior ao merge (`1a3761c`), contra a API do Stage, só leitura, com o mesmo roteiro de 11 estados: agenda, janela aberta, lista e busca de tutor, escolha de tutor, animal e clínica, serviço, período, assistente (botão de oferta no mesmo estado), horário manual de admin e atendimento domiciliar. Texto da janela, campos, seletores e chamadas à API idênticos. Nove capturas iguais pixel a pixel; duas diferem em uma área de 7×6 pixels no canto arredondado da janela (suavização da borda sobre o fundo desfocado), sem diferença visível. Nenhuma escrita chegou ao repassador. |
