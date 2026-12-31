# Plano

1. Confirmar a causa lendo `NovoAgendamentoModal.tsx`: o tutor é preenchido
   num efeito que roda depois da renderização que mostra o animal.
2. Confirmar a janela com uma cópia temporária do teste que registra o estado
   do campo Tutor na primeira mudança do DOM em que "Zelda" aparece. Apagar a
   cópia depois.
3. Trocar a asserção síncrona do tutor por um `waitFor` que resolve o campo e
   o botão.
4. Rodar o arquivo várias vezes, também com a CPU sob carga, e a suíte do
   frontend uma vez.

## Rollback

Só muda um teste: basta reverter o merge.
