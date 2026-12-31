# Intenção

`GET /api/v1/laudos/{laudo_id}/portal/equipe` (`sugerir_equipe_laudo`) responde
**500** quando o laudo não tem exame vinculado. No Stage, 27 dos 36 laudos caem
nesse caso. O diálogo "Avisar por WhatsApp"
(`frontend/app/laudos/components/AvisoWhatsAppDialog.tsx`) chama essa rota ao
abrir.

## Causa

O defeito veio no commit `7539688` (2026-12-20, `equipe-cirurgica`). Os dois
guardas da função atribuíam `membros = []` mas não retornavam. A execução
seguia e `exame.id` estourava com `AttributeError` quando `exame` era `None`. O
guarda de status também não tinha efeito: um laudo ainda não liberado, com
exame, recebia sugestões de equipe. Os dois guardas existem desde o commit que
criou a rota, e a spec de `equipe-cirurgica` diz que o GET de equipe "usa o
exame vinculado ao laudo". Então o que se queria era `return []` nos dois.

## Fora do escopo

- Qualquer mudança no frontend: o diálogo já trata lista vazia, como no laudo
  sem agendamento.
- O resto da lógica de equipe, liberação e envio.

## Risco

Baixo. Afeta só os dois caminhos que hoje respondem 500 ou sugerem equipe para
laudo não liberado.
