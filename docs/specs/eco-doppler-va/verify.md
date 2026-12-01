# Verificação

Validação local concluída em 01/12/2026. Stage/produção e reimportação do exame real não executados. O Safari foi consultado somente para leitura: os campos da VSVE estavam vazios e o rascunho foi preservado.

| Critério | Estado | Evidência |
|---|---|---|
| CA-001 | aprovado | `test_eco_study_extraction_service.py`: texto PDF/OCR, decimais ponto/vírgula e PDF sintético; 4,06 e 66,96 com origem preservada |
| CA-002 | aprovado | `EcoStudyImportUploader.test.tsx`: padrão aórtico, escolha VSVE e aplicação explícita |
| CA-003 | aprovado | Testes de colisão por medida/candidato conflitante, conflito preservado, ausência de duplicação, fonte original e prévia com 66,96 |
| CA-004 | aprovado | Testes de aplicação/reset e reimportação; uso compartilhado confirmado nos editores novo/editar |
| CA-005 | aprovado | Rótulo LVOT/VA ambíguo permanece sem destino; PG máx não cria diâmetro aórtico; versão do extrator 10 |

## Comandos e resultados

- Backend: `python -m unittest discover -s backend/tests -p test_eco_study_extraction_service.py`: 37 testes; `test_eco_study_import_jobs.py`: 4 testes. Python do ambiente local existente; dados sintéticos, sem base clínica real.
- Frontend: `npm test`: 177 arquivos, 3.232 testes Vitest e 23 testes Node aprovados. Inclui 32 testes focados de importação/fluxos Doppler.
- `tsc --noEmit`, ESLint dos arquivos alterados e `npm run build` aprovados (build inclui lint/tipos).
- `git diff --check` aprovado. `evaluate_guardrail` do script oficial aplicado aos caminhos modificados e novos, sem commit: aprovado para `eco-doppler-va`.
- Sem teste manual completo de upload/autenticação: não foi reenviado exame real nem alterado o rascunho aberto. Testes de componente e PDF sintético comprovam o contrato local, não a instalação em produção.

## Publicação autorizada — 01/12/2026

Usuário autorizou Stage, validação e posterior produção, preservando o laudo aberto. A candidata parte da produção atual mais os nove caminhos desta correção. Os 40 caminhos paralelos do Stage estão preservados no snapshot `5c9205c1a5e69ac7ad8168554d6b52396f05f674` e serão restaurados por PR separado após a promoção. Nenhum arquivo do editor de rascunho, schema ou migração faz parte da entrega. Provas operacionais ficam em diretório privado local, sem dados de paciente no repositório.
