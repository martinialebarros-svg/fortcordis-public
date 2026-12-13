# Especificação

O gate passa a reconhecer como coluna de status, além de `Status`, a coluna
`Estado`, comparando os nomes sem acento e sem diferença de maiúsculas.

## Critérios de aceitação

| ID | Contrato verificável | Status |
| --- | --- | --- |
| PG-01 | Uma tabela `Critério / Estado / Evidência` com uma linha `pendente` gera uma pendência. | ver verify.md |
| PG-02 | Uma tabela `Etapa / Resultado` com `pendente` continua sem gerar pendência. | ver verify.md |
| PG-03 | Os testes existentes do gate passam sem alteração. | ver verify.md |
| PG-04 | Rodado sobre o diff da promoção #112 (`ed05cd0..336384f`), o gate reprova e aponta a pendência do eco felino. | ver verify.md |
| PG-05 | Em todos os `verify.md` do repositório, a única pendência nova revelada é a CA-006 do eco felino, sem alarme falso em pendências históricas. | ver verify.md |
