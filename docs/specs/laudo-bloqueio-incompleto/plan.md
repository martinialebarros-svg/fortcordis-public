# Plano

1. Extrair política de completude reutilizando o parser qualitativo do PDF.
2. Aplicar a política antes dos efeitos de emissão/liberação/envio e na entrega de arquivos em cache e no portal.
3. Exibir pendências no laudo salvo e manter a mensagem de validação no download.
4. Testar política, rotas sem efeitos em caso de recusa, dados de testes dos fluxos existentes e frontend.
5. Entregar por PR para stage; promoção para main somente após os gates do repositório e verificação em homologação.

## Rollback

Reverter o commit da feature. Não há migração nem alteração dos laudos existentes. A validação apenas controla emissão e acesso aos arquivos.
