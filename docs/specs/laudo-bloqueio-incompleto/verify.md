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

## Homologação instalada e promoção

Stage `c488840683d359ce76174f9bef1037ab954eedd8`, workflow [47117143664](https://github.com/martinialebarros-svg/fortcordis-public/actions/runs/47117143664), concluído com sucesso: suíte geral de 2.813 testes (147 condicionais ignorados), suites adicionais em PostgreSQL, lint/build, health/readiness, canário autenticado (5/5; p95 356,25 ms) e ensaio de backup/restauração. O servidor confirmou o HEAD exato; Nginx foi preservado (HTTP/2 desabilitado para esta instalação).

A promoção protegida PR #91 gerou main `fbd6031140c6dec91808269b0c63f2280f2b0113`, com árvore idêntica à homologada. A instalação em produção é acompanhada no workflow 47120589792. A árvore integrada desta restauração preserva os trabalhos paralelos e inclui main na ancestralidade. Os resultados finais de produção e da restauração são consolidados nas PRs #91 e de restauração, sem novos commits de código após os testes.

## Backport da sincronização do teste

O hotfix PR #95, main `6c1ae729d0d775876c44580ded125daf2339f8ff`, passou no CI completo e foi preparado para desbloquear a publicação. Este backport preserva a versão ampliada do teste em Stage e troca somente a asserção imediata da consulta por `await waitFor`, com os mesmos argumentos. O código da aplicação e os trabalhos paralelos permanecem intactos; main é incluído na ancestralidade. A instalação é acompanhada pelos workflows e o resultado consolidado nas PRs de publicação/backport.
