# Especificação

- Em `frontend/app/gestao/page.test.tsx`, a data final do recorte diferente
  passa de `2027-01-01` para `1999-12-31`. Nada mais muda no teste.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| GD-01 | O teste passa em 1º de janeiro de 2027, dia em que falhava. Os 12 testes de `app/gestao/page.test.tsx` passam. |
| GD-02 | A data do recorte diferente não pode coincidir com a data de hoje, que é a data final do recorte original. |
| GD-03 | O diff muda só o teste e estes documentos; nenhum código da aplicação. |
