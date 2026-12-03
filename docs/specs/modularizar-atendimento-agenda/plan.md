# Plano de extração

1. Ler integralmente os dois arquivos de endpoints de `stage` e identificar definições, referências globais, imports, decoradores e consumidores. Em atendimento são 162 funções. Em agenda são 155 funções e sete classes de payload.
2. Registrar o OpenAPI, a ordem de roteamento e as assinaturas da base. Executar a suíte no código original em uma worktree independente.
3. Agrupar as definições pelo domínio e resolver as dependências antes de registrá-las no roteador. Manter os contratos de entrada e os serviços já existentes.
4. Criar os pacotes ao lado dos monólitos. Verificar qual implementação foi importada, comparar os contratos e executar os testes com os pacotes ativos. Atualizar os consumidores e os alvos de mocks para os módulos responsáveis.
5. Remover os dois arquivos antigos após a validação e repetir as verificações. A reversão do commit restaura a estrutura anterior.
