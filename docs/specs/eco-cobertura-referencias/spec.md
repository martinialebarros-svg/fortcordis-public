# Especificação

## Contrato

- RF-001: inventariar os parâmetros disponíveis e distinguir ausência de evidência, falta de integração, método pendente e população incompatível.
- RF-002: acrescentar comparadores com fonte primária, DOI, unidade, estatística, técnica e população; calcular limites somente quando a publicação fornece modelo validado e domínio adequado.
- RF-003: revisar elegibilidade por espécie, idade e peso por estudo; mudança de paciente ou de contexto invalida a aplicação anterior sem apagar medidas ou catálogo.
- RF-004: médias e dispersões são consulta descritiva neutra. Cores indicam apenas posição dentro/acima/abaixo de intervalo individual aplicável. Ausência de evidência mantém explicação explícita.
- RF-005: técnica não é inferida do valor; confirmações são persistidas por exame e excluídas das linhas quantitativas e da geração automática de diagnósticos.
- RF-006: comparação, prévia e PDF usam a mesma população e fonte, sem dependência da existência de uma linha no catálogo por peso. Preservar a especificidade dos intervalos pediátricos já adotados.
- RF-007: preservar exclusão de unidades ambíguas, ondas fundidas e índices não interpretáveis; não reutilizar referência de uma aquisição em outra.

## Aceitação

| Critério | Resultado esperado |
| --- | --- |
| CA-001 | Matriz de cobertura com fontes e exclusões justificadas |
| CA-002 | Novos valores conferidos nas tabelas primárias e corretamente identificados como descritivos ou intervalos |
| CA-003 | Casos juvenis, adultos, idosos, idade/peso ausentes e fora do domínio respeitam a população de cada fonte |
| CA-004 | Métodos novos persistem; troca de contexto remove a referência incompatível; catálogo original preservado |
| CA-005 | UI e PDF apresentam referências e fontes consistentes, sem classificação automática de médias/DP |
| CA-006 | Testes clínicos focados, verificações do projeto e inspeção visual sintética aprovados |
| CA-007 | Preparação operacional: candidato isolado, conteúdo paralelo recuperável e critérios remotos definidos antes da promoção |

## Encerramento operacional

A entrega só termina após Stage → main, conferência do SHA instalado, checks terminais, canário autenticado e restauração explícita de Stage. Essa execução posterior à aceitação do código deve ser registrada na evidência de release; não é antecipada pela aprovação local dos critérios acima.
