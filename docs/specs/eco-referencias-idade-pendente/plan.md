# Plano

1. Reproduzir com formulário e comparação reais usando nascimento parcial e dados fictícios.
2. Acrescentar erro acessível no nascimento e aviso de idade ausente/ambígua na comparação, com callback de navegação nas duas páginas.
3. Testar transição de nascimento inválido para idade explícita e retorno a contexto ambíguo; executar regressões clínicas frontend e verificações do projeto.
4. Publicação autorizada em 12/12/2026: preservar snapshot integrado de Stage; criar candidata isolada com árvore de produção mais este ajuste; validar; integrar por PR para Stage, homologar, promover por PR direto Stage → main e restaurar o snapshot integrado por PR para Stage. Registrar SHAs instalados, checks terminais, canário autenticado, domínios/bundles e preservação de runtime/configuração.

Rollback: reverter somente os componentes, callbacks e artefatos desta alteração; nenhuma migração, persistência ou configuração é modificada.
