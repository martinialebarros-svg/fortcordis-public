"""Previsão de preços em lote e resumo financeiro da agenda."""

import logging
from decimal import Decimal
from typing import Optional

from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.ordem_servico import OrdemServico
from app.models.user import User
from app.services.precos_service import calcular_precos_servicos_em_lote, to_decimal

from . import consultas, horarios, relacionados
from .constantes import LOCAL_TZ, ORIGEM_ATENDIMENTO_DOMICILIAR

logger = logging.getLogger(__package__)


def _calcular_previsoes_agendamentos_em_lote(
    db: Session,
    agendamentos: list[Agendamento],
) -> dict[int, Decimal]:
    """Calcula previsoes da Agenda sem repetir consultas de precificacao por item."""
    previsoes = {int(agendamento.id): Decimal("0.00") for agendamento in agendamentos}
    chaves_por_agendamento: dict[int, tuple[int | None, int, str]] = {}

    for agendamento in agendamentos:
        origem = relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None))
        if not agendamento.servico_id:
            continue
        if origem != ORIGEM_ATENDIMENTO_DOMICILIAR and not agendamento.clinica_id:
            continue

        try:
            servico_id = int(agendamento.servico_id)
            clinica_id = int(agendamento.clinica_id) if agendamento.clinica_id else None
        except (TypeError, ValueError):
            continue
        chaves_por_agendamento[int(agendamento.id)] = (clinica_id, servico_id, origem)

    if not chaves_por_agendamento:
        return previsoes

    try:
        precos = calcular_precos_servicos_em_lote(
            db,
            chaves_por_agendamento.values(),
            tipo_horario="comercial",
            usar_preco_clinica=True,
        )
    except Exception:
        logger.exception("Resumo financeiro da agenda falhou ao carregar precificacao em lote")
        return previsoes

    for agendamento_id, chave in chaves_por_agendamento.items():
        previsoes[agendamento_id] = to_decimal(precos.get(chave))

    return previsoes


def resumo_financeiro_agenda(
    data: Optional[str] = None,
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    origem_atendimento: Optional[str] = None,
    clinica_id: Optional[int] = None,
    servico_id: Optional[int] = None,
    paciente_id: Optional[int] = None,
    paciente_nome: Optional[str] = None,
    tutor_nome: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Resumo financeiro da agenda para admin (realizado x agendado)."""
    if not current_user.tem_papel("admin"):
        raise HTTPException(status_code=403, detail="Apenas administradores podem acessar este resumo.")

    if data:
        inicio = horarios._extract_date_filter(data)
        fim = inicio
    else:
        inicio = horarios._extract_date_filter(data_inicio)
        fim = horarios._extract_date_filter(data_fim)

    if not inicio:
        hoje = horarios._agora(LOCAL_TZ).date().isoformat()
        inicio = hoje
    if not fim:
        fim = inicio

    query_agendamentos = consultas._aplicar_filtros_lista_agenda(
        db.query(Agendamento),
        data_inicio=inicio,
        data_fim=fim,
        status=None,
        origem_atendimento=origem_atendimento,
        clinica_id=clinica_id,
        servico_id=servico_id,
        paciente_id=paciente_id,
        paciente_nome=paciente_nome,
        tutor_nome=tutor_nome,
        clinica_nome=None,
        servico_nome=None,
    )
    agendamentos = query_agendamentos.all()

    ids_agendamento = [ag.id for ag in agendamentos]
    mapa_os: dict[int, OrdemServico] = {}
    if ids_agendamento:
        ordens = (
            db.query(OrdemServico)
            .filter(
                OrdemServico.agendamento_id.in_(ids_agendamento),
                OrdemServico.status != "Cancelado",
            )
            .order_by(OrdemServico.id.desc())
            .all()
        )
        for os_data in ordens:
            if os_data.agendamento_id not in mapa_os:
                mapa_os[os_data.agendamento_id] = os_data

    agendamentos_sem_valor_na_os = [
        agendamento
        for agendamento in agendamentos
        if not (
            mapa_os.get(agendamento.id)
            and mapa_os[agendamento.id].valor_final is not None
        )
    ]
    previsoes_por_agendamento = _calcular_previsoes_agendamentos_em_lote(
        db,
        agendamentos_sem_valor_na_os,
    )

    valor_realizado = Decimal("0.00")
    valor_agendado = Decimal("0.00")
    qtd_realizados = 0
    qtd_agendados = 0

    for ag in agendamentos:
        os_vinculada = mapa_os.get(ag.id)
        valor_base = (
            to_decimal(os_vinculada.valor_final)
            if os_vinculada and os_vinculada.valor_final is not None
            else previsoes_por_agendamento.get(int(ag.id), Decimal("0.00"))
        )

        if ag.status == "Realizado":
            qtd_realizados += 1
            valor_realizado += valor_base
        elif ag.status in ("Agendado", "Reservado", "Confirmado", "Em atendimento"):
            qtd_agendados += 1
            valor_agendado += valor_base

    return {
        "data_inicio": inicio,
        "data_fim": fim,
        "qtd_realizados": qtd_realizados,
        "qtd_agendados": qtd_agendados,
        "valor_realizado": float(valor_realizado),
        "valor_agendado": float(valor_agendado),
    }
