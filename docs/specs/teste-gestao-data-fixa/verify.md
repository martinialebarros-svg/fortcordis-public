# Verificação

| Critério | Status | Evidência |
| --- | --- | --- |
| GD-01 | aprovado | Em 1º de janeiro de 2027 (UTC), antes da correção, `npx vitest run app/gestao/page.test.tsx` deu 1 falha e 11 aprovados, tanto em UTC quanto com `TZ=America/Fortaleza`. É a mesma falha do `quality-gate` do deploy da `stage` no merge do #282. Depois da correção, no mesmo dia, passaram os 12. |
| GD-02 | aprovado | O recorte original usa `operationalTodayDateInput()` como data final, e `1999-12-31` é anterior a qualquer data em que o teste roda. |
| GD-03 | aprovado | O diff tem uma linha em `frontend/app/gestao/page.test.tsx` e os documentos desta pasta. `eslint` não aponta nada no arquivo. |
