# Especificação

## Estrutura resultante

- **`app/services/assistente_ia_consultas_agenda.py`** (novo) contém, com o
  texto original:
  - `localizar_agendamentos` e `verificar_disponibilidade`;
  - `consultar_clinica_360` e `comparar_clinicas_360`;
  - `_agenda_configuration_rules`, `_agenda_day_window` e
    `consultar_funcionamento_agenda`;
  - `listar_bloqueios_agenda`.

  Os nomes da base que ele usa vêm de `assistente_ia_tool_base`. Começa com
  `from __future__ import annotations`, como o original.
- **`app/services/assistente_ia_tools.py`** deixa de definir esses nomes e
  passa a importá-los do módulo novo.
  - Saem os imports que ficaram sem uso: `date`, `time`, `func`,
    `DEFAULT_AGENDA_SEMANAL`, `carregar_agenda_excecoes`,
    `carregar_agenda_feriados`, `carregar_agenda_semanal`,
    `obter_excecao_data`, `obter_feriado`, `Configuracao`,
    `AgendaPreferencia`, `clinic_360_profile` e `compare_clinics_360`.
    Nenhum teste e nenhum outro módulo os buscava em `assistente_ia_tools`.
  - `modelos` continua importado, com `# noqa: F401`, porque um teste usa
    `assistente_ia_tools.modelos`.
  - Fora isso, o arquivo não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| IC3-01 | Cada um dos 8 nomes aparece uma vez em `assistente_ia_consultas_agenda.py`, com o texto original, e não é mais definido em `assistente_ia_tools.py`. Fora os imports, o resto de `assistente_ia_tools.py` fica idêntico. |
| IC3-02 | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, as únicas novidades são reexportações intencionais. `python -c "import app.main"` carrega sem erro. |
| IC3-03 | Com as mesmas variáveis do CI, a suíte `pytest` do backend dá o mesmo resultado na `stage` e com a mudança: os mesmos números de aprovados e pulados, nenhum erro e nenhum teste alterado. |
| IC3-04 | `assistente_ia_tools.<nome>` continua existindo para os 8 nomes e é o mesmo objeto do módulo novo. `whatsapp_bot_tools`, `assistente_ia_service` e `assistente_ia_autonomy` carregam sem erro. |
| IC3-05 | Depois do deploy no Stage, as leituras da API do assistente devolvem o mesmo conteúdo de antes do deploy. Só pode mudar o `generated_at` de `resumo-executivo`. |
