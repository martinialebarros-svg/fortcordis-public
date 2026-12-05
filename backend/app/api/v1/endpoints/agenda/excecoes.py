"""Escopo, concessão e invalidação de exceções de deslocamento."""

import hashlib

from app.models.agendamento import Agendamento
from app.models.user import User

from . import horarios
from .constantes import ORIGEM_ATENDIMENTO_DOMICILIAR, ORIGEM_ATENDIMENTO_PADRAO

EXCECAO_DESLOCAMENTO_MOTIVO_PADRAO = "Excecao de conflito de rota confirmada por admin."

EXCECAO_DESLOCAMENTO_CAMPOS = (
    "excecao_deslocamento_concedida_em",
    "excecao_deslocamento_concedida_por_id",
    "excecao_deslocamento_concedida_por_nome",
    "excecao_deslocamento_motivo",
    "excecao_deslocamento_escopo",
)


def _fingerprint_escopo_deslocamento(agendamento: Agendamento) -> str:
    """Assinatura da rota aprovada quando o admin concedeu a excecao.

    A excecao vale para aquele trecho de rota especifico, nao para o
    agendamento em geral: se horario, destino (clinica ou endereco do
    domiciliar) ou servico mudarem, a assinatura muda e a excecao persistida
    para de ser aplicada, para nao mascarar um conflito de rota novo.

    Paciente e tutor entram na assinatura apenas no domiciliar, onde definem o
    endereco de destino. Em clinica parceira eles nao afetam a rota - e uma
    reserva costuma receber esses dados depois da concessao, no fluxo normal de
    confirmacao tardia, que nao deve invalidar a excecao.
    """
    inicio = horarios._to_local_naive(horarios._coerce_datetime(getattr(agendamento, "inicio", None)))
    fim = horarios._to_local_naive(horarios._coerce_datetime(getattr(agendamento, "fim", None)))
    origem = str(getattr(agendamento, "origem_atendimento", "") or "").strip().lower()
    origem = origem or ORIGEM_ATENDIMENTO_PADRAO
    partes = [
        inicio.isoformat(timespec="minutes") if inicio else "-",
        fim.isoformat(timespec="minutes") if fim else "-",
        str(int(getattr(agendamento, "clinica_id", 0) or 0)),
        str(int(getattr(agendamento, "servico_id", 0) or 0)),
        origem,
    ]
    if origem == ORIGEM_ATENDIMENTO_DOMICILIAR:
        partes.extend(
            [
                str(int(getattr(agendamento, "paciente_id", 0) or 0)),
                str(int(getattr(agendamento, "tutor_id", 0) or 0)),
            ]
        )
    return hashlib.sha256("|".join(partes).encode("utf-8")).hexdigest()


def _excecao_deslocamento_ativa(agendamento: Agendamento) -> bool:
    """True quando existe excecao concedida e ainda valida para a rota atual."""
    concedida_em = horarios._coerce_datetime(getattr(agendamento, "excecao_deslocamento_concedida_em", None))
    escopo = str(getattr(agendamento, "excecao_deslocamento_escopo", "") or "").strip()
    if concedida_em is None or not escopo:
        return False
    return escopo == _fingerprint_escopo_deslocamento(agendamento)


def _conceder_excecao_deslocamento(
    agendamento: Agendamento,
    *,
    current_user: User,
    motivo: str = "",
) -> None:
    agendamento.excecao_deslocamento_concedida_em = horarios._agora()
    agendamento.excecao_deslocamento_concedida_por_id = getattr(current_user, "id", None)
    agendamento.excecao_deslocamento_concedida_por_nome = getattr(current_user, "nome", None)
    agendamento.excecao_deslocamento_motivo = (
        str(motivo or "").strip() or EXCECAO_DESLOCAMENTO_MOTIVO_PADRAO
    )
    agendamento.excecao_deslocamento_escopo = _fingerprint_escopo_deslocamento(agendamento)


def _limpar_excecao_deslocamento(agendamento: Agendamento) -> bool:
    if not any(getattr(agendamento, campo, None) for campo in EXCECAO_DESLOCAMENTO_CAMPOS):
        return False
    for campo in EXCECAO_DESLOCAMENTO_CAMPOS:
        setattr(agendamento, campo, None)
    return True


def _descartar_excecao_deslocamento_obsoleta(agendamento: Agendamento) -> bool:
    """Zera a concessao quando a rota aprovada nao existe mais."""
    escopo = str(getattr(agendamento, "excecao_deslocamento_escopo", "") or "").strip()
    if not escopo or escopo == _fingerprint_escopo_deslocamento(agendamento):
        return False
    return _limpar_excecao_deslocamento(agendamento)
