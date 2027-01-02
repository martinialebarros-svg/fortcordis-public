# Verificação

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-001 | atendido | `backend/tests/test_receituario_controle_especial.py` gera o PDF e confere as duas vias, comprador, fornecedor, paciente, tutor e item. A amostra em `/opt/cursor/artifacts/receituario_controle_especial_amostra.pdf` tem 2 páginas A4, uma por via. |
| CA-002 | atendido | O mesmo teste cobre tutor sem endereço e quantidade por extenso em branco. Campos sem cadastro saem com linha rotulada. |
| CA-003 | atendido | O teste de API usa nome do usuário, CRMV de `configuracoes_usuario` e endereço da empresa em `configuracoes`. |
| CA-004 | atendido | O teste de assinatura em imagem encontra a figura no PDF. O gerador limita a imagem a 50 mm × 25 mm e torna transparente o fundo branco. |
| CA-005 | atendido | A rota da receita complementar imprime só os itens dela. |
| CA-006 | atendido | `GET .../prescricao/pdf` continua devolvendo `RECEITA VETERINARIA`, sem o título do receituário especial. |
| CA-007 | atendido | Receita sem itens devolve 404. |
| CA-008 | atendido | `AtendimentoPrescricaoAside.test.tsx` clica em **Receituário especial** e confere a chamada `controle_especial`. |
| CA-009 | atendido | O PDF traz a validade de 10 dias da RDC 471/2021 e os prazos de 30/180 dias. |
| CA-010 | atendido | O pacote `atendimento` exporta os dois handlers. `ROTAS_ATENDIMENTO` inclui as duas rotas de controle especial depois do PDF da receita comum. |
| CA-011 | atendido | A prescrição imprime `USO ORAL`, o medicamento com a concentração, a posologia por extenso e as advertências, sem os rótulos `Concentração:` e `Posologia:`. O teste do PDF continua com 2 páginas. |

O merge do [PR #280](https://github.com/martinialebarros-svg/fortcordis-public/pull/280) em `stage` (`f5c5692`) passou no CI do PR. O deploy no Stage [52975368160](https://github.com/martinialebarros-svg/fortcordis-public/actions/runs/52975368160) reprovou o quality-gate: `test_contrato_pacotes_agenda_atendimento.py` não achou os handlers no pacote público e a ordem das rotas divergiu. A instalação no Stage não ocorreu.

Testes locais: 7 testes novos do receituário, 373 testes `test_atendimento*.py`, Vitest (194 arquivos, 3331 testes), `node --test` com Node 20, `tsc --noEmit` e `next build`.