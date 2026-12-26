# Verificação

Base: `stage` em `ccd2535`. `NovoAgendamentoModal.tsx` passou de 4.861 para
4.088 linhas.

| Componente | Linhas movidas | Props |
| --- | --- | --- |
| `SecaoTutor.tsx` | 121 | 14 |
| `SecaoAnimal.tsx` | 45 | 10 |
| `SecaoClinica.tsx` | 32 | 7 |
| `SecaoServico.tsx` | 122 | 18 |
| `ModalCadastroTutor.tsx` | 277 | 19 |
| `ModalCadastroAnimal.tsx` | 258 | 20 |

(Linhas não vazias.)

| Critério | Status | Evidência |
| --- | --- | --- |
| NC-01 | aprovado localmente | Script compara linha a linha (sem indentação): as 855 linhas não vazias dos seis blocos aparecem iguais e na mesma ordem nos componentes. O corpo restante da janela, a partir de `export default function NovoAgendamentoModal`, tem as mesmas 3.876 linhas do original, descontados os seis usos novos. |
| NC-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` com código 0. Tipos dos props vindos do TypeScript (por exemplo `Dispatch<SetStateAction<NovoTutorForm>>`, `MutableRefObject<string>`); o único `any` é `servicos: any[]`, que já era o tipo do estado na janela. `tsc --noUnusedLocals` em `app/agenda` só aponta nomes já sem uso antes (`sugestaoProximidade` na janela, `cancelarAgendamento` em `page.tsx`). Nenhum caminho absoluto. |
| NC-03 | aprovado localmente | `npx vitest run`: 193 arquivos e 3.298 testes aprovados, entre eles os que renderizam a janela. Nenhum teste alterado. |
| NC-04 | aprovado localmente | `next build` conclui nas duas versões. `/agenda` passa de 61,2 kB para 63,1 kB: os nomes dos props (chaves de objeto) não são encurtados na minificação. |
| NC-05 | aprovado | Merge em `stage` (`068ffe1`); deploy concluído (run 51866142274, canary `release=068ffe17` PASSED). Em 26/12, build do `stage` atual e build da versão anterior ao merge (`ccd2535`), contra a API do Stage com uma chave de API, só leitura, com o mesmo roteiro de 18 estados: agenda, janela aberta, cadastro rápido de tutor (abrir e fechar), cadastro rápido de animal (abrir e fechar, antes e depois de escolher o tutor, com a gestão de raças aberta), lista e escolha de tutor, animal e clínica, serviço, período, assistente, horário manual de admin e atendimento domiciliar. Texto das janelas, campos, seletores e chamadas à API idênticos. Dezesseis capturas iguais pixel a pixel; duas diferem em 6×7 pixels no canto arredondado da janela (suavização da borda), sem diferença visível. Nenhuma escrita chegou ao repassador. Como a chave não usa `/auth/session`, o repassador local monta essa resposta a partir de `/auth/me`, igual nas duas versões. |
