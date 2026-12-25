# Especificação

| Critério | Descrição |
| --- | --- |
| NC-01 | Cada bloco movido aparece no componente novo com as mesmas linhas, na mesma ordem (só a indentação muda), dentro de um fragmento `<>...</>`, que não gera elemento na página. O resto de `NovoAgendamentoModal.tsx`, do início do componente ao fim, fica igual, exceto pelos seis blocos trocados por `<Componente prop={prop} />`. |
| NC-02 | Os props têm os tipos que o TypeScript infere na janela; nenhum `any` novo. `tsc --noEmit` e `eslint app/agenda --max-warnings=0` saem com código 0, e nenhum arquivo contém caminho absoluto. |
| NC-03 | Os testes do frontend passam sem alteração. |
| NC-04 | `next build` conclui. |
| NC-05 | Em Stage, depois do merge, a agenda e a janela de novo agendamento se comportam como antes, só leitura: seções Tutor, Animal, Clínica e Serviço, preferências, exceção administrativa, atendimento domiciliar e as janelas de cadastro rápido de tutor e de animal (abrir e cancelar). |
