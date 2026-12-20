# Implementação

1. Aplicar a migração 20261120_114 antes do código da API. As duas chaves opcionais referenciam portal_partner_profiles.
2. Integrar os seletores à consulta e à serialização do prontuário, reutilizando cadastro rápido e busca.
3. Usar o seletor compartilhado e os registros de autorização e aviso existentes. Conferir casos de teste em verify.md.
4. Em caso de reversão, restaurar a versão anterior da aplicação mantendo as colunas opcionais. Revisar autorizações concedidas separadamente.
