# Inventário anterior à extração

Cada linha identifica uma função ou classe de nível de módulo na base da refatoração. A coluna de dependências inclui as referências diretas a outras funções e classes definidas no mesmo arquivo original, inclusive as usadas como callbacks ou tipos de entrada. O número da linha abre a definição na revisão analisada.

O [mapa de módulos](modulos.md) descreve as responsabilidades, os imports entre os módulos de destino e as integrações com o restante da aplicação.

## Atendimento

162 funções e 0 classes. As definições aparecem por módulo de destino, na ordem em que ocorriam no arquivo original.

### adendos

Evoluções clínicas, tipos de adendo, anexos associados e registro pós-consulta. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/adendos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_normalizar_tipo_adendo` | [1867](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1867) | — |
| `_tipo_adendo` | [1880](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1880) | — |
| `_titulo_adendo` | [1884](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1884) | `_tipo_adendo` |
| `_serialize_adendo` | [1891](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1891) | `_tipo_adendo`, `_titulo_adendo`, `_to_iso` |
| `_carregar_adendo_do_atendimento` | [1914](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1914) | — |
| `listar_evolucoes` | [4665](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4665) | `_to_iso` |
| `criar_evolucao` | [4695](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4695) | `_status_atendimento_concluido`, `_to_iso` |
| `_carregar_adendos_serializados` | [4732](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4732) | `_serialize_adendo`, `_serialize_anexo` |
| `listar_adendos` | [4815](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4815) | `_carregar_adendos_serializados` |
| `criar_adendo` | [4828](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4828) | `_normalizar_tipo_adendo`, `_parse_datetime`, `_serialize_adendo`, `_status_atendimento_concluido`, `_titulo_adendo` |

### alertas

Consulta e manutenção de alertas clínicos do paciente. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/alertas.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `listar_alertas_paciente` | [5621](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5621) | `_to_iso` |
| `criar_alerta` | [5651](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5651) | — |
| `atualizar_alerta` | [5700](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5700) | — |
| `desativar_alerta` | [5759](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5759) | — |

### anexos

Listagem, upload, deduplicação, download e exclusão de anexos. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/anexos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_find_existing_upload_anexo_by_dedupe_key` | [1759](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1759) | — |
| `listar_anexos` | [5330](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5330) | `_serialize_anexo` |
| `criar_anexo` | [5345](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5345) | `_carregar_adendo_do_atendimento`, `_serialize_anexo` |
| `upload_anexo` | [5389](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5389) | `_carregar_adendo_do_atendimento`, `_find_existing_upload_anexo_by_dedupe_key`, `_registrar_upload_dedupe_metrica`, `_serialize_anexo`, `_status_exame_regressao_bloqueada` |
| `baixar_arquivo_anexo` | [5571](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5571) | — |
| `excluir_anexo` | [5587](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5587) | `_anexo_eh_pdf`, `_excluir_anexo_registro` |

### arquivos_anexos

Representação, verificação de PDF e remoção dos arquivos vinculados. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/arquivos_anexos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_excluir_anexo_registro` | [1074](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1074) | — |
| `_excluir_anexos_por_exame` | [1079](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1079) | `_excluir_anexo_registro` |
| `_excluir_anexos_por_atendimento` | [1085](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1085) | `_excluir_anexo_registro` |
| `_anexo_eh_pdf` | [1725](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1725) | — |
| `_serialize_anexo` | [1731](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1731) | `_to_iso` |

### catalogos

Catálogo de exames e painéis personalizados. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/catalogos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `listar_catalogo_exames_atendimento` | [2675](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2675) | — |
| `_normalizar_sinonimos_catalogo_exame` | [2691](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2691) | — |
| `_validar_nome_catalogo_exame_disponivel` | [2704](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2704) | — |
| `_aplicar_payload_catalogo_exame_customizado` | [2720](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2720) | `_normalizar_sinonimos_catalogo_exame` |
| `criar_catalogo_exame_customizado_atendimento` | [2748](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2748) | `_aplicar_payload_catalogo_exame_customizado`, `_validar_nome_catalogo_exame_disponivel` |
| `atualizar_catalogo_exame_customizado_atendimento` | [2768](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2768) | `_aplicar_payload_catalogo_exame_customizado`, `_validar_nome_catalogo_exame_disponivel` |
| `excluir_catalogo_exame_customizado_atendimento` | [2786](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2786) | — |
| `listar_paineis_customizados_atendimento` | [2803](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2803) | — |
| `criar_painel_customizado_atendimento` | [2818](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2818) | — |
| `atualizar_painel_customizado_atendimento` | [2851](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2851) | — |
| `excluir_painel_customizado_atendimento` | [2879](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2879) | — |

### conclusao

Normalização clínica, pendências documentais, vínculo com agendamento e garantias de integridade da conclusão. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/conclusao.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_normalizar_diagnostico` | [343](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L343) | — |
| `_normalizar_token_status_atendimento` | [369](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L369) | — |
| `_normalizar_status_atendimento` | [375](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L375) | `_normalizar_token_status_atendimento` |
| `_status_atendimento_concluido` | [387](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L387) | `_normalizar_token_status_atendimento` |
| `_tem_texto_clinico` | [391](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L391) | — |
| `_calcular_pendencias_documentacao` | [395](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L395) | `_tem_texto_clinico` |
| `_condicao_sql_documentacao_incompleta` | [431](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L431) | — |
| `_validar_primeira_conclusao_atendimento` | [453](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L453) | `_calcular_pendencias_documentacao`, `_status_atendimento_concluido` |
| `_auditar_conclusao_com_pendencias` | [510](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L510) | — |
| `_normalizar_tipo_horario_atendimento` | [534](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L534) | — |
| `_normalizar_origem_atendimento` | [544](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L544) | — |
| `_adquirir_lock_finalizacao` | [562](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L562) | — |
| `_buscar_os_ativa` | [585](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L585) | — |
| `_gerar_numero_os_finalizacao` | [597](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L597) | — |
| `_carregar_e_validar_agendamento_atendimento` | [621](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L621) | `_normalizar_origem_atendimento` |
| `_raise_atendimento_integrity_conflict` | [681](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L681) | — |
| `_commit_atendimento_com_guard` | [712](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L712) | `_raise_atendimento_integrity_conflict` |
| `_auditar_desvinculo_agendamento` | [3986](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3986) | — |

### consultas

Listagem, detalhe clínico, histórico de edições e contexto do agendamento. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/consultas.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_montar_detalhe_atendimento` | [2350](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2350) | `_carregar_adendos_serializados`, `_map_ajustes_por_exame`, `_map_ajustes_por_item`, `_map_exame`, `_map_prescricao_item`, `_montar_prescricao_dict`, `_resolver_peso_referencia`, `_serialize_anexo`, `_serialize_medicamento`, `_to_iso`, `_to_operational_iso` |
| `listar_atendimentos` | [2531](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2531) | `_calcular_pendencias_documentacao`, `_condicao_sql_documentacao_incompleta`, `_parse_datetime`, `_status_atendimento_concluido`, `_to_iso`, `_to_operational_iso` |
| `obter_historico_edicoes_atendimento` | [3014](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3014) | — |
| `obter_contexto_agendamento` | [3154](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3154) | `_to_operational_iso` |
| `obter_atendimento` | [3183](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3183) | `_montar_detalhe_atendimento` |

### datas

Conversão de datas clínicas, fuso operacional e formatação. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/datas.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_parse_datetime` | [729](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L729) | — |
| `_to_local_naive` | [745](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L745) | — |
| `_to_iso` | [751](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L751) | — |
| `_to_operational_iso` | [764](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L764) | `_to_iso` |
| `_formatar_data_hora` | [776](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L776) | `_parse_datetime` |
| `_formatar_data_curta` | [804](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L804) | `_parse_datetime` |

### documentos

Templates e documentos do atendimento, persistência e restauração. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/documentos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `listar_templates_documentos_atendimento` | [2954](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2954) | — |
| `criar_template_documento_atendimento` | [2969](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2969) | — |
| `atualizar_template_documento_atendimento` | [2983](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2983) | — |
| `desativar_template_documento_atendimento` | [2994](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2994) | — |
| `restaurar_template_documento_atendimento` | [3004](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3004) | — |
| `listar_documentos_atendimento` | [3028](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3028) | — |
| `criar_documento_atendimento` | [3041](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3041) | `_obter_branding_pdf_documento` |
| `atualizar_documento_atendimento` | [3107](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3107) | — |
| `excluir_documento_atendimento` | [3130](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3130) | — |
| `restaurar_documento_atendimento` | [3144](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3144) | — |

### exames

Sincronização, ajustes, status e integridade das solicitações de exame. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/exames.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_registrar_ajuste_exame` | [283](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L283) | — |
| `_map_ajustes_por_exame` | [313](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L313) | `_to_iso` |
| `_map_exame` | [1617](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1617) | `_to_iso`, `_to_operational_iso` |
| `_normalizar_status` | [1651](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1651) | — |
| `_status_exame_concluido` | [1661](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1661) | `_normalizar_status` |
| `_status_exame_regressao_bloqueada` | [1666](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1666) | `_status_exame_concluido` |
| `_contar_anexos_por_exame` | [1671](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1671) | — |
| `_derivar_status_exame` | [1685](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1685) | — |
| `_motivo_bloqueio_exclusao_exame` | [1705](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1705) | — |
| `_sync_exames` | [2026](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2026) | `_contar_anexos_por_exame`, `_derivar_status_exame`, `_excluir_anexos_por_exame`, `_motivo_bloqueio_exclusao_exame`, `_parse_datetime`, `_registrar_ajuste_exame`, `_status_exame_concluido`, `_to_local_naive` |

### finalizacao

Finalização e exclusão do atendimento, ordem de serviço, reversões e notificações. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/finalizacao.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_emitir_efeitos_finalizacao` | [4013](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4013) | `_status_atendimento_concluido` |
| `finalizar_atendimento` | [4127](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4127) | `_adquirir_lock_finalizacao`, `_auditar_conclusao_com_pendencias`, `_buscar_os_ativa`, `_carregar_e_validar_agendamento_atendimento`, `_emitir_efeitos_finalizacao`, `_gerar_numero_os_finalizacao`, `_montar_detalhe_atendimento`, `_normalizar_origem_atendimento`, `_normalizar_tipo_horario_atendimento`, `_validar_primeira_conclusao_atendimento` |
| `excluir_atendimento` | [4347](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4347) | `_buscar_os_ativa`, `_excluir_anexos_por_atendimento`, `_excluir_anexos_por_exame`, `_status_atendimento_concluido` |

### frases

Biblioteca de frases clínicas e operações de manutenção. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/frases.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `listar_frases_clinicas_atendimento` | [2893](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2893) | — |
| `criar_frase_clinica_atendimento` | [2914](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2914) | — |
| `atualizar_frase_clinica_atendimento` | [2923](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2923) | — |
| `desativar_frase_clinica_atendimento` | [2934](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2934) | — |
| `restaurar_frase_clinica_atendimento` | [2944](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2944) | — |

### historico

Histórico clínico e linha do tempo por paciente. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/historico.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_resumir_texto_timeline` | [5790](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5790) | — |
| `_montar_timeline_paciente` | [5798](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5798) | `_parse_datetime`, `_resumir_texto_timeline`, `_status_exame_concluido`, `_tipo_adendo`, `_titulo_adendo`, `_to_iso` |
| `historico_paciente` | [5983](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5983) | `_map_prescricao_item`, `_montar_timeline_paciente`, `_sequencia_prescricao`, `_to_iso`, `_to_operational_iso` |
| `timeline_paciente` | [6139](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L6139) | `_montar_timeline_paciente` |

### medicamentos

Consulta, cadastro, edição e desativação no banco de medicamentos. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/medicamentos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_serialize_medicamento` | [208](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L208) | — |
| `listar_medicamentos` | [4505](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4505) | `_serialize_medicamento` |
| `criar_medicamento` | [4543](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4543) | `_serialize_medicamento` |
| `atualizar_medicamento` | [4594](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4594) | `_serialize_medicamento` |
| `desativar_medicamento` | [4647](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4647) | — |

### metricas_upload

Registro e consulta da deduplicação e execução da limpeza. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/metricas_upload.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_parse_upload_metrics_date` | [1777](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1777) | — |
| `_require_admin_cleanup_access` | [1790](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1790) | — |
| `_registrar_upload_dedupe_metrica` | [1798](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1798) | — |
| `consultar_metricas_upload_dedupe` | [5022](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5022) | `_parse_upload_metrics_date` |
| `executar_cleanup_upload_dedupe_metricas` | [5090](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5090) | `_require_admin_cleanup_access` |
| `consultar_status_cleanup_upload_dedupe_metricas` | [5109](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5109) | `_require_admin_cleanup_access` |

### pdf_comum

Autenticação de downloads, identidade visual, cabeçalho e formatação dos PDFs. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/pdf_comum.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_nome_arquivo_limpo` | [790](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L790) | — |
| `_headers_download_pdf` | [795](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L795) | — |
| `_pdf_escape` | [818](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L818) | — |
| `_texto_pdf_html` | [824](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L824) | `_pdf_escape` |
| `_formatar_moeda_brl` | [864](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L864) | — |
| `_obter_branding_pdf_documento` | [875](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L875) | — |
| `_montar_dados_pdf_documento` | [933](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L933) | `_formatar_data_curta`, `_resolver_peso_referencia` |
| `_autenticar_usuario_pdf` | [1058](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1058) | — |
| `_montar_story_cabecalho_atendimento` | [1091](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1091) | `_formatar_data_hora` |

### pdf_documentos

Marcação do texto clínico, composição e emissão de documentos em PDF. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/pdf_documentos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_renderizar_linha_documento_pdf` | [835](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L835) | `_pdf_escape` |
| `_texto_pdf_html_documento` | [850](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L850) | `_renderizar_linha_documento_pdf` |
| `_atualizar_documento_template_se_contexto_mudou` | [919](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L919) | — |
| `_gerar_pdf_documento_atendimento_bytes` | [957](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L957) | `_montar_dados_pdf_documento`, `_texto_pdf_html_documento` |
| `gerar_pdf_documento_atendimento` | [3474](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3474) | `_autenticar_usuario_pdf`, `_gerar_pdf_documento_atendimento_bytes`, `_headers_download_pdf`, `_nome_arquivo_limpo`, `_obter_branding_pdf_documento` |

### pdf_exames

Composição e download da solicitação de exames em PDF. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/pdf_exames.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_gerar_pdf_exames_bytes` | [1430](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1430) | `_pdf_escape`, `_resolver_peso_referencia`, `_texto_pdf_html` |
| `gerar_pdf_solicitacao_exames` | [3431](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3431) | `_autenticar_usuario_pdf`, `_gerar_pdf_exames_bytes`, `_headers_download_pdf`, `_nome_arquivo_limpo`, `_obter_branding_pdf_documento` |

### pdf_prescricoes

Composição, prévia e download de receitas em PDF. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/pdf_prescricoes.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_prescricao_criar_box_texto` | [1128](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1128) | `_pdf_escape` |
| `_prescricao_criar_card_info` | [1167](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1167) | `_pdf_escape`, `_texto_pdf_html` |
| `_prescricao_criar_card_prescricao` | [1184](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1184) | `_pdf_escape`, `_prescricao_criar_card_info`, `_texto_pdf_html` |
| `_gerar_pdf_prescricao_bytes` | [1281](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1281) | `_prescricao_criar_box_texto`, `_prescricao_criar_card_prescricao`, `_resolver_peso_referencia`, `_texto_pdf_html` |
| `_responder_pdf_prescricao` | [3195](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3195) | `_gerar_pdf_prescricao_bytes`, `_headers_download_pdf`, `_marcar_receita_emitida`, `_nome_arquivo_limpo`, `_obter_branding_pdf_documento`, `_sequencia_prescricao` |
| `gerar_pdf_prescricao` | [3247](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3247) | `_autenticar_usuario_pdf`, `_buscar_prescricao_principal`, `_responder_pdf_prescricao` |
| `gerar_pdf_prescricao_por_id` | [3271](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3271) | `_autenticar_usuario_pdf`, `_carregar_prescricao_do_atendimento`, `_responder_pdf_prescricao` |
| `_gerar_pdf_prescricao_preview_bytes` | [3295](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3295) | `_prescricao_criar_box_texto`, `_prescricao_criar_card_prescricao`, `_texto_pdf_html` |
| `preview_pdf_prescricao` | [3407](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3407) | `_gerar_pdf_prescricao_preview_bytes`, `_obter_branding_pdf_documento` |

### portal_exames

Liberação e revogação de exames no portal da clínica e sua auditoria. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/portal_exames.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_normalizar_tipo_exame_portal_externo` | [1640](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1640) | — |
| `_auditar_transicao_exame_portal` | [5116](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5116) | — |
| `liberar_exame_no_portal` | [5144](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5144) | `_anexo_eh_pdf`, `_auditar_transicao_exame_portal`, `_map_exame`, `_normalizar_tipo_exame_portal_externo`, `_serialize_anexo`, `_to_operational_iso` |
| `revogar_liberacao_exame_no_portal` | [5258](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L5258) | `_auditar_transicao_exame_portal`, `_derivar_status_exame`, `_map_exame`, `_serialize_anexo` |

### prescricoes

Itens de receita, sincronização, histórico de ajustes, emissão e receitas complementares. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/prescricoes.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_resolver_peso_referencia` | [212](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L212) | — |
| `_registrar_ajuste_prescricao` | [223](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L223) | — |
| `_map_ajustes_por_item` | [253](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L253) | `_to_iso` |
| `_map_prescricao_item` | [1829](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1829) | — |
| `_obter_nome_medicamento` | [1849](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1849) | — |
| `_sequencia_prescricao` | [1935](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1935) | — |
| `_proxima_sequencia_prescricao` | [1939](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1939) | — |
| `_buscar_prescricao_principal` | [1948](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1948) | — |
| `_carregar_prescricao_do_atendimento` | [1962](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1962) | — |
| `_snapshot_prescricao` | [1981](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1981) | `_map_prescricao_item` |
| `_auditar_edicao_prescricao` | [1995](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1995) | `_sequencia_prescricao`, `_snapshot_prescricao`, `_to_operational_iso` |
| `_marcar_receita_emitida` | [2018](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2018) | — |
| `_sync_prescricao` | [2197](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2197) | `_buscar_prescricao_principal`, `_obter_nome_medicamento`, `_registrar_ajuste_prescricao` |
| `_montar_prescricao_dict` | [2311](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L2311) | `_sequencia_prescricao`, `_serialize_medicamento`, `_to_iso`, `_to_operational_iso` |
| `_serializar_prescricao` | [4786](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4786) | `_map_ajustes_por_item`, `_map_prescricao_item`, `_montar_prescricao_dict`, `_resolver_peso_referencia` |
| `criar_prescricao_complementar` | [4885](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4885) | `_carregar_adendo_do_atendimento`, `_carregar_prescricao_do_atendimento`, `_proxima_sequencia_prescricao`, `_sequencia_prescricao`, `_serializar_prescricao` |
| `atualizar_prescricao` | [4985](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L4985) | `_auditar_edicao_prescricao`, `_carregar_prescricao_do_atendimento`, `_serializar_prescricao`, `_snapshot_prescricao`, `_sync_prescricao` |

### prontuario

Criação e atualização da consulta, identificação do paciente e auditoria das alterações clínicas. [Arquivo atual](../../../backend/app/api/v1/endpoints/atendimento/prontuario.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_resolver_tutor_paciente` | [1598](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1598) | — |
| `_resolver_especie_paciente` | [1610](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L1610) | — |
| `criar_atendimento` | [3528](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3528) | `_auditar_conclusao_com_pendencias`, `_carregar_e_validar_agendamento_atendimento`, `_commit_atendimento_com_guard`, `_montar_detalhe_atendimento`, `_normalizar_diagnostico`, `_normalizar_status_atendimento`, `_parse_datetime`, `_raise_atendimento_integrity_conflict`, `_resolver_especie_paciente`, `_resolver_tutor_paciente`, `_sync_exames`, `_sync_prescricao`, `_validar_primeira_conclusao_atendimento` |
| `_snapshot_conteudo_clinico` | [3684](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3684) | `_to_operational_iso` |
| `_snapshot_exames` | [3690](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3690) | `_to_operational_iso` |
| `_diff_conteudo_clinico` | [3704](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3704) | — |
| `_auditar_conteudo_clinico_atualizado` | [3712](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3712) | — |
| `atualizar_atendimento` | [3740](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/atendimento.py#L3740) | `_auditar_conclusao_com_pendencias`, `_auditar_conteudo_clinico_atualizado`, `_auditar_desvinculo_agendamento`, `_auditar_edicao_prescricao`, `_buscar_prescricao_principal`, `_carregar_e_validar_agendamento_atendimento`, `_commit_atendimento_com_guard`, `_diff_conteudo_clinico`, `_montar_detalhe_atendimento`, `_normalizar_diagnostico`, `_normalizar_status_atendimento`, `_parse_datetime`, `_raise_atendimento_integrity_conflict`, `_resolver_especie_paciente`, `_resolver_tutor_paciente`, `_snapshot_conteudo_clinico`, `_snapshot_exames`, `_snapshot_prescricao`, `_status_atendimento_concluido`, `_sync_exames`, `_sync_prescricao`, `_validar_primeira_conclusao_atendimento` |

## Agenda

155 funções e 7 classes. As definições aparecem por módulo de destino, na ordem em que ocorriam no arquivo original.

### agendamentos

Criação, edição e exclusão de agendamentos. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/agendamentos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `criar_agendamento` | [6411](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L6411) | `_adquirir_lock_escrita_agenda`, `_apply_service_duration_if_needed`, `_coerce_datetime`, `_commit_agenda_write`, `_conceder_excecao_deslocamento`, `_contexto_agendamento_auditoria`, `_descricao_contexto_agendamento`, `_escopo_excecao_agenda_fechada`, `_fetch_related_names`, `_fill_data_hora_from_inicio`, `_montar_payload_realtime`, `_normalizar_origem_atendimento`, `_normalizar_status_agendamento`, `_notificar_agenda_update`, `_registrar_auditoria_excecao_deslocamento`, `_registrar_auditoria_excecao_operacional_concedida`, `_registrar_evento_funil_assistente`, `_serialize_agendamento`, `_sync_denormalized_fields`, `_usuario_tem_papel`, `_validar_agendamento_no_funcionamento`, `_validar_deslocamento_agendamento`, `_validar_paciente_tutor_para_status`, `_validar_prazo_reserva`, `_validar_regras_origem_agendamento`, `_validar_slot_disponivel` |
| `atualizar_agendamento` | [6617](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L6617) | `_adquirir_lock_escrita_agenda`, `_apply_service_duration_if_needed`, `_capturar_baseline_regional_agendamento`, `_coerce_datetime`, `_commit_agenda_write`, `_conceder_excecao_deslocamento`, `_contexto_agendamento_auditoria`, `_descartar_excecao_deslocamento_obsoleta`, `_descricao_contexto_agendamento`, `_escopo_excecao_agenda_fechada`, `_excecao_agenda_fechada_ativa`, `_exigir_confirmacao_reativacao_reserva_expirada`, `_expirar_reservas_vencidas`, `_fetch_related_names`, `_fill_data_hora_from_inicio`, `_montar_payload_realtime`, `_normalizar_origem_atendimento`, `_normalizar_status_agendamento`, `_notificar_agenda_update`, `_registrar_auditoria_excecao_deslocamento`, `_registrar_auditoria_excecao_operacional_concedida`, `_registrar_evento_funil_assistente`, `_serialize_agendamento`, `_sync_denormalized_fields`, `_to_local_naive`, `_usuario_tem_papel`, `_validar_agendamento_no_funcionamento`, `_validar_deslocamento_agendamento`, `_validar_paciente_tutor_para_status`, `_validar_prazo_reserva`, `_validar_regras_origem_agendamento`, `_validar_slot_disponivel` |
| `deletar_agendamento` | [7634](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L7634) | `_contexto_agendamento_auditoria`, `_descricao_contexto_agendamento`, `_fetch_related_names`, `_montar_payload_realtime`, `_normalizar_origem_atendimento`, `_notificar_agenda_update` |

### auditoria

Registro de exceções operacionais e de deslocamento, eventos do funil e leitura de detalhes. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/auditoria.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_registrar_auditoria_excecao_deslocamento` | [2090](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2090) | `_coerce_datetime`, `_contexto_agendamento_auditoria`, `_descricao_contexto_agendamento`, `_fetch_related_names` |
| `_contexto_agendamento_auditoria` | [3321](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3321) | `_coerce_datetime`, `_normalizar_origem_atendimento`, `_to_local_naive` |
| `_descricao_contexto_agendamento` | [3349](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3349) | — |
| `_registrar_auditoria_excecao_operacional_concedida` | [3358](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3358) | `_contexto_agendamento_auditoria`, `_descricao_contexto_agendamento` |
| `_registrar_evento_funil_assistente` | [3390](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3390) | — |
| `_parse_detalhes_auditoria` | [3408](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3408) | — |
| `_extrair_data_evento_local` | [3418](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3418) | — |

### conflitos

Detecção de sobreposição e validação de disponibilidade do horário. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/conflitos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_escopo_sobreposicao` | [3016](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3016) | `_coerce_datetime`, `_fingerprint_escopo_deslocamento`, `_to_local_naive` |
| `_validar_slot_disponivel` | [3026](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3026) | `_coerce_datetime`, `_escopo_sobreposicao`, `_expirar_reservas_vencidas`, `_fetch_related_names`, `_intervalo_local_agendamento`, `_listar_bloqueios_ativos`, `_to_local_aware`, `_to_local_naive` |

### consultas

Listagem, filtros, registros relacionados, configuração e consulta de agendamentos. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/consultas.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_parse_agendamento_ids_param` | [126](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L126) | — |
| `_normalize_text_filter` | [2741](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2741) | — |
| `_build_contains_pattern` | [2746](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2746) | — |
| `_serialize_agendamento` | [3475](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3475) | `_coerce_datetime`, `_excecao_agenda_fechada_ativa`, `_excecao_deslocamento_ativa`, `_normalizar_origem_atendimento`, `_resolver_tutor_id_relacionado`, `_status_efetivo_agendamento` |
| `_query_agendamentos_com_relacionados` | [3540](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3540) | — |
| `_aplicar_filtros_lista_agenda` | [3912](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3912) | `_build_contains_pattern`, `_extract_date_filter`, `_normalizar_origem_atendimento`, `_normalize_text_filter` |
| `listar_agendamentos` | [4017](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4017) | `_aplicar_filtros_lista_agenda`, `_obter_regras_agenda`, `_query_agendamentos_com_relacionados`, `_serialize_agendamento` |
| `_serialize_endereco_relacionado` | [4089](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4089) | — |
| `listar_relacionados_agenda` | [4106](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4106) | `_parse_agendamento_ids_param`, `_serialize_endereco_relacionado` |
| `obter_configuracao_agenda` | [4380](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4380) | `_obter_regras_agenda`, `_obter_regras_rota_agenda` |
| `agendamentos_hoje` | [4572](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4572) | `_query_agendamentos_com_relacionados`, `_serialize_agendamento` |
| `geocode_tutor_para_agendamento` | [4648](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4648) | — |
| `obter_agendamento` | [6398](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L6398) | `_fetch_related_names`, `_serialize_agendamento` |

### contexto_assistente

Acesso de leitura do assistente, período autorizado e resumo operacional. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/contexto_assistente.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_obter_max_window_assistente_agenda` | [1306](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1306) | — |
| `_validar_acesso_assistente_agenda` | [1319](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1319) | — |
| `_parse_data_assistente_agenda` | [1341](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1341) | `_extract_date_filter` |
| `_resolver_periodo_assistente_agenda` | [1354](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1354) | `_obter_max_window_assistente_agenda`, `_parse_data_assistente_agenda` |
| `_primeiro_nome_paciente_assistente` | [3564](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3564) | — |
| `_serialize_agendamento_assistente_readonly` | [3575](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3575) | `_intervalo_local_agendamento`, `_primeiro_nome_paciente_assistente`, `_status_conta_como_ancora` |
| `_incrementar_resumo_assistente` | [3621](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3621) | — |
| `_clinicas_ativas_assistente` | [3626](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3626) | — |
| `_servicos_ativos_assistente` | [3645](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3645) | — |
| `_status_operacional_assistente` | [3662](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3662) | — |
| `_datas_periodo_assistente` | [3677](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3677) | — |
| `_merge_intervalos_assistente` | [3687](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3687) | — |
| `_resumir_operacional_dia_assistente` | [3701](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3701) | `_incrementar_resumo_assistente`, `_merge_intervalos_assistente`, `_minutos_entre`, `_obter_janela_funcionamento_data`, `_status_operacional_assistente` |
| `_gerar_contexto_operacional_assistente` | [3870](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3870) | `_datas_periodo_assistente`, `_listar_agendamentos_ativos_periodo`, `_resumir_operacional_dia_assistente` |
| `obter_contexto_assistente_agenda_readonly` | [4404](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4404) | `_aplicar_filtros_lista_agenda`, `_clinicas_ativas_assistente`, `_gerar_contexto_operacional_assistente`, `_incrementar_resumo_assistente`, `_obter_max_window_assistente_agenda`, `_obter_regras_agenda`, `_obter_regras_rota_agenda`, `_query_agendamentos_com_relacionados`, `_resolver_periodo_assistente_agenda`, `_serialize_agendamento_assistente_readonly`, `_servicos_ativos_assistente`, `_status_conta_como_ancora`, `_validar_acesso_assistente_agenda` |

### destinos

Localização de clínicas e domicílios, estimativas de viagem e comparação entre destinos. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/destinos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_obter_duracao_deslocamento_cacheado` | [426](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L426) | — |
| `_nome_clinica_legivel` | [459](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L459) | — |
| `_frase_deslocamento_entre_clinicas` | [475](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L475) | `_nome_clinica_legivel` |
| `_detalhar_deslocamento_por_clinicas` | [483](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L483) | `_frase_deslocamento_entre_clinicas`, `_nome_clinica_legivel` |
| `_nome_clinica_por_id` | [536](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L536) | — |
| `_nome_tutor_por_id` | [545](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L545) | — |
| `_clinica_tem_localizacao_confiavel` | [554](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L554) | — |
| `_assert_clinica_georreferenciada` | [573](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L573) | `_clinica_tem_localizacao_confiavel` |
| `_tutor_tem_endereco_preenchido` | [587](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L587) | — |
| `_tutor_tem_localizacao_confiavel` | [596](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L596) | `_tutor_tem_endereco_preenchido` |
| `_assert_tutor_georreferenciado` | [617](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L617) | `_tutor_tem_localizacao_confiavel` |
| `_criar_destino_operacional_clinica` | [631](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L631) | `_clinica_tem_localizacao_confiavel` |
| `_criar_destino_operacional_tutor` | [663](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L663) | `_tutor_tem_localizacao_confiavel` |
| `_rotulo_destino_operacional` | [696](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L696) | — |
| `_destinos_operacionais_mesma_referencia` | [706](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L706) | — |
| `_adaptar_destino_operacional_para_logistica` | [719](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L719) | — |
| `_tempo_estimado_destino_operacional_ate_base_min` | [746](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L746) | `_adaptar_destino_operacional_para_logistica`, `_tempo_estimado_clinica_ate_base_min` |
| `_destinos_operacionais_mesma_regiao` | [764](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L764) | `_adaptar_destino_operacional_para_logistica`, `_clinicas_mesma_regiao_operacional`, `_destinos_operacionais_mesma_referencia` |
| `_resolver_destino_operacional_payload` | [777](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L777) | `_assert_clinica_georreferenciada`, `_assert_tutor_georreferenciado`, `_criar_destino_operacional_clinica`, `_criar_destino_operacional_tutor`, `_normalizar_origem_atendimento` |
| `_obter_duracao_deslocamento_operacional` | [796](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L796) | `_adaptar_destino_operacional_para_logistica`, `_destinos_operacionais_mesma_referencia`, `_obter_duracao_deslocamento_cacheado` |
| `_resolver_destino_operacional_agendamento` | [859](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L859) | `_criar_destino_operacional_clinica`, `_criar_destino_operacional_tutor`, `_normalizar_origem_atendimento` |
| `_validar_regras_origem_agendamento` | [907](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L907) | `_assert_clinica_georreferenciada`, `_assert_tutor_georreferenciado`, `_normalizar_origem_atendimento`, `_resolver_tutor_agendamento` |
| `_rotulo_clinica_agendamento` | [934](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L934) | `_normalizar_origem_atendimento` |
| `_haversine_km` | [962](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L962) | — |
| `_normalizar_localidade` | [976](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L976) | — |
| `_clinicas_mesma_regiao_operacional` | [991](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L991) | `_clinica_tem_localizacao_confiavel`, `_haversine_km`, `_normalizar_localidade` |
| `_tempo_estimado_clinica_ate_base_min` | [1023](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1023) | `_haversine_km` |

### disponibilidade

Agenda ativa por período, janelas operacionais, vizinhos, âncoras e preferências. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/disponibilidade.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_obter_janela_funcionamento_data` | [1644](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1644) | `_combine_date_hhmm`, `_hora_para_minutos`, `_obter_regras_agenda`, `_parse_hora_hhmm` |
| `_listar_agendamentos_ativos_periodo` | [1686](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1686) | `_intervalo_local_agendamento`, `_normalizar_origem_atendimento`, `_resolver_destino_operacional_agendamento`, `_rotulo_destino_operacional`, `_status_efetivo_agendamento` |
| `_listar_agendamentos_ativos_do_dia` | [1755](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1755) | `_listar_agendamentos_ativos_periodo` |
| `_obter_janela_funcionamento_cacheada` | [1769](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1769) | `_obter_janela_funcionamento_data` |
| `_filtrar_agendamentos_por_janela_funcionamento` | [1783](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1783) | `_obter_janela_funcionamento_cacheada` |
| `_obter_vizinhos_horario` | [1812](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1812) | — |
| `_folga_cobre_deslocamento` | [1830](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1830) | — |
| `_folga_necessaria_entre_destinos` | [1841](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1841) | `_destinos_operacionais_mesma_referencia` |
| `_janela_preferencia` | [1855](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1855) | — |
| `_vizinho_e_ancora_adjacente` | [1873](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1873) | `_folga_cobre_deslocamento`, `_status_conta_como_ancora` |
| `_marcar_slots_adjacentes_ancora` | [1903](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1903) | `_coerce_datetime`, `_to_local_naive` |

### excecoes

Escopo, concessão e invalidação de exceções de deslocamento. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/excecoes.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_fingerprint_escopo_deslocamento` | [2016](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2016) | `_coerce_datetime`, `_to_local_naive` |
| `_excecao_deslocamento_ativa` | [2050](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2050) | `_coerce_datetime`, `_fingerprint_escopo_deslocamento` |
| `_conceder_excecao_deslocamento` | [2059](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2059) | `_fingerprint_escopo_deslocamento` |
| `_limpar_excecao_deslocamento` | [2074](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2074) | — |
| `_descartar_excecao_deslocamento_obsoleta` | [2082](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2082) | `_fingerprint_escopo_deslocamento`, `_limpar_excecao_deslocamento` |

### financeiro

Previsão de preços em lote e resumo financeiro da agenda. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/financeiro.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_calcular_previsoes_agendamentos_em_lote` | [4231](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4231) | `_normalizar_origem_atendimento` |
| `resumo_financeiro_agenda` | [4274](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4274) | `_aplicar_filtros_lista_agenda`, `_calcular_previsoes_agendamentos_em_lote`, `_extract_date_filter` |

### funcionamento

Regras de funcionamento e exceções para horários de agenda fechada. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/funcionamento.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_obter_regras_agenda` | [2810](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2810) | — |
| `_motivo_agenda_fechada_confirmavel` | [2960](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2960) | — |
| `_escopo_excecao_agenda_fechada` | [2971](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2971) | `_coerce_datetime`, `_to_local_naive` |
| `_excecao_agenda_fechada_ativa` | [2977](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2977) | `_escopo_excecao_agenda_fechada` |
| `_validar_agendamento_no_funcionamento` | [2982](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2982) | `_coerce_datetime`, `_motivo_agenda_fechada_confirmavel`, `_obter_regras_agenda`, `_to_local_naive` |

### horarios

Conversão de instantes e datas locais, intervalos e arredondamento da grade. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/horarios.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_parse_hora_hhmm` | [375](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L375) | — |
| `_hora_para_minutos` | [392](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L392) | — |
| `_combine_date_hhmm` | [397](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L397) | — |
| `_minutos_entre` | [410](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L410) | — |
| `_arredondar_para_proximo_slot` | [414](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L414) | — |
| `_formatar_data_com_semana_pt` | [464](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L464) | — |
| `_hora_hhmm_para_minutos` | [947](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L947) | — |
| `_parse_iso_datetime` | [2621](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2621) | — |
| `_to_local_naive` | [2648](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2648) | — |
| `_to_local_aware` | [2656](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2656) | — |
| `_extract_date_filter` | [2665](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2665) | `_parse_iso_datetime` |
| `_coerce_datetime` | [2680](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2680) | `_parse_iso_datetime`, `_to_local_aware` |
| `_coerce_hora_hhmm` | [2689](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2689) | — |
| `_coerce_data_iso` | [2703](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2703) | — |
| `_intervalo_local_agendamento` | [2712](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2712) | `_coerce_data_iso`, `_coerce_datetime`, `_coerce_hora_hhmm`, `_to_local_naive` |

### modelos

Os sete modelos Pydantic de entrada para sugestões, ofertas e reabilitação de reservas. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/modelos.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `SugestaoHorarioPayload` (classe) | [277](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L277) | — |
| `OportunidadesDiaPayload` (classe) | [291](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L291) | — |
| `ValidarOfertaAssistentePayload` (classe) | [297](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L297) | — |
| `SugestaoProximidadePayload` (classe) | [308](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L308) | — |
| `AssistenteEncerramentoPayload` (classe) | [326](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L326) | — |
| `AssistenteOfertaPayload` (classe) | [338](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L338) | — |
| `ReabilitarReservaPayload` (classe) | [356](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L356) | — |

### ofertas

Orquestração de ofertas, métricas do funil e registro de encerramento. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/ofertas.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_classificar_panorama_data_assistente` | [1967](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1967) | — |
| `_selecionar_items_hierarquia_data_assistente` | [1988](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1988) | — |
| `orquestrar_ofertas_assistente` | [5817](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L5817) | `AssistenteOfertaPayload`, `SugestaoHorarioPayload`, `SugestaoProximidadePayload`, `_classificar_panorama_data_assistente`, `_extract_date_filter`, `_normalizar_origem_atendimento`, `_registrar_evento_funil_assistente`, `_selecionar_items_hierarquia_data_assistente`, `_usuario_tem_papel`, `sugerir_agendamento_proximo`, `sugerir_horarios_agenda` |
| `obter_metricas_funil_assistente` | [6186](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L6186) | `_extract_date_filter`, `_extrair_data_evento_local`, `_parse_detalhes_auditoria`, `_usuario_tem_papel` |
| `registrar_encerramento_assistente` | [6275](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L6275) | `AssistenteEncerramentoPayload`, `_criar_destino_operacional_tutor`, `_nome_clinica_por_id`, `_nome_tutor_por_id`, `_normalizar_origem_atendimento`, `_registrar_evento_funil_assistente`, `_rotulo_destino_operacional` |

### operacao

Permissões, bloqueios ativos, compatibilidade de schema, duração de serviço, lock e commit de escrita. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/operacao.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_usuario_tem_papel` | [153](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L153) | — |
| `_listar_bloqueios_ativos` | [163](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L163) | — |
| `_ensure_agendamento_workflow_columns` | [176](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L176) | — |
| `_fill_data_hora_from_inicio` | [2755](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2755) | `_coerce_datetime` |
| `_apply_service_duration_if_needed` | [2763](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2763) | `_coerce_datetime` |
| `_resolver_duracao_servico` | [2790](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2790) | — |
| `_is_slot_overlap_db_error` | [3196](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3196) | — |
| `_commit_agenda_write` | [3208](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3208) | `_is_slot_overlap_db_error` |
| `_adquirir_lock_escrita_agenda` | [3224](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3224) | — |

### primeira_saida

Configuração de rota, geocodificação da base e viabilidade do primeiro deslocamento. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/primeira_saida.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_obter_regras_rota_agenda` | [1061](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1061) | — |
| `_endereco_base_primeira_saida` | [1068](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1068) | — |
| `_geocodificar_base_primeira_saida` | [1075](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1075) | — |
| `_obter_deslocamento_primeira_saida` | [1081](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1081) | `_adaptar_destino_operacional_para_logistica`, `_endereco_base_primeira_saida`, `_geocodificar_base_primeira_saida`, `_normalizar_localidade` |
| `_avaliar_primeira_saida` | [1205](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1205) | `_combine_date_hhmm`, `_normalizar_localidade`, `_obter_deslocamento_primeira_saida`, `_obter_janela_funcionamento_data`, `_status_conta_como_ancora` |
| `_exigir_primeira_saida_viavel` | [1283](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1283) | — |

### proximidade

Política de oferta por clínica, busca de âncoras e sugestões por proximidade. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/proximidade.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_contar_agendamentos_clinica_30d` | [1384](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1384) | — |
| `_existe_ancora_proxima_no_dia` | [1407](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1407) | `_clinicas_mesma_regiao_operacional`, `_filtrar_agendamentos_por_janela_funcionamento`, `_listar_agendamentos_ativos_do_dia`, `_obter_duracao_deslocamento_cacheado`, `_obter_janela_funcionamento_data`, `_status_conta_como_ancora` |
| `_clinicas_mesma_cidade_uf` | [1474](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1474) | `_clinicas_mesma_regiao_operacional` |
| `_classificar_politica_oferta` | [1493](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L1493) | `_contar_agendamentos_clinica_30d`, `_existe_ancora_proxima_no_dia`, `_filtrar_agendamentos_por_janela_funcionamento`, `_listar_agendamentos_ativos_do_dia`, `_tempo_estimado_clinica_ate_base_min` |
| `sugerir_agendamento_proximo` | [5298](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L5298) | `SugestaoHorarioPayload`, `SugestaoProximidadePayload`, `_classificar_politica_oferta`, `_clinicas_mesma_cidade_uf`, `_destinos_operacionais_mesma_referencia`, `_destinos_operacionais_mesma_regiao`, `_detalhar_deslocamento_por_clinicas`, `_extract_date_filter`, `_filtrar_agendamentos_por_janela_funcionamento`, `_formatar_data_com_semana_pt`, `_listar_agendamentos_ativos_periodo`, `_nome_clinica_legivel`, `_normalizar_origem_atendimento`, `_obter_regras_rota_agenda`, `_resolver_destino_operacional_payload`, `_rotulo_destino_operacional`, `_status_conta_como_ancora`, `_tempo_estimado_destino_operacional_ate_base_min`, `sugerir_horarios_agenda` |

### realtime

Publicação de alterações e stream de eventos da agenda. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/realtime.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_notificar_agenda_update` | [2544](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2544) | — |
| `_texto_realtime` | [2568](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2568) | — |
| `_montar_payload_realtime` | [2572](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2572) | `_normalizar_origem_atendimento`, `_resolver_tutor_id_relacionado`, `_texto_realtime` |
| `stream_agenda` | [4600](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4600) | — |

### relacionados

Identificação de paciente, clínica e tutor, origem, status e campos desnormalizados. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/relacionados.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_normalizar_origem_atendimento` | [218](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L218) | — |
| `_resolver_tutor_agendamento` | [237](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L237) | — |
| `_resolver_tutor_id_relacionado` | [256](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L256) | — |
| `_status_conta_como_ancora` | [986](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L986) | — |
| `_fetch_related_names` | [3249](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3249) | `_resolver_tutor_agendamento`, `_resolver_tutor_id_relacionado` |
| `_sync_denormalized_fields` | [3298](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3298) | `_normalizar_origem_atendimento` |
| `_validar_paciente_tutor_para_status` | [3436](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3436) | `_fetch_related_names` |
| `_normalizar_status_agendamento` | [3465](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L3465) | — |

### reservas

Expiração, prazo de reabilitação e confirmação de reativação de reservas. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/reservas.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_expirar_reservas_vencidas` | [2828](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2828) | `_coerce_datetime`, `_to_local_naive` |
| `_calcular_prazo_reabilitacao_reserva` | [2850](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2850) | `_coerce_datetime`, `_to_local_naive` |
| `_status_efetivo_agendamento` | [2896](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2896) | `_coerce_datetime`, `_to_local_naive` |
| `_validar_prazo_reserva` | [2907](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2907) | `_coerce_datetime`, `_to_local_naive` |
| `_exigir_confirmacao_reativacao_reserva_expirada` | [2924](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2924) | — |

### sugestoes

Oportunidades do dia, motor de sugestão de horários e revalidação de ofertas. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/sugestoes.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `listar_oportunidades_dia` | [4661](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4661) | `OportunidadesDiaPayload` |
| `sugerir_horarios_agenda` | [4671](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4671) | `SugestaoHorarioPayload`, `_sugerir_horarios_agenda` |
| `_sugerir_horarios_agenda` | [4679](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L4679) | `_arredondar_para_proximo_slot`, `_avaliar_primeira_saida`, `_coerce_datetime`, `_destinos_operacionais_mesma_referencia`, `_extract_date_filter`, `_filtrar_agendamentos_por_janela_funcionamento`, `_folga_cobre_deslocamento`, `_folga_necessaria_entre_destinos`, `_hora_hhmm_para_minutos`, `_janela_preferencia`, `_listar_agendamentos_ativos_do_dia`, `_listar_bloqueios_ativos`, `_marcar_slots_adjacentes_ancora`, `_minutos_entre`, `_normalizar_origem_atendimento`, `_obter_duracao_deslocamento_operacional`, `_obter_janela_funcionamento_data`, `_obter_regras_rota_agenda`, `_obter_vizinhos_horario`, `_resolver_destino_operacional_payload`, `_resolver_duracao_servico`, `_rotulo_destino_operacional`, `_status_conta_como_ancora`, `_tempo_estimado_destino_operacional_ate_base_min`, `_to_local_naive`, `_vizinho_e_ancora_adjacente` |
| `validar_oferta_assistente_agenda` | [5216](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L5216) | `ValidarOfertaAssistentePayload`, `_coerce_datetime`, `_listar_agendamentos_ativos_do_dia`, `_listar_bloqueios_ativos`, `_resolver_duracao_servico`, `_to_local_naive`, `_validar_agendamento_no_funcionamento`, `_validar_deslocamento_agendamento`, `_validar_regras_origem_agendamento` |

### transicoes

Mudanças de status e reabilitação de reservas expiradas. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/transicoes.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `atualizar_status` | [7000](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L7000) | `_adquirir_lock_escrita_agenda`, `_apply_service_duration_if_needed`, `_capturar_baseline_regional_agendamento`, `_coerce_datetime`, `_commit_agenda_write`, `_conceder_excecao_deslocamento`, `_contexto_agendamento_auditoria`, `_descricao_contexto_agendamento`, `_excecao_agenda_fechada_ativa`, `_excecao_deslocamento_ativa`, `_exigir_confirmacao_reativacao_reserva_expirada`, `_expirar_reservas_vencidas`, `_fetch_related_names`, `_montar_payload_realtime`, `_normalizar_origem_atendimento`, `_normalizar_status_agendamento`, `_notificar_agenda_update`, `_registrar_auditoria_excecao_deslocamento`, `_rotulo_clinica_agendamento`, `_to_local_naive`, `_usuario_tem_papel`, `_validar_agendamento_no_funcionamento`, `_validar_deslocamento_agendamento`, `_validar_paciente_tutor_para_status`, `_validar_slot_disponivel` |
| `reabilitar_reserva_expirada` | [7479](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L7479) | `ReabilitarReservaPayload`, `_adquirir_lock_escrita_agenda`, `_apply_service_duration_if_needed`, `_calcular_prazo_reabilitacao_reserva`, `_capturar_baseline_regional_agendamento`, `_coerce_datetime`, `_commit_agenda_write`, `_conceder_excecao_deslocamento`, `_contexto_agendamento_auditoria`, `_descricao_contexto_agendamento`, `_excecao_agenda_fechada_ativa`, `_expirar_reservas_vencidas`, `_fetch_related_names`, `_montar_payload_realtime`, `_notificar_agenda_update`, `_registrar_auditoria_excecao_deslocamento`, `_serialize_agendamento`, `_sync_denormalized_fields`, `_to_local_naive`, `_usuario_tem_papel`, `_validar_agendamento_no_funcionamento`, `_validar_deslocamento_agendamento`, `_validar_prazo_reserva`, `_validar_regras_origem_agendamento`, `_validar_slot_disponivel` |

### validacao_deslocamento

Captura do contexto regional e validação da rota entre agendamentos. [Arquivo atual](../../../backend/app/api/v1/endpoints/agenda/validacao_deslocamento.py).

| Definição | Linha original | Funções e classes referenciadas |
| --- | ---: | --- |
| `_capturar_baseline_regional_agendamento` | [2141](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2141) | `_coerce_datetime`, `_listar_agendamentos_ativos_do_dia`, `_obter_regras_rota_agenda`, `_to_local_naive` |
| `_validar_deslocamento_agendamento` | [2160](https://github.com/martinialebarros-svg/fortcordis-public/blob/271da5b9eb5414118eb6872a95b33d10d56ba567/backend/app/api/v1/endpoints/agenda.py#L2160) | `_avaliar_primeira_saida`, `_coerce_datetime`, `_destinos_operacionais_mesma_referencia`, `_excecao_deslocamento_ativa`, `_exigir_primeira_saida_viavel`, `_folga_cobre_deslocamento`, `_folga_necessaria_entre_destinos`, `_listar_agendamentos_ativos_do_dia`, `_minutos_entre`, `_obter_duracao_deslocamento_operacional`, `_obter_regras_rota_agenda`, `_obter_vizinhos_horario`, `_resolver_destino_operacional_agendamento`, `_rotulo_destino_operacional`, `_to_local_naive`, `_vizinho_e_ancora_adjacente` |
