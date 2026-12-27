# Verificação

Base: `stage` em `cc83242`. `NovoAgendamentoModal.tsx` passou de 4.101 para
3.644 linhas. Os 6 componentes novos somam 732 linhas; 532 delas vieram da
janela.

| Critério | Status | Evidência |
| --- | --- | --- |
| AD-01 | aprovado localmente | Um script confere que os 6 blocos (532 linhas) estão nos componentes linha a linha, só com a indentação ajustada. Com os blocos repostos no lugar dos componentes, o trecho a partir de `export default function NovoAgendamentoModal` fica idêntico ao original. Dos imports da janela saíram só os nomes que passaram a ser usados apenas nos componentes: os ícones `Clock`, `Sparkles`, `Pencil`, `Plus` e `Trash2` e as funções `criarPrazoReservaPorHoras`, `formatarMoedaBRL`, `resumirDeslocamentoSugestao` e `resumirPrimeiraSaidaSugestao`. |
| AD-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. Em `app/agenda`, `tsc --noUnusedLocals` só aponta os dois nomes sem uso que já existiam antes (`sugestaoProximidade` na janela e `cancelarAgendamento` em `page.tsx`), sem nenhum novo. Nenhum arquivo contém caminho absoluto. |
| AD-03 | aprovado localmente | `npx vitest run`: 3.299 testes aprovados, nenhum teste alterado. |
| AD-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` tem 63,1 kB antes e 64,2 kB depois. |
| AD-05 | aprovado localmente | Rodei o build de `stage` (`cc83242`) e o desta mudança contra a API do Stage, só leitura e com uma chave de API, no roteiro de 18 estados da etapa 2. O roteiro cobre tutor, animal, clínica, serviço, período, oferta do assistente, horário manual e atendimento domiciliar. O texto, os campos e as chamadas à API ficaram idênticos. Das 18 capturas, 16 ficaram iguais pixel a pixel. Nas outras 2, só mudaram 15 pixels de suavização no canto arredondado da janela, como já tinha acontecido na etapa 2. Nenhuma escrita chegou ao Stage. A conferência depois do merge, com o Stage atualizado, fica registrada à parte. |
