# Mapa de verificacao do Fort Cordis

Este diretorio e a fonte da verificacao do que a equipe ve no sistema. Leia o indice e depois o arquivo da funcao. Nao marque um caminho como verificado se ele foi pulado.

## Baseline preconditions

- `python verification/fortcordis_verify.py launch` sobe a API em `127.0.0.1` com SQLite em `verification/.run/<id>/`.
- O usuario semeado e `verificacao@fortcordis.invalid`, papel admin, senha so desse banco.
- Existem duas clinicas sinteticas (Fortaleza e Maracanau), o tutor Tutor Verificacao, o pet Pet Verificacao e o servico Ecocardiograma.
- Fortaleza cobra 280 no horario comercial; Maracanau cobra 350. Nao ha chave do Google.
- `python verification/fortcordis_verify.py doctor` precisa passar antes de dirigir.
- Nao dirija uma instancia que este launch nao criou. Nao use stage, producao nem `app.fortcordis.com.br`.

## Driving conventions

- Comece do banco recem-semeado.
- Na tela, use `#email`, `#password`, o botao Entrar e o link Agenda. O rotulo Senha tambem envolve o botao de mostrar a senha.
- No HTTP, mande o formulario de login e, nas escritas seguintes, o cookie de sessao com o cabecalho `x-csrf-token`.
- Trate cada comando abaixo como literal.
- A prova fica em `verification/evidence/<id>/`. A limpeza nao apaga essa pasta.

## Proof and skip reporting

- Registre a acao e o estado que ela produziu.
- A prova de tela inclui o PNG com a marca Fort Cordis e o JSON do passo.
- A prova HTTP inclui status, ids e valores no `jornada.json`.
- Se um caminho nao puder ser executado, registre o comando tentado e a condicao que faltou. Nao troque por outro caminho e chame de verificado.

## Features

- [Entrar no sistema](./login.md) cobre senha errada, login e chegada ao painel.
- [Agendamento](./agendamento.md) cobre criar, ver de novo e recusar domingo.
- [Ordem de servico](./ordem-servico.md) cobre a OS gerada ao marcar o atendimento como realizado.
- [Baixa](./baixa.md) cobre receber o valor da OS e manter a outra em aberto.
- [Precos por regiao](./precos.md) cobre Fortaleza, regiao metropolitana e o valor que entra na OS.
