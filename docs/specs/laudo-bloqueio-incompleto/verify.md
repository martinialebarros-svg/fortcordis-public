# Verificação

Base de implementação: stage, commit 271da5b9eb5414118eb6872a95b33d10d56ba567. Arquivos obtidos da versão pública atual; trabalho isolado em worktree.

| ID | Status | Evidência |
| --- | --- | --- |
| CA-001 | verificado | 8 testes unitários da política, incluindo cada grupo ausente e conclusão vazia. |
| CA-002 | verificado | Testes de placeholders, invisíveis, conteúdo fora da seção e limitação técnica. |
| CA-003 | verificado | 9 testes de guardas de emissão, incluindo cache antigo, token externo, ausência de publicação e ausência de envio. Regressões de portal/WhatsApp aprovadas. |
| CA-004 | verificado | Laudo completo enfileira PDF; ECG, pressão e ultrassom mantêm os fluxos existentes nos testes. |
| CA-005 | verificado | Frontend CI 47111590635 aprovado: TypeScript completo, 3.235 testes Vitest em 178 arquivos e 23 testes Node, incluindo os três cenários novos de download. |
| CA-006 | verificado | Prévia com marca de rascunho e salvamento incompletos aceitos; PDF oficial bloqueado via HTTP. Regressões de editor/rascunhos aprovadas. |

Não houve envio de mensagens ou alteração de laudos de pacientes durante a validação.

Comandos: `FORTCORDIS_PROCESS_ROLE=api python -m unittest discover -s backend/tests -p "test_laudo*.py"` e suítes `test_portal*.py`, `test_echo_pdf_preview.py`, `test_echo_existing_editor.py`. A execução local usou as versões disponíveis das dependências já instaladas e nenhum serviço real. O processo API evita iniciar os trabalhadores de fundo durante os testes HTTP.

Resultado final local: 327 testes de backend aprovados em 42,951 s. O teste HTTP de prévia comprova que conteúdo incompleto pode ser salvo e visualizado como rascunho, enquanto o PDF oficial retorna 422. Três cenários do download no frontend aprovados em execução independente sobre o código transpilado.

## Publicação isolada

Base de produção: `9990ef858ce687058c7c96844f5551f84c810ae1`. Base de Stage: `271da5b9eb5414118eb6872a95b33d10d56ba567`. A candidata parte da árvore de produção e contém somente os 25 caminhos desta correção; os dois arquivos que diferem em Stage foram portados para a base de produção. Os 17 testes novos da política/rotas também passaram com o backend portado.

Snapshot integrado de Stage com a correção: `1bc5d7f0225f6d4eb2d17dddbac9ffbc4c6268e4`, preservado na branch `codex/laudo-bloqueio-restore-stage`. Após a promoção protegida Stage→main, restaurar essa árvore em Stage, mantendo main na ancestralidade. Não promover os trabalhos paralelos. Instalação e restauração ainda precisam ser verificadas pelos workflows; testes não comprovam instalação.

Revisão adicional do portal: o bloqueio de completude alcança clínica, parceiro e tutor, inclusive tokens antigos. A suspensão manual para laudos completos mantém a regra anterior. Os 27 testes focais de guardas e portal (fundação e HTTP), incluindo os três destinatários antes da marcação de visualização/entrega dos bytes, passaram em 03/12/2026.

A primeira execução geral de Stage bloqueou a instalação em 2.813 testes (61 subcasos com dados fictícios incompletos em dois arquivos). As fixtures de `test_echo_outflow_roundtrip.py` e `test_pdf_laudo_low_weight.py` foram completadas, preservando as verificações de medidas, precisão, peso, idade e origem de aquisição. Os 32 testes dos dois módulos passaram localmente após o ajuste. Nova execução geral obrigatória antes de instalar.

## Sincronização do teste de referência

Duas execuções independentes sobre a árvore homologada (Frontend CI 47120589842 e quality-gate 47120589792) falharam na mesma asserção imediata de `buscarReferencia`, com parâmetros de espécie diferentes e zero chamadas naquele instante. A asserção passa a usar o `waitFor` já utilizado no arquivo, aguardando exatamente os mesmos argumentos. Nenhuma verificação clínica ou de ausência de escrita é removida. A correção afeta somente teste e documentação; o código da aplicação permanece idêntico ao homologado. Exigir CI completo antes de mesclar e backport imediato para Stage.
