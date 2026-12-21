"""Registro das rotas na ordem de resolução da API."""

from fastapi import APIRouter, status

from app.schemas.agendamento import AgendamentoLista, AgendamentoResponse

from . import (
    agendamentos,
    consultas,
    contexto_assistente,
    equipe,
    financeiro,
    ofertas,
    proximidade,
    realtime,
    sugestoes,
    transicoes,
)

router = APIRouter()

router.add_api_route("/{agendamento_id}/equipe", equipe.obter_equipe, methods=["GET"])
router.add_api_route("/{agendamento_id}/equipe", equipe.salvar_equipe, methods=["PUT"])

router.add_api_route(
    "",
    consultas.listar_agendamentos,
    methods=["GET"],
    response_model=AgendamentoLista,
)
router.add_api_route(
    "/relacionados",
    consultas.listar_relacionados_agenda,
    methods=["GET"],
    response_model=dict,
)
router.add_api_route("/resumo-financeiro", financeiro.resumo_financeiro_agenda, methods=["GET"])
router.add_api_route("/configuracao", consultas.obter_configuracao_agenda, methods=["GET"])
router.add_api_route(
    "/assistente/contexto",
    contexto_assistente.obter_contexto_assistente_agenda_readonly,
    methods=["GET"],
)
router.add_api_route(
    "/hoje",
    consultas.agendamentos_hoje,
    methods=["GET"],
    response_model=AgendamentoLista,
)
router.add_api_route("/stream", realtime.stream_agenda, methods=["GET"])
router.add_api_route(
    "/geocode-endereco-tutor",
    consultas.geocode_tutor_para_agendamento,
    methods=["POST"],
)
router.add_api_route("/oportunidades-dia", sugestoes.listar_oportunidades_dia, methods=["POST"])
router.add_api_route("/sugestoes-horario", sugestoes.sugerir_horarios_agenda, methods=["POST"])
router.add_api_route(
    "/assistente/validar-oferta",
    sugestoes.validar_oferta_assistente_agenda,
    methods=["POST"],
)
router.add_api_route(
    "/sugestao-proximidade",
    proximidade.sugerir_agendamento_proximo,
    methods=["POST"],
)
router.add_api_route("/assistente/ofertas", ofertas.orquestrar_ofertas_assistente, methods=["POST"])
router.add_api_route("/assistente/metricas", ofertas.obter_metricas_funil_assistente, methods=["GET"])
router.add_api_route(
    "/assistente/encerramento",
    ofertas.registrar_encerramento_assistente,
    methods=["POST"],
)
router.add_api_route(
    "/{agendamento_id}",
    consultas.obter_agendamento,
    methods=["GET"],
    response_model=AgendamentoResponse,
)
router.add_api_route(
    "",
    agendamentos.criar_agendamento,
    methods=["POST"],
    response_model=AgendamentoResponse,
    status_code=status.HTTP_201_CREATED,
)
router.add_api_route(
    "/{agendamento_id}",
    agendamentos.atualizar_agendamento,
    methods=["PUT"],
    response_model=AgendamentoResponse,
)
router.add_api_route("/{agendamento_id}/status", transicoes.atualizar_status, methods=["PATCH"])
router.add_api_route(
    "/{agendamento_id}/reabilitar-reserva",
    transicoes.reabilitar_reserva_expirada,
    methods=["POST"],
)
router.add_api_route("/{agendamento_id}", agendamentos.deletar_agendamento, methods=["DELETE"])
