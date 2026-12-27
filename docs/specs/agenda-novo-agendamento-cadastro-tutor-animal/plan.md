# Plano

1. Listar com o TypeScript os nomes de fora que as quatro funções usam: 27 da
   janela e 11 imports.
2. Mover por script o texto das quatro funções para
   `useAcoesCadastroTutorAnimal.ts`, com uma entrada tipada para cada nome.
   Trocar o trecho na janela pela chamada do hook e retirar os imports que
   ficaram sem uso.
3. Verificar:
   - comparação por script do texto movido e do que sobrou na janela;
   - `tsc`, lint, Vitest completo e `next build`.
4. Conferir na tela, nas duas versões e contra a API do Stage só leitura:
   - o roteiro de 18 estados das etapas anteriores;
   - um roteiro novo do cadastro rápido.

   **O roteiro novo:**
   - abre o cadastro de tutor vazio e tenta salvar sem nome;
   - cria o tutor;
   - abre o cadastro de animal, tenta salvar sem nome e cria o animal;
   - escolhe uma clínica e abre o tutor criado;
   - numa janela nova, escolhe um tutor do Stage, abre o cadastro preenchido e
     tenta salvar.

   **Sem gravar nada no Stage:**
   - para os dois cadastros novos (`POST /tutores` e `POST /pacientes`), o
     navegador do teste responde localmente;
   - a gravação do tutor existente (`PUT /tutores/{id}`) é bloqueada, como
     todas as outras gravações.

   Repetir a conferência depois do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
