# Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-01 | Os caminhos Python originais continuam exportando os nomes e as assinaturas das funções e classes existentes. Os consumidores respeitam as substituições de colaboradores usadas no código original, inclusive quando dois domínios compartilham o serviço. |
| CA-02 | O documento OpenAPI da aplicação e a sequência de métodos, caminhos e identificadores das rotas são idênticos aos de `stage`. Um teste fixa os métodos e caminhos das 83 rotas dos dois pacotes, em ordem. |
| CA-03 | Os pacotes têm inicializadores explícitos. Cada definição tem um único módulo responsável e os módulos irmãos podem ser carregados sem depender da ordem de importação pelo consumidor. |
| CA-04 | A suíte do backend passa com os novos pacotes antes e depois da retirada dos arquivos originais. A suíte original de `stage` também passa, sem alterações nos testes, contra o backend refatorado. |
