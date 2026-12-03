# Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-01 | Os caminhos Python originais continuam exportando os nomes e as assinaturas das funções e classes existentes. |
| CA-02 | O documento OpenAPI da aplicação e a sequência de métodos, caminhos e identificadores das rotas são idênticos aos de `stage`. |
| CA-03 | Os pacotes têm inicializadores explícitos. Cada definição tem um único módulo responsável e os módulos irmãos podem ser importados sem ciclos. |
| CA-04 | A suíte do backend passa com os novos pacotes antes e depois da retirada dos arquivos originais. |
