# Plano

1. Extrair política de completude reutilizando o parser qualitativo do PDF.
2. Aplicar a política antes dos efeitos de emissão/liberação/envio e na entrega de arquivos em cache e no portal.
3. Exibir pendências no laudo salvo e manter a mensagem de validação no download.
4. Testar política, rotas sem efeitos em caso de recusa, dados de testes dos fluxos existentes e frontend.
5. Entregar por PR para stage; promoção para main somente após os gates do repositório e verificação em homologação.

## Rollback

Reverter o commit da feature. Não há migração nem alteração dos laudos existentes. A validação apenas controla emissão e acesso aos arquivos.

## Entrega isolada

A homologação contém trabalhos paralelos fora de main. Instalar temporariamente em Stage uma candidata baseada em main com apenas os 25 caminhos desta correção, promover por PR Stage→main e restaurar em Stage o snapshot integrado `1bc5d7f0225f6d4eb2d17dddbac9ffbc4c6268e4`. Preservar Nginx e arquivos de runtime. A restauração deve incluir o main promovido na ancestralidade e ser conferida por árvore Git e workflow completo.
