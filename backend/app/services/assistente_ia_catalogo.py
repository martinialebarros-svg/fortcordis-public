"""Catálogo das ferramentas do assistente de IA: as definições que o modelo
recebe (nome, descrição e parâmetros de cada ferramenta), o resumo curto de
cada resultado para o histórico e a versão do resultado que volta ao modelo.

Antes ficavam em app/services/assistente_ia_tools.py, que continua
reexportando todos os nomes; o texto de cada definição e função é o mesmo.
"""

from typing import Any


TOOL_DEFINITIONS: list[dict[str, Any]] = [
    {
        "type": "function",
        "name": "analisar_faturamento",
        "description": "Analisa faturamento recebido por mes. Use para dinamica, tendencia, crescimento e comparacao financeira. O mes atual e parcial.",
        "parameters": {
            "type": "object",
            "properties": {
                "meses": {"type": "integer", "minimum": 2, "maximum": 24},
                "clinica": {
                    "type": ["string", "null"],
                    "description": "Nome da clinica ou null para toda a FortCordis.",
                },
            },
            "required": ["meses", "clinica"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "analisar_servicos_realizados",
        "description": "Calcula o valor dos servicos realizados pelas ordens de servico na data de atendimento, pagos ou nao. Use quando o pedido for producao, servicos realizados ou todas as OS do periodo, e nao faturamento recebido.",
        "parameters": {
            "type": "object",
            "properties": {
                "data_inicio": {"type": "string", "description": "Data inicial YYYY-MM-DD."},
                "data_fim": {"type": "string", "description": "Data final YYYY-MM-DD."},
                "clinica": {
                    "type": ["string", "null"],
                    "description": "Nome da clinica ou null para toda a FortCordis.",
                },
            },
            "required": ["data_inicio", "data_fim", "clinica"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "projetar_faturamento_agenda",
        "description": "Calcula em uma unica consulta o valor previsto dos servicos da agenda em uma data futura, usando primeiro o preco negociado da clinica e depois a tabela regional oficial. Separa reservas e nao representa dinheiro ja recebido.",
        "parameters": {
            "type": "object",
            "properties": {
                "data": {"type": "string", "description": "Data da agenda em YYYY-MM-DD."},
                "clinica": {
                    "type": ["string", "null"],
                    "description": "Nome da clinica ou null para toda a agenda.",
                },
            },
            "required": ["data", "clinica"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "localizar_agendamentos",
        "description": "Localiza agendamentos ativos por data, horario, clinica e servico. Use antes de qualquer pedido de exclusao. Se houver mais de um resultado, peca desambiguacao.",
        "parameters": {
            "type": "object",
            "properties": {
                "data": {"type": "string", "description": "Data YYYY-MM-DD."},
                "horario": {"type": ["string", "null"], "description": "Horario HH:MM ou null."},
                "clinica": {"type": ["string", "null"]},
                "servico": {"type": ["string", "null"]},
            },
            "required": ["data", "horario", "clinica", "servico"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "verificar_disponibilidade",
        "description": "Consulta slots futuros com as regras reais de agenda, duracao e deslocamento. Use preferencia para restringir datas, manha, tarde ou horas antes de ordenar as opcoes. Converta esta semana/proxima semana em datas locais de Fortaleza; semana vai de segunda a domingo. Nao amplia a preferencia automaticamente e nao cria nem reserva horario.",
        "parameters": {
            "type": "object",
            "properties": {
                "clinica": {"type": "string"},
                "servico": {"type": "string"},
                "data_inicio": {"type": ["string", "null"], "description": "Data YYYY-MM-DD ou null para hoje. Usada somente quando preferencia nao define datas."},
                "dias": {"type": "integer", "minimum": 1, "maximum": 14, "description": "Horizonte quando preferencia nao define datas. Com datas explicitas, consulta exclusivamente aquele intervalo de ate 31 dias."},
                "preferencia": {
                    "type": ["object", "null"],
                    "description": "Restricoes obrigatorias do pedido ou null. Datas devem vir em par; hora_inicio pode vir sozinha para indicar a partir de quando o cliente pode ser atendido. hora_fim exige hora_inicio. O periodo tem no maximo 31 dias e todo o atendimento deve caber no turno e nas horas.",
                    "properties": {
                        "data_inicio": {"type": ["string", "null"], "description": "Data YYYY-MM-DD."},
                        "data_fim": {"type": ["string", "null"], "description": "Ultima data inclusiva YYYY-MM-DD."},
                        "turno": {"type": "string", "enum": ["qualquer", "manha", "tarde"]},
                        "hora_inicio": {"type": ["string", "null"], "description": "Inicio minimo inclusivo HH:MM local; pode ser usado sem hora_fim."},
                        "hora_fim": {"type": ["string", "null"], "description": "Limite do termino HH:MM local; exige hora_inicio."},
                    },
                    "required": ["data_inicio", "data_fim", "turno", "hora_inicio", "hora_fim"],
                    "additionalProperties": False,
                },
            },
            "required": ["clinica", "servico", "data_inicio", "dias", "preferencia"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "consultar_deslocamento_clinicas",
        "description": "Consulta distancia e tempo estimado de deslocamento entre duas clinicas cadastradas usando a matriz logistica da FortCordis.",
        "parameters": {
            "type": "object",
            "properties": {
                "origem": {"type": "string"},
                "destino": {"type": "string"},
                "perfil": {"type": "string", "enum": ["comercial", "plantao"]},
            },
            "required": ["origem", "destino", "perfil"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "relatorio_debitos_pendentes",
        "description": "Gera relatorio de ordens de servico e contas a receber pendentes de uma clinica. As fontes sao separadas para evitar conclusoes incorretas.",
        "parameters": {
            "type": "object",
            "properties": {
                "clinica": {"type": "string"},
                "somente_vencidos": {"type": "boolean"},
            },
            "required": ["clinica", "somente_vencidos"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "consultar_funcionamento_agenda",
        "description": "Consulta se a agenda geral esta aberta ou fechada em uma data e retorna os horarios efetivos, considerando rotina semanal, feriado e excecao. Nao depende de clinica ou servico.",
        "parameters": {
            "type": "object",
            "properties": {
                "data": {"type": "string", "description": "Data YYYY-MM-DD."},
            },
            "required": ["data"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "consultar_clinica_360",
        "description": "Consulta o perfil operacional vivo de uma clinica: agenda, faturamento, debitos, atividade, servicos, contatos institucionais, alertas, preferencias aprovadas, fontes e planos de acao sugeridos. Os planos podem propor missao de leitura, rascunho de contato ou revisao operacional, mas nao executam, enviam ou alteram nada sem aprovacao do admin. Nao retorna dados de pacientes ou tutores.",
        "parameters": {
            "type": "object",
            "properties": {
                "clinica": {"type": "string"},
                "periodo_dias": {"type": "integer", "minimum": 30, "maximum": 365},
            },
            "required": ["clinica", "periodo_dias"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "comparar_clinicas_360",
        "description": "Compara de duas a dez clinicas pelos mesmos indicadores operacionais vivos e explicita a origem dos dados. E somente leitura.",
        "parameters": {
            "type": "object",
            "properties": {
                "clinicas": {
                    "type": "array",
                    "items": {"type": "string"},
                    "minItems": 2,
                    "maxItems": 10,
                },
                "periodo_dias": {"type": "integer", "minimum": 30, "maximum": 365},
            },
            "required": ["clinicas", "periodo_dias"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_excecao_funcionamento_agenda",
        "description": "Prepara uma excecao de funcionamento para uma data especifica, como abrir a agenda amanha ate 18h ou fechar um dia. Preserva a rotina semanal e nunca altera a configuracao sem confirmacao explicita do admin.",
        "parameters": {
            "type": "object",
            "properties": {
                "data": {"type": "string", "description": "Data YYYY-MM-DD."},
                "ativo": {
                    "type": "boolean",
                    "description": "True para abrir a agenda na data; false para fecha-la.",
                },
                "inicio": {
                    "type": ["string", "null"],
                    "description": "Horario inicial HH:MM ou null para preservar o inicio vigente.",
                },
                "fim": {
                    "type": ["string", "null"],
                    "description": "Horario final HH:MM ou null para preservar o fim vigente.",
                },
                "motivo": {
                    "type": ["string", "null"],
                    "maxLength": 300,
                    "description": "Motivo administrativo curto ou null.",
                },
            },
            "required": ["data", "ativo", "inicio", "fim", "motivo"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_criacao_agendamento",
        "description": "Prepara um agendamento ou uma reserva depois de resolver os cadastros e validar as regras reais da agenda. Nunca cria o horario diretamente: gera uma acao pendente para confirmacao explicita do admin.",
        "parameters": {
            "type": "object",
            "properties": {
                "tipo": {"type": "string", "enum": ["agendamento", "reserva"]},
                "origem_atendimento": {
                    "type": "string",
                    "enum": ["clinica_parceira", "domiciliar"],
                },
                "clinica": {
                    "type": ["string", "null"],
                    "description": "Nome da clinica para atendimento em clinica parceira; null para domiciliar.",
                },
                "tutor": {"type": ["string", "null"], "description": "ID do tutor escolhido explicitamente, ex.: #184, ou null. Nunca reutilize uma pessoa somente pelo nome."},
                "paciente": {"type": ["string", "null"], "description": "Nome do paciente ou null apenas para reserva."},
                "servico": {"type": "string"},
                "data": {"type": "string", "description": "Data futura YYYY-MM-DD."},
                "horario": {"type": "string", "description": "Horario HH:MM."},
                "destinatario_mensagem": {"type": "string", "enum": ["clinica", "tutor"]},
                "prazo_confirmacao_horas": {
                    "type": ["number", "null"],
                    "minimum": 0.5,
                    "maximum": 72,
                    "description": "Prazo da reserva em horas; null para usar 3 horas ou para agendamento.",
                },
                "observacoes": {"type": ["string", "null"], "maxLength": 2000},
            },
            "required": [
                "tipo",
                "origem_atendimento",
                "clinica",
                "tutor",
                "paciente",
                "servico",
                "data",
                "horario",
                "destinatario_mensagem",
                "prazo_confirmacao_horas",
                "observacoes",
            ],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_exclusao_agendamento",
        "description": "Prepara a exclusao de um agendamento ja identificado. Esta ferramenta nunca exclui: cria uma acao pendente para confirmacao explicita do admin.",
        "parameters": {
            "type": "object",
            "properties": {
                "agendamento_id": {"type": "integer", "minimum": 1},
                "motivo": {"type": "string", "minLength": 5, "maxLength": 500},
            },
            "required": ["agendamento_id", "motivo"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_vinculo_paciente_reserva",
        "description": "Prepara o vinculo de um paciente e seu tutor a uma reserva ja localizada. Mantem o horario e exige confirmacao explicita do admin; nao cancele nem recrie a reserva para essa finalidade.",
        "parameters": {
            "type": "object",
            "properties": {
                "agendamento_id": {"type": "integer", "minimum": 1},
                "tutor": {"type": "string", "minLength": 1, "description": "ID do tutor escolhido explicitamente, ex.: #184. Nome sozinho nao identifica uma pessoa."},
                "paciente": {"type": "string", "minLength": 1},
            },
            "required": ["agendamento_id", "tutor", "paciente"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "gerar_resumo_executivo",
        "description": "Consolida agenda, faturamento do mes, contas vencidas, reservas proximas do prazo e aprovacoes para uma leitura executiva diaria.",
        "parameters": {
            "type": "object",
            "properties": {"data": {"type": ["string", "null"], "description": "Data YYYY-MM-DD ou null para hoje."}},
            "required": ["data"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_remarcacao_agendamento",
        "description": "Prepara a remarcacao de um agendamento identificado quando data e horario de destino estao definidos. Revalida funcionamento e slot, mas so executa apos confirmacao do admin. Se a causa nao foi informada, use o motivo neutro 'Solicitacao do administrador' e nunca invente justificativa clinica.",
        "parameters": {
            "type": "object",
            "properties": {
                "agendamento_id": {"type": "integer", "minimum": 1},
                "data": {"type": "string"},
                "horario": {"type": "string"},
                "motivo": {"type": "string", "minLength": 3, "maxLength": 500},
            },
            "required": ["agendamento_id", "data", "horario", "motivo"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_cancelamento_agendamento",
        "description": "Prepara o cancelamento de um agendamento identificado pelo fluxo oficial de status. Exige confirmacao explicita.",
        "parameters": {
            "type": "object",
            "properties": {
                "agendamento_id": {"type": "integer", "minimum": 1},
                "motivo": {"type": "string", "minLength": 3, "maxLength": 500},
            },
            "required": ["agendamento_id", "motivo"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "listar_bloqueios_agenda",
        "description": "Lista bloqueios administrativos ativos da agenda em um periodo. Use antes de liberar um bloqueio.",
        "parameters": {
            "type": "object",
            "properties": {
                "data_inicio": {"type": "string"},
                "dias": {"type": "integer", "minimum": 1, "maximum": 31},
            },
            "required": ["data_inicio", "dias"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_bloqueio_agenda",
        "description": "Prepara diretamente um bloqueio futuro quando data, inicio, fim e motivo estao definidos. Nao consulte antes: o bloqueio so passa a valer depois da confirmacao explicita do admin.",
        "parameters": {
            "type": "object",
            "properties": {
                "data": {"type": "string"},
                "inicio": {"type": "string"},
                "fim": {"type": "string"},
                "motivo": {"type": "string", "minLength": 3, "maxLength": 500},
            },
            "required": ["data", "inicio", "fim", "motivo"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_liberacao_bloqueio_agenda",
        "description": "Prepara a liberacao de um bloqueio ativo ja identificado. Exige confirmacao explicita.",
        "parameters": {
            "type": "object",
            "properties": {
                "bloqueio_id": {"type": "string", "minLength": 36, "maxLength": 36},
                "motivo": {"type": "string", "minLength": 3, "maxLength": 500},
            },
            "required": ["bloqueio_id", "motivo"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "solicitar_atualizacao_whatsapps_clinica",
        "description": "Prepara a substituicao da lista de WhatsApps de uma clinica. Preserva os outros dados e exige confirmacao.",
        "parameters": {
            "type": "object",
            "properties": {
                "clinica": {"type": "string"},
                "whatsapps": {"type": "array", "items": {"type": "string"}, "maxItems": 10},
                "motivo": {"type": "string", "minLength": 3, "maxLength": 500},
            },
            "required": ["clinica", "whatsapps", "motivo"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "propor_memoria_operacional",
        "description": "Propoe uma memoria sobre preferencias, regras de trabalho ou convencoes da FortCordis. A memoria so passa a orientar a Mente apos aprovacao do admin.",
        "parameters": {
            "type": "object",
            "properties": {
                "titulo": {"type": "string", "minLength": 3, "maxLength": 180},
                "conteudo": {"type": "string", "minLength": 3, "maxLength": 8000},
                "categoria": {"type": "string", "maxLength": 60},
            },
            "required": ["titulo", "conteudo", "categoria"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "consultar_conhecimento_interno",
        "description": "Pesquisa manuais, modelos e procedimentos que o administrador adicionou a base interna da FortCordis.",
        "parameters": {
            "type": "object",
            "properties": {
                "consulta": {"type": "string", "minLength": 3, "maxLength": 500},
                "limite": {"type": "integer", "minimum": 1, "maximum": 10},
            },
            "required": ["consulta", "limite"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "obter_contexto_laudo",
        "description": "Le o contexto de um laudo e ate cinco laudos anteriores do paciente para apoiar comparacao e completude. Nao modifica nem finaliza o laudo.",
        "parameters": {
            "type": "object",
            "properties": {"laudo_id": {"type": "integer", "minimum": 1}},
            "required": ["laudo_id"],
            "additionalProperties": False,
        },
        "strict": True,
    },
    {
        "type": "function",
        "name": "salvar_rascunho_clinico",
        "description": "Salva uma sugestao clinica em area separada quando titulo e conteudo foram fornecidos ou obtidos do contexto do laudo. Se o pedido nao trouxer conteudo clinico suficiente, use obter_contexto_laudo antes. Nunca altera ou finaliza o laudo oficial.",
        "parameters": {
            "type": "object",
            "properties": {
                "laudo_id": {"type": "integer", "minimum": 1},
                "titulo": {"type": "string", "minLength": 3, "maxLength": 220},
                "conteudo": {"type": "string", "minLength": 20, "maxLength": 60000},
                "alertas": {"type": "array", "items": {"type": "string"}, "maxItems": 20},
                "laudos_fonte_ids": {"type": "array", "items": {"type": "integer"}, "maxItems": 20},
            },
            "required": ["laudo_id", "titulo", "conteudo", "alertas", "laudos_fonte_ids"],
            "additionalProperties": False,
        },
        "strict": True,
    },
]


def tool_result_summary(name: str, result: dict[str, Any]) -> str:
    if not bool(result.get("ok")):
        return str(result.get("error") or "Falha na ferramenta")[:180]
    if name == "analisar_faturamento":
        return f"{result.get('periodo', {}).get('meses', 0)} meses analisados"
    if name == "analisar_servicos_realizados":
        return f"{result.get('resumo', {}).get('ordens_servico', 0)} OS analisada(s)"
    if name == "projetar_faturamento_agenda":
        summary = result.get("resumo") or {}
        return (
            f"{summary.get('agendamentos_considerados', 0)} item(ns), "
            f"R$ {float(summary.get('valor_total_previsto') or 0):.2f} previsto(s)"
        )
    if name == "localizar_agendamentos":
        return f"{result.get('total', 0)} agendamento(s) localizado(s)"
    if name == "verificar_disponibilidade":
        return f"{len(result.get('slots') or [])} slot(s) candidato(s)"
    if name == "consultar_deslocamento_clinicas":
        return f"{result.get('duracao_min', 0)} min de deslocamento estimado"
    if name == "relatorio_debitos_pendentes":
        orders = result.get("ordens_servico_pendentes") or {}
        accounts = result.get("contas_receber_pendentes") or {}
        return f"{orders.get('quantidade', 0)} OS e {accounts.get('quantidade', 0)} conta(s) pendente(s)"
    if name == "consultar_funcionamento_agenda":
        funcionamento = result.get("funcionamento") or {}
        return (
            f"Agenda aberta ate {funcionamento.get('fim')}"
            if funcionamento.get("ativo")
            else "Agenda fechada na data"
        )
    if name == "consultar_clinica_360":
        profile = result.get("profile") or {}
        clinic = profile.get("clinic") or {}
        return f"Perfil 360 de {clinic.get('name', 'clinica')} atualizado"
    if name == "comparar_clinicas_360":
        return f"{len(result.get('items') or [])} clinicas comparadas"
    if name == "solicitar_excecao_funcionamento_agenda":
        if result.get("changed") is False:
            return "A agenda ja possui o funcionamento solicitado"
        return "Aguardando confirmacao para alterar o funcionamento"
    if name == "solicitar_criacao_agendamento":
        return "Aguardando confirmacao para criar o horario"
    if name == "solicitar_exclusao_agendamento":
        return "Aguardando confirmacao do administrador"
    if name == "gerar_resumo_executivo":
        return f"Resumo executivo de {result.get('date')} gerado"
    if name in {
        "solicitar_remarcacao_agendamento",
        "solicitar_cancelamento_agendamento",
        "solicitar_bloqueio_agenda",
        "solicitar_liberacao_bloqueio_agenda",
        "solicitar_atualizacao_whatsapps_clinica",
        "solicitar_vinculo_paciente_reserva",
    }:
        return "Aguardando confirmacao do administrador"
    if name == "listar_bloqueios_agenda":
        return f"{len(result.get('items') or [])} bloqueio(s) ativo(s)"
    if name == "propor_memoria_operacional":
        return "Memoria proposta para revisao do administrador"
    if name == "consultar_conhecimento_interno":
        return f"{result.get('total', 0)} documento(s) relevante(s)"
    if name == "obter_contexto_laudo":
        return "Contexto clinico carregado sem modificar o laudo"
    if name == "salvar_rascunho_clinico":
        return "Rascunho clinico salvo para revisao"
    return "Ferramenta executada"


def tool_result_for_model(name: str, result: dict[str, Any]) -> dict[str, Any]:
    if name == "solicitar_excecao_funcionamento_agenda" and isinstance(result.get("pending_action"), dict):
        action = result["pending_action"]
        target = action.get("target") if isinstance(action.get("target"), dict) else {}
        return {
            "ok": bool(result.get("ok")),
            "requires_approval": bool(result.get("requires_approval")),
            "message": result.get("message"),
            "pending_action": {
                "id": action.get("id"),
                "type": action.get("type"),
                "status": action.get("status"),
                "target": {
                    "data": target.get("data"),
                    "antes": target.get("antes"),
                    "depois": target.get("depois"),
                    "motivo": target.get("motivo"),
                },
            },
        }
    if name != "solicitar_criacao_agendamento" or not isinstance(result.get("pending_action"), dict):
        return result
    action = result["pending_action"]
    target = action.get("target") if isinstance(action.get("target"), dict) else {}
    recipient = (
        target.get("destinatario_mensagem")
        if isinstance(target.get("destinatario_mensagem"), dict)
        else {}
    )
    phones = recipient.get("telefones") if isinstance(recipient.get("telefones"), list) else []
    return {
        "ok": bool(result.get("ok")),
        "requires_approval": bool(result.get("requires_approval")),
        "message": result.get("message"),
        "pending_action": {
            "id": action.get("id"),
            "type": action.get("type"),
            "status": action.get("status"),
            "target": {
                "tipo": target.get("tipo"),
                "status": target.get("status"),
                "inicio": target.get("inicio"),
                "fim": target.get("fim"),
                "reserva_expira_em": target.get("reserva_expira_em"),
                "clinica_nome": target.get("clinica_nome"),
                "servico_nome": target.get("servico_nome"),
                "paciente_nome": target.get("paciente_nome"),
                "tutor_nome": target.get("tutor_nome"),
                "destinatario_mensagem": {
                    "tipo": recipient.get("tipo"),
                    "nome": recipient.get("nome"),
                    "possui_contato": bool(phones),
                    "quantidade_contatos": len(phones),
                },
            },
        },
    }
