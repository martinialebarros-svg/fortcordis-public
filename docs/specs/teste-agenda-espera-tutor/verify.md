# Verificação

Base: `stage` em `2fd1b68`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | aprovado localmente | Cópia temporária do teste com um `MutationObserver` registrando o campo Tutor a cada mudança do DOM depois de "Zelda" aparecer: em 3 de 3 rodadas, o primeiro registro foi "tutor ausente" e os seguintes "tutor presente". A cópia foi apagada e não entra no diff. |
| CA-02 | aprovado localmente | 10 rodadas seguidas do arquivo, 3 de 3 testes aprovados em cada. Com 6 processos ocupando os 4 núcleos da máquina, mais 8 rodadas, todas aprovadas. Sob essa carga a versão anterior também passou 8 de 8: a falha não se reproduz localmente só com carga, por isso a janela foi comprovada pelo CA-01. |
| CA-03 | aprovado localmente | `npx vitest run` em `frontend/`: 193 arquivos, 3.330 testes aprovados. |
| CA-04 | aprovado localmente | `git diff --stat` fora de `docs/specs/` mostra só `frontend/app/agenda/NovoAgendamentoModal.paciente-busca-remota.test.tsx`, e só a asserção do tutor nesse caso mudou. |
