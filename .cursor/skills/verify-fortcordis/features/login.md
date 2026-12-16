# Entrar no sistema

A equipe entra com email e senha na pagina inicial. Senha errada nao abre o sistema. Senha certa cai no painel, com o menu da agenda.

## Sub-features

- login-rejeita-senha-errada: senha incorreta responde 401 e nao cria sessao utilizavel.
- login: o usuario semeado entra e a sessao informa o papel admin.
- login-ui: a tela de entrada aceita o mesmo usuario e mostra o link Agenda.

## How to get to it (user POV)

- Abrir `http://127.0.0.1:<porta-do-next>/` no navegador. O formulario diz "Entrar no sistema".
- O mesmo formulario envia `POST /api/v1/auth/login` com `username` e `password`.

## Driving it with fortcordis-verify

Preconditions: `launch` e `doctor` passaram. Para a tela, `npm ci --prefix frontend` ja rodou e o Chrome esta instalado.

- Senha errada: `python verification/fortcordis_verify.py drive` recusa `senha-errada` com HTTP 401. A prova e o passo `login-rejeita-senha-errada` em `jornada.json`.
- Senha certa: o mesmo comando entra com `verificacao@fortcordis.invalid`. A prova e o passo `login` com `papeis` contendo `admin`.
- Tela: `python verification/fortcordis_verify.py ui` preenche `#email` e `#password`, clica no botao Entrar e espera a URL `/dashboard` com o link Agenda. A prova e `login-ui.json` e `login-ui.png`.

## Gotchas

- Em `127.0.0.1` a pagina inicial e o login da equipe. Nos dominios institucionais (fortcordis.com.br) a mesma rota e a pagina publica, sem esse formulario.
- O cookie de sessao so vale em HTTP local porque `APP_ENV=development`. Nao ligue este fluxo em `staging` ou `production`.
- A tela precisa do Next. O `drive` sozinho prova o login da API, nao o clique.
- O rotulo Senha envolve o campo e o botao Mostrar senha. Use `#email` e `#password`, nao o rotulo Senha.
