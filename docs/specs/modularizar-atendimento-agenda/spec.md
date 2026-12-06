# Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-01 | Os caminhos Python originais continuam exportando os nomes e as assinaturas das funções e classes existentes. Os consumidores respeitam as substituições de colaboradores usadas no código original, inclusive quando dois domínios compartilham o serviço. |
| CA-02 | O documento OpenAPI da aplicação e a sequência de métodos, caminhos e identificadores das rotas são idênticos aos da base comparada, identificada no registro de verificação. Um teste fixa os métodos e caminhos das 83 rotas dos dois pacotes, em ordem. |
| CA-03 | Os pacotes têm inicializadores explícitos. Cada definição tem um único módulo responsável e os módulos irmãos podem ser carregados sem depender da ordem de importação pelo consumidor. |
| CA-04 | A suíte do backend passa com os novos pacotes antes e depois da retirada dos arquivos originais. A suíte original de `stage` também passa, sem alterações nos testes, contra o backend refatorado. |
| CA-05 | A candidata isolada parte da árvore de produção `6c1ae729d0d775876c44580ded125daf2339f8ff`, contém a modularização e o workflow de TLS exigido pelos testes existentes, e passa nas suítes da candidata e nos testes originais de produção. Os demais objetos Git coincidem com a base de produção. |
| CA-06 | A recomposição de Stage recupera os 41 caminhos paralelos preservados em `29d32e95f21def19b77be3cdf5a6f3f65c33a5aa`, conserva a ancestralidade de produção `5c69f1f32795fad79ad685c9429e059dae8c0105` e coincide com a árvore integrada preservada em todos os arquivos executáveis, testes, workflows e configurações. |
