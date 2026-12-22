# Verificação

Base: `stage` em `325a6f9`. A página passou de 7.021 para 6.908 linhas. O hook
tem 188 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HP-01 | aprovado localmente | Script confere que as 133 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação; a linha de `setField` só mudou de lugar. |
| HP-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HP-03 | aprovado localmente | `npx vitest run`: 3.257 testes aprovados. Nenhum teste alterado. |
| HP-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HP-05 | aprovado com dados de Stage | Builds de `325a6f9` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 22 (Triagem), aba Prescrição, com um preset inicial gravado só no navegador (um item com medicamento do banco). Roteiro de 9 estados: abertura, salvar sem nome, aplicar o preset inicial, salvar um preset novo, aplicá-lo, editar, cancelar, atualizar com outro nome e remover. Em cada estado, o texto da área de trabalho, os valores de todos os campos, as mensagens e os presets gravados no navegador são idênticos nas duas versões. As capturas de página inteira são iguais, exceto pontos isolados no card "Saída da prescrição", de no máximo 12 em 255 de intensidade, que aparecem também entre duas rodadas da própria versão nova. O salvamento automático tentou gravar o atendimento e foi barrado pelo navegador nas duas versões; nada chegou ao servidor. |
| HP-06 | aprovado | Merge em `stage` (`baaeda1`). Deploy de Stage concluído (run 50625098255, canary `release=baaeda1d` PASSED). Build do mesmo conteúdo de frontend contra a API do Stage, só leitura no servidor: atendimento 22, aba Prescrição e o mesmo roteiro de 9 estados. Textos, valores dos campos, mensagens e presets gravados no navegador idênticos aos da versão anterior ao merge; capturas iguais, exceto o mesmo ruído de renderização no card "Saída da prescrição". O salvamento automático foi barrado pelo navegador; nada chegou ao servidor. |
