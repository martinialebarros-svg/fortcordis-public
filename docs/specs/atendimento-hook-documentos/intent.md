# Intenção

Terceira etapa da divisão de `frontend/app/atendimento/page.tsx`. A etapa 2
(`atendimento-hook-adendos`, PR #138) separou os adendos em um hook e
estabeleceu o método. Esta etapa aplica o mesmo método aos **documentos
clínicos** do atendimento (pareceres, atestados, declarações) e aos
**modelos de documento** (templates).

## Por que documentos antes de receitas

O plano da etapa 2 listava receitas e prescrição em seguida. Medindo o
acoplamento com o compilador do TypeScript:

| Área | Declarações | Linhas | Dependências externas |
| --- | --- | --- | --- |
| Receitas e prescrição | 64 | 1.307 | 31 |
| Exames e anexos | 54 | 887 | 38 |
| Documentos clínicos | 30 | 287 | 12 |

Documentos é a próxima área mais isolada. Receitas fica para depois e
provavelmente em mais de um PR.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O filtro "documentação incompleta" da lista, que é da lista de atendimentos.

## Risco

Baixo. O código é movido literalmente; a página desestrutura do hook os mesmos
nomes que usava.
