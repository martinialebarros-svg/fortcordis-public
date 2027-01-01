# Intenção

Os avisos do sistema usam `alert()`, a janela do navegador que trava a tela até
a pessoa clicar em OK. Em Configurações isso acontece em 34 pontos, inclusive a
cada salvamento bem-sucedido.

## Resultado desejado

Os avisos aparecem no topo da tela, somem sozinhos, distinguem sucesso, atenção
e erro pela cor e pelo ícone, e não interrompem o trabalho. Configurações é a
primeira tela; as demais podem adotar o mesmo módulo depois.

## Fora do escopo

- Os `alert()` das outras telas e do menu lateral.
- As três confirmações (`confirm()`) de Configurações.
- O texto das mensagens, a API e o backend.
- O Fortinho, que continua igual na Agenda.
