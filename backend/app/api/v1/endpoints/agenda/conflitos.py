"""Detecção de sobreposição e validação de disponibilidade do horário."""

from typing import Optional

from fastapi import HTTPException
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.models.agendamento import Agendamento
from app.services.agenda_sobreposicao import (
    assinatura as assinatura_sobreposicao,
)
from app.services.agenda_sobreposicao import (
    ler_concessao as ler_concessao_sobreposicao,
)
from app.services.agenda_sobreposicao import (
    validar_conflitos as validar_conflitos_sobreposicao,
)

from . import excecoes, horarios, operacao, relacionados
from .constantes import AGENDA_STATUS_BLOQUEIAM_SLOT


def _escopo_sobreposicao(item: Agendamento) -> str:
    inicio = horarios._to_local_naive(horarios._coerce_datetime(item.inicio))
    fim = horarios._to_local_naive(horarios._coerce_datetime(item.fim))
    return assinatura_sobreposicao({
        "rota": excecoes._fingerprint_escopo_deslocamento(item),
        "inicio": inicio.isoformat() if inicio else None,
        "fim": fim.isoformat() if fim else None,
    })


def _validar_slot_disponivel(
    db: Session,
    agendamento: Agendamento,
    *,
    agendamento_id_excluir: Optional[int] = None,
    confirmar_slot_reserva_expirada: bool = False,
    detalhar_sobreposicao: bool = False,
    **confirmacao_sobreposicao,
) -> list[Agendamento]:
    agenda_api._expirar_reservas_vencidas(db)
    status_atual = (str(agendamento.status or "").strip() or "Agendado")
    if status_atual not in AGENDA_STATUS_BLOQUEIAM_SLOT:
        return []

    inicio_local, fim_local = horarios._intervalo_local_agendamento(agendamento)
    if inicio_local is None:
        raise HTTPException(status_code=422, detail="Horario de inicio invalido para validar disponibilidade.")
    if fim_local is None:
        raise HTTPException(status_code=422, detail="Nao foi possivel validar disponibilidade do horario informado.")

    if fim_local <= inicio_local:
        raise HTTPException(status_code=422, detail="Horario final invalido para validar disponibilidade.")

    for bloqueio in operacao._listar_bloqueios_ativos(db):
        bloqueio_inicio = horarios._to_local_naive(horarios._coerce_datetime(bloqueio.inicio))
        bloqueio_fim = horarios._to_local_naive(horarios._coerce_datetime(bloqueio.fim))
        if bloqueio_inicio is None or bloqueio_fim is None:
            continue
        if inicio_local < bloqueio_fim and fim_local > bloqueio_inicio:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Horario indisponivel: o slot esta bloqueado "
                    f"de {bloqueio_inicio.strftime('%d/%m/%Y %H:%M')} a "
                    f"{bloqueio_fim.strftime('%d/%m/%Y %H:%M')} "
                    f"({str(bloqueio.motivo or 'bloqueio administrativo')})."
                ),
            )

    data_referencia = inicio_local.date().isoformat()
    data_sem_vazio = func.nullif(func.trim(Agendamento.data), "")

    query_expiradas = (
        db.query(Agendamento)
        .filter(Agendamento.status == "Expirado")
        .filter(
            or_(
                data_sem_vazio == data_referencia,
                and_(
                    data_sem_vazio.is_(None),
                    func.date(Agendamento.inicio) == data_referencia,
                ),
            )
        )
    )
    if agendamento_id_excluir is not None:
        query_expiradas = query_expiradas.filter(Agendamento.id != agendamento_id_excluir)

    reservas_expiradas_sobrepostas: list[Agendamento] = []
    for expirada in query_expiradas.all():
        inicio_expirada, fim_expirada = horarios._intervalo_local_agendamento(expirada)
        if inicio_expirada is None or fim_expirada is None:
            continue
        if inicio_local < fim_expirada and fim_local > inicio_expirada:
            reservas_expiradas_sobrepostas.append(expirada)

    query = (
        db.query(Agendamento)
        .filter(Agendamento.status.in_(AGENDA_STATUS_BLOQUEIAM_SLOT))
        .filter(
            or_(
                data_sem_vazio == data_referencia,
                and_(
                    Agendamento.inicio < horarios._to_local_aware(fim_local),
                    Agendamento.fim > horarios._to_local_aware(inicio_local),
                ),
                and_(
                    data_sem_vazio.is_(None),
                    func.date(Agendamento.inicio) == data_referencia,
                ),
            )
        )
    )
    if agendamento_id_excluir is not None:
        query = query.filter(Agendamento.id != agendamento_id_excluir)

    escopo = _escopo_sobreposicao(agendamento)
    assinatura_candidato = (
        assinatura_sobreposicao({"id": agendamento.id, "escopo": escopo})
        if agendamento.id is not None else None
    )
    conflitos_sobreposicao = []
    for existente in query.all():
        inicio_existente_local, fim_existente_local = horarios._intervalo_local_agendamento(existente)
        if inicio_existente_local is None:
            continue
        if fim_existente_local is None:
            continue

        sobrepoe = inicio_local < fim_existente_local and fim_local > inicio_existente_local
        if not sobrepoe:
            continue

        escopo_existente = _escopo_sobreposicao(existente)
        concessao_existente = ler_concessao_sobreposicao(existente)
        conflitos_sobreposicao.append({
            "id": existente.id,
            "paciente": str(existente.paciente or "").strip(),
            "inicio": inicio_existente_local.isoformat(),
            "fim": fim_existente_local.isoformat(),
            "assinatura": assinatura_sobreposicao({
                "id": existente.id, "escopo": escopo_existente,
            }),
            # O atendimento original também pode seguir no mesmo horário.
            "autorizado_pelo_existente": (
                assinatura_candidato is not None
                and concessao_existente.get("escopo") == escopo_existente
                and assinatura_candidato in concessao_existente.get("conflitos", [])
            ),
        })

    try:
        validar_conflitos_sobreposicao(
            agendamento, escopo, conflitos_sobreposicao,
            **confirmacao_sobreposicao,
        )
    except HTTPException as exc:
        # PATCH de status/reabilitacao e clientes legados conservam mensagem
        # textual. POST/PUT retornam o contrato de revisao para admin.
        if not detalhar_sobreposicao and exc.status_code == 409 and isinstance(exc.detail, dict):
            raise HTTPException(409, exc.detail["mensagem"]) from exc
        raise

    if reservas_expiradas_sobrepostas and not confirmar_slot_reserva_expirada:
        reservas_detalhes = []
        for expirada in reservas_expiradas_sobrepostas:
            inicio_expirada, fim_expirada = horarios._intervalo_local_agendamento(expirada)
            related_expirada = relacionados._fetch_related_names(db, expirada)
            prazo_expirado = horarios._to_local_naive(
                horarios._coerce_datetime(getattr(expirada, "reserva_expira_em", None))
            )
            reservas_detalhes.append(
                {
                    "id": expirada.id,
                    "clinica": related_expirada.get("clinica_nome") or expirada.clinica or "Clinica nao informada",
                    "paciente": related_expirada.get("paciente_nome") or expirada.paciente or "Pendente",
                    "tutor": related_expirada.get("tutor_nome") or expirada.tutor or "Pendente",
                    "telefone": related_expirada.get("tutor_telefone") or expirada.telefone or "",
                    "inicio": inicio_expirada.isoformat() if inicio_expirada else None,
                    "fim": fim_expirada.isoformat() if fim_expirada else None,
                    "reserva_expira_em": prazo_expirado.isoformat() if prazo_expirado else None,
                }
            )
        raise HTTPException(
            status_code=409,
            detail={
                "codigo": "CONFIRMACAO_SLOT_RESERVA_EXPIRADA",
                "mensagem": (
                    "Este horario teve uma reserva expirada. Antes de reutiliza-lo, "
                    "revise as mensagens do WhatsApp e confirme que a clinica nao enviou "
                    "os dados do tutor ou do pet apos o vencimento."
                ),
                "confirmavel": True,
                "reservas_expiradas": reservas_detalhes,
            },
        )

    return reservas_expiradas_sobrepostas
