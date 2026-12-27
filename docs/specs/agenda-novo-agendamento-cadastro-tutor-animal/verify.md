# Verificação

Base: `stage` em `b23447e`. `NovoAgendamentoModal.tsx` passou de 2.873 para
2.695 linhas. `useAcoesCadastroTutorAnimal.ts` tem 307 linhas, das quais 210 são
o texto movido.

| Critério | Status | Evidência |
| --- | --- | --- |
| AT-01 | aprovado localmente | Um script confere que as 210 linhas das quatro funções estão uma vez no hook, com o texto original, e não estão mais na janela. Comparada ao original sem esse trecho, a janela só ganhou o import e a chamada do hook. Ela perdeu os imports de `patientAgePayload`, `chaveOperacaoTutor`, `concluirOperacaoTutor` e `resumoEnderecoTutor`, e uma linha em branco que separava o import retirado. |
| AT-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`). Nenhum arquivo contém caminho absoluto. |
| AT-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AT-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` tem 65 kB antes e 65,4 kB depois. |
| AT-05 | aprovado localmente | Rodei o build de `stage` (`b23447e`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API. **Roteiro de 18 estados:** texto idêntico; 16 capturas iguais pixel a pixel e 2 com 27 pixels de suavização. **Roteiro novo do cadastro rápido, com 15 capturas:** cadastro de tutor vazio, aviso de nome em branco, tutor criado (resposta local) e selecionado na janela, cadastro de animal vazio, aviso de nome em branco, animal criado (resposta local) e selecionado, cadastro do tutor criado com a origem preenchida pela clínica escolhida, cadastro de um tutor do Stage preenchido, e a gravação dele bloqueada com o mesmo aviso de erro. O texto, os avisos, as consultas e as gravações tentadas ficaram idênticos nas duas versões. As diferenças de pixels ficam na borda do fundo desfocado: até 27 pixels de suavização e, em duas capturas, 260 pixels com diferença de cor de no máximo 3 em 255, invisíveis a olho nu. Nenhuma escrita chegou ao Stage. A conferência depois do merge fica registrada à parte. |
