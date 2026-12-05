# Plano de extração

1. Ler integralmente os dois arquivos de endpoints de `stage` e identificar definições, referências globais, imports, decoradores e consumidores. Em atendimento são 162 funções. Em agenda são 155 funções e sete classes de payload.
2. Registrar o OpenAPI, a ordem de roteamento e as assinaturas da base. Executar a suíte no código original em uma worktree independente.
3. Agrupar as definições pelo domínio e resolver as dependências antes de registrá-las no roteador. Manter os contratos de entrada e os serviços já existentes.
4. Criar os pacotes ao lado dos monólitos. Verificar qual implementação foi importada, comparar os contratos e executar os testes com os pacotes ativos. Atualizar os consumidores e os alvos de mocks para os módulos responsáveis.
5. Remover os dois arquivos antigos após a validação e repetir as verificações. A reversão do commit restaura a estrutura anterior.

## Promoção isolada

6. Preservar a árvore integrada de Stage em uma branch remota antes da homologação isolada. A candidata mantém a ancestralidade de Stage e aplica à árvore de produção somente o diff da modularização e o workflow de TLS exigido pelos testes.
7. Comparar o OpenAPI, os imports públicos e os objetos Git com produção. Executar os testes da candidata e uma cópia intacta dos testes de produção em bancos descartáveis.
8. Homologar a candidata por PR para Stage, acompanhar o deploy e abrir o PR de promoção Stage→main com o resultado e o escopo. A decisão de integrar esse PR ocorre após a revisão da versão concreta.
9. Após a promoção, recompor os trabalhos paralelos a partir de `preserve/stage-antes-promocao-modularizacao-20261205`, incorporando a ancestralidade de main e validando a restauração.
