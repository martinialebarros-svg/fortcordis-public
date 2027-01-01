# Intenção

O médico volante atende em clínicas parceiras. No assistente de **Novo agendamento**, as ofertas de horário precisam preencher o vão da rota do dia antes de sugerir horários distantes.

No exemplo de 29/12/2026, a Vet World tinha Eco + Eletro às 12:00, com término por volta de 12:45. Um novo atendimento na Casa Pet foi marcado às 14:15. O sistema deveria ter oferecido primeiro os encaixes entre 12:45 e 14:15, logo após o atendimento da Vet World.

## Objetivo

Reordenar as sugestões já permitidas pelas regras atuais:
1. encaixes que começam quando um atendimento existente termina, ou terminam quando outro começa, na mesma clínica;
2. o mesmo critério para clínicas da mesma região ou rota;
3. o restante por data e hora.

## Fora do escopo

- Alterar disponibilidade, duração, janela, agenda fechada, deslocamento ou primeira saída.
- Oferecer horário que as regras atuais recusariam.
- Mudar o layout do assistente.

## Risco

Médio na ordem das ofertas; baixo na viabilidade, porque o conjunto de horários permanece o mesmo. Dia sem atendimento conserva a ordenação atual por score.
