# Plano

1. Medir, com o verificador de tipos do TypeScript, o que cada bloco usa da
   janela: os nomes declarados dentro do componente viram props, com o tipo
   inferido no ponto de uso.
2. Gerar os componentes `SecaoTutor`, `SecaoAnimal`, `SecaoClinica`,
   `SecaoServico`, `ModalCadastroTutor` e `ModalCadastroAnimal`. O corpo de
   cada um é o bloco original dentro de um fragmento. Os imports vêm da
   janela, e os que sobram são removidos pelo `organizeImports` do
   TypeScript.
3. Trocar os blocos na janela pelo uso dos componentes. As condições
   `modalTutorAberto && (...)` e `modalAnimalAberto && (...)` ficam na
   janela.
4. Conferir linha a linha, rodar tipos, lint, testes e build.
5. Stage: conferência depois do merge (NC-05), comparando a versão anterior
   com a nova no mesmo roteiro.

Fora desta etapa: a seção Data e Hora e o assistente (54 dependências), que
pedem outra abordagem.
