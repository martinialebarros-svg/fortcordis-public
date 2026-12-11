# Especificação — diagnóstico da VPS sem credenciais

- CA-001. A seção de variáveis exibe apenas `definida` ou `NÃO DEFINIDO`
  para `DATABASE_URL` e `SECRET_KEY`. Nenhum trecho dos valores é impresso.
- CA-002. O tipo de banco é derivado só do esquema da URL
  (`PostgreSQL`, `SQLite`, `não reconhecido`), sem imprimir a URL.
- CA-003. Falhas de conexão, de listagem de tabelas e de contagem exibem
  apenas uma frase fixa e a categoria da exceção (ex.: `OperationalError`), sem
  host, usuário, nome do banco, caminho do arquivo, SQL ou parâmetros.
- CA-004. Com PostgreSQL inacessível e credenciais marcadoras, a saída
  (stdout e stderr) não contém senha, usuário, host, nome do banco, URL nem
  qualquer trecho da `SECRET_KEY`.
- CA-005. Com SQLite acessível, o diagnóstico continua informando conexão
  estabelecida e tipo SQLite, sem revelar o caminho do arquivo.
- CA-006. As demais seções (tabelas esperadas, contagens, diretórios,
  permissões, resumo e código de saída) mantêm o comportamento anterior.
