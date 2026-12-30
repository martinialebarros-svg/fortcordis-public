"""Ferramentas de análise do assistente de IA, só de leitura: faturamento
recebido por mês, serviços realizados, projeção do faturamento da agenda e
relatório de débitos pendentes.

Antes ficavam em app/services/assistente_ia_tools.py, que continua
reexportando todos os nomes; o texto de cada função é o mesmo.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy import func

from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.financeiro import ContaReceber, Transacao
from app.models.ordem_servico import OrdemServico
from app.models.servico import Servico
from app.models.tabela_preco import TabelaPreco
from app.services.precos_service import calcular_preco_servico
from app.services.assistente_ia_tool_base import (
    LOCAL_TZ,
    AssistenteIAToolContext,
    _normalize_text,
    _resolve_named_record,
    _parse_iso_date,
    _as_local_datetime,
)


FORECAST_APPOINTMENT_STATUSES = {
    "Agendado",
    "Reservado",
    "Confirmado",
    "Em atendimento",
}


def _first_day_shifted(reference: date, month_delta: int) -> date:
    absolute_month = (reference.year * 12 + reference.month - 1) + month_delta
    year, month_zero = divmod(absolute_month, 12)
    return date(year, month_zero + 1, 1)


def analisar_faturamento(
    ctx: AssistenteIAToolContext,
    *,
    meses: int,
    clinica: Optional[str],
) -> dict[str, Any]:
    meses = max(2, min(24, int(meses or 5)))
    clinica_obj: Optional[Clinica] = None
    if str(clinica or "").strip():
        clinica_obj, error = _resolve_named_record(
            ctx.db,
            Clinica,
            str(clinica),
            entity_label="clinica",
        )
        if error:
            return error

    hoje = datetime.now(LOCAL_TZ).date()
    primeiro_mes = _first_day_shifted(hoje.replace(day=1), -(meses - 1))
    series: list[dict[str, Any]] = []

    for offset in range(meses):
        inicio = _first_day_shifted(primeiro_mes, offset)
        proximo = _first_day_shifted(inicio, 1)
        fim = min(hoje, proximo - timedelta(days=1))
        filtros = [
            Transacao.tipo == "entrada",
            Transacao.status.in_(["Recebido", "Pago"]),
            func.date(Transacao.data_transacao) >= inicio.isoformat(),
            func.date(Transacao.data_transacao) < proximo.isoformat(),
        ]
        if clinica_obj is not None:
            filtros.append(Transacao.clinica_id == clinica_obj.id)

        total, quantidade, taxas = (
            ctx.db.query(
                func.coalesce(func.sum(Transacao.valor_final), 0),
                func.count(Transacao.id),
                func.coalesce(func.sum(Transacao.valor_taxa), 0),
            )
            .filter(*filtros)
            .one()
        )
        total_float = round(float(total or 0), 2)
        taxas_float = round(float(taxas or 0), 2)
        item = {
            "competencia": inicio.strftime("%Y-%m"),
            "inicio": inicio.isoformat(),
            "fim": fim.isoformat(),
            "parcial": inicio.year == hoje.year and inicio.month == hoje.month,
            "faturamento_liquido": total_float,
            "taxas": taxas_float,
            "recebimentos": int(quantidade or 0),
            "ticket_medio": round(total_float / int(quantidade), 2) if quantidade else 0.0,
            "variacao_percentual": None,
        }
        if series and float(series[-1]["faturamento_liquido"]) != 0:
            previous = float(series[-1]["faturamento_liquido"])
            item["variacao_percentual"] = round(((total_float - previous) / previous) * 100, 2)
        series.append(item)

    total_periodo = round(sum(float(item["faturamento_liquido"]) for item in series), 2)
    values = [float(item["faturamento_liquido"]) for item in series]
    best = max(series, key=lambda item: float(item["faturamento_liquido"])) if series else None
    worst = min(series, key=lambda item: float(item["faturamento_liquido"])) if series else None
    crescimento = None
    if len(values) >= 2 and values[0] != 0:
        crescimento = round(((values[-1] - values[0]) / values[0]) * 100, 2)

    return {
        "ok": True,
        "fonte": "transacoes recebidas do modulo financeiro",
        "clinica": (
            {"id": int(clinica_obj.id), "nome": str(clinica_obj.nome)}
            if clinica_obj is not None
            else None
        ),
        "periodo": {
            "meses": meses,
            "inicio": primeiro_mes.isoformat(),
            "fim": hoje.isoformat(),
            "mes_atual_parcial": True,
        },
        "resumo": {
            "faturamento_total": total_periodo,
            "media_mensal": round(total_periodo / meses, 2),
            "crescimento_primeiro_ultimo_percentual": crescimento,
            "melhor_mes": best,
            "menor_mes": worst,
        },
        "serie_mensal": series,
    }


def analisar_servicos_realizados(
    ctx: AssistenteIAToolContext,
    *,
    data_inicio: str,
    data_fim: str,
    clinica: Optional[str],
) -> dict[str, Any]:
    try:
        inicio = _parse_iso_date(data_inicio)
        fim = _parse_iso_date(data_fim)
    except ValueError as exc:
        return {"ok": False, "error": str(exc)}
    if fim < inicio:
        return {"ok": False, "error": "A data final nao pode ser anterior a data inicial."}
    if (fim - inicio).days > 366:
        return {"ok": False, "error": "O periodo deve ter no maximo 367 dias."}

    clinica_obj: Optional[Clinica] = None
    if str(clinica or "").strip():
        clinica_obj, error = _resolve_named_record(
            ctx.db,
            Clinica,
            str(clinica),
            entity_label="clinica",
        )
        if error:
            return error

    filters = [
        func.date(OrdemServico.data_atendimento) >= inicio.isoformat(),
        func.date(OrdemServico.data_atendimento) <= fim.isoformat(),
        func.lower(func.coalesce(OrdemServico.status, "")) != "cancelado",
    ]
    if clinica_obj is not None:
        filters.append(OrdemServico.clinica_id == clinica_obj.id)
    orders = (
        ctx.db.query(OrdemServico)
        .filter(*filters)
        .order_by(OrdemServico.data_atendimento.asc(), OrdemServico.id.asc())
        .limit(5000)
        .all()
    )

    clinic_ids = {int(item.clinica_id) for item in orders if item.clinica_id}
    service_ids = {int(item.servico_id) for item in orders if item.servico_id}
    clinic_map = {
        int(item.id): str(item.nome)
        for item in ctx.db.query(Clinica).filter(Clinica.id.in_(clinic_ids)).all()
    } if clinic_ids else {}
    service_map = {
        int(item.id): str(item.nome)
        for item in ctx.db.query(Servico).filter(Servico.id.in_(service_ids)).all()
    } if service_ids else {}

    def aggregate(key_for: Any) -> list[dict[str, Any]]:
        grouped: dict[str, dict[str, Any]] = {}
        for order in orders:
            key = str(key_for(order) or "Nao informado")
            item = grouped.setdefault(key, {"nome": key, "quantidade": 0, "valor": 0.0})
            item["quantidade"] += 1
            item["valor"] = round(float(item["valor"]) + float(order.valor_final or 0), 2)
        return sorted(grouped.values(), key=lambda item: (-float(item["valor"]), str(item["nome"])))

    total = round(sum(float(item.valor_final or 0) for item in orders), 2)
    by_status = aggregate(lambda item: str(item.status or "Nao informado"))
    by_clinic = aggregate(
        lambda item: clinic_map.get(int(item.clinica_id), "Sem clinica")
        if item.clinica_id
        else "Sem clinica"
    )
    by_service = aggregate(
        lambda item: service_map.get(int(item.servico_id), f"Servico #{item.servico_id}")
        if item.servico_id
        else "Servico nao informado"
    )
    return {
        "ok": True,
        "fonte": "ordens de servico por data de atendimento, excluindo status Cancelado",
        "periodo": {"inicio": inicio.isoformat(), "fim": fim.isoformat()},
        "clinica": (
            {"id": int(clinica_obj.id), "nome": str(clinica_obj.nome)}
            if clinica_obj is not None
            else None
        ),
        "resumo": {
            "ordens_servico": len(orders),
            "valor_servicos_realizados": total,
            "ticket_medio": round(total / len(orders), 2) if orders else 0.0,
        },
        "por_status": by_status,
        "por_clinica": by_clinic[:25],
        "por_servico": by_service[:25],
        "truncado": len(orders) >= 5000,
        "aviso": "Este valor mede servicos realizados pelas ordens de servico, independentemente do recebimento financeiro.",
    }


def projetar_faturamento_agenda(
    ctx: AssistenteIAToolContext,
    *,
    data: str,
    clinica: Optional[str],
) -> dict[str, Any]:
    try:
        data_ref = _parse_iso_date(data)
    except ValueError as exc:
        return {"ok": False, "error": str(exc)}

    clinica_obj: Optional[Clinica] = None
    if str(clinica or "").strip():
        clinica_obj, error = _resolve_named_record(
            ctx.db,
            Clinica,
            str(clinica),
            entity_label="clinica",
        )
        if error:
            return error

    query = ctx.db.query(Agendamento).filter(
        func.date(Agendamento.inicio) == data_ref.isoformat(),
        Agendamento.status.in_(sorted(FORECAST_APPOINTMENT_STATUSES)),
    )
    if clinica_obj is not None:
        query = query.filter(Agendamento.clinica_id == clinica_obj.id)
    appointments = (
        query
        .order_by(Agendamento.inicio.asc(), Agendamento.id.asc())
        .limit(1000)
        .all()
    )

    clinic_ids = {int(item.clinica_id) for item in appointments if item.clinica_id}
    service_ids = {int(item.servico_id) for item in appointments if item.servico_id}
    appointment_ids = [int(item.id) for item in appointments]
    clinic_map = {
        int(item.id): item
        for item in ctx.db.query(Clinica).filter(Clinica.id.in_(clinic_ids)).all()
    } if clinic_ids else {}
    service_map = {
        int(item.id): item
        for item in ctx.db.query(Servico).filter(Servico.id.in_(service_ids)).all()
    } if service_ids else {}
    table_names = {
        int(item.id): str(item.nome)
        for item in ctx.db.query(TabelaPreco).all()
    }
    fallback_table_names = {
        1: "Clinicas Fortaleza",
        2: "Regiao Metropolitana",
        3: "Domiciliar",
        4: "Personalizado",
    }

    orders_by_appointment: dict[int, OrdemServico] = {}
    if appointment_ids:
        orders = (
            ctx.db.query(OrdemServico)
            .filter(
                OrdemServico.agendamento_id.in_(appointment_ids),
                func.lower(func.coalesce(OrdemServico.status, "")) != "cancelado",
            )
            .order_by(OrdemServico.id.desc())
            .all()
        )
        for order in orders:
            if order.agendamento_id:
                orders_by_appointment.setdefault(int(order.agendamento_id), order)

    items: list[dict[str, Any]] = []
    total_scheduled = 0.0
    total_reserved = 0.0
    without_price = 0
    by_clinic: dict[str, dict[str, Any]] = {}
    by_service: dict[str, dict[str, Any]] = {}
    by_status: dict[str, dict[str, Any]] = {}

    def add_group(
        groups: dict[str, dict[str, Any]],
        name: str,
        value: Optional[float],
    ) -> None:
        group = groups.setdefault(
            name,
            {"nome": name, "quantidade": 0, "valor_previsto": 0.0, "sem_valor": 0},
        )
        group["quantidade"] += 1
        if value is None:
            group["sem_valor"] += 1
        else:
            group["valor_previsto"] = round(float(group["valor_previsto"]) + value, 2)

    for appointment in appointments:
        clinic_record = (
            clinic_map.get(int(appointment.clinica_id))
            if appointment.clinica_id
            else None
        )
        service_record = (
            service_map.get(int(appointment.servico_id))
            if appointment.servico_id
            else None
        )
        clinic_name = (
            str(clinic_record.nome)
            if clinic_record is not None
            else str(appointment.clinica or "Atendimento domiciliar")
        )
        service_name = (
            str(service_record.nome)
            if service_record is not None
            else str(appointment.servico or "Servico nao informado")
        )
        table_id = int(clinic_record.tabela_preco_id or 1) if clinic_record is not None else 3
        table_name = table_names.get(table_id) or fallback_table_names.get(
            table_id,
            f"Tabela #{table_id}",
        )
        linked_order = orders_by_appointment.get(int(appointment.id))
        value: Optional[float] = None
        price_source: Optional[str] = None
        price_error: Optional[str] = None

        if linked_order is not None and linked_order.valor_final is not None:
            value = round(float(linked_order.valor_final), 2)
            price_source = "ordem_de_servico_vinculada"
        elif service_record is not None and (
            clinic_record is not None
            or _normalize_text(appointment.origem_atendimento) == "domiciliar"
        ):
            try:
                calculated = calcular_preco_servico(
                    db=ctx.db,
                    clinica_id=int(clinic_record.id) if clinic_record is not None else None,
                    servico_id=int(service_record.id),
                    tipo_horario="comercial",
                    usar_preco_clinica=True,
                    origem_atendimento=appointment.origem_atendimento,
                )
                value = round(float(calculated), 2)
                price_source = "regra_oficial_de_precos"
            except HTTPException as exc:
                price_error = str(exc.detail)
        else:
            price_error = "Clinica ou servico sem cadastro vinculado."

        if value is None:
            without_price += 1
        elif str(appointment.status) == "Reservado":
            total_reserved = round(total_reserved + value, 2)
        else:
            total_scheduled = round(total_scheduled + value, 2)

        local_start = _as_local_datetime(appointment.inicio)
        item = {
            "agendamento_id": int(appointment.id),
            "horario": local_start.strftime("%H:%M") if local_start else str(appointment.hora or ""),
            "status": str(appointment.status),
            "clinica": clinic_name,
            "tabela_preco": table_name,
            "servico": service_name,
            "valor_previsto": value,
            "fonte_valor": price_source,
        }
        if price_error:
            item["erro_preco"] = price_error
        items.append(item)
        add_group(by_clinic, clinic_name, value)
        add_group(by_service, service_name, value)
        add_group(by_status, str(appointment.status), value)

    total = round(total_scheduled + total_reserved, 2)

    def sorted_groups(groups: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
        return sorted(
            groups.values(),
            key=lambda item: (-float(item["valor_previsto"]), str(item["nome"])),
        )

    return {
        "ok": True,
        "fonte": (
            "agenda ativa, ordens de servico vinculadas e regra oficial de precos; "
            "preco negociado da clinica tem prioridade sobre a tabela regional"
        ),
        "data": data_ref.isoformat(),
        "clinica": (
            {"id": int(clinica_obj.id), "nome": str(clinica_obj.nome)}
            if clinica_obj is not None
            else None
        ),
        "resumo": {
            "agendamentos_considerados": len(appointments),
            "agendados_confirmados_ou_em_atendimento": sum(
                1 for item in appointments if str(item.status) != "Reservado"
            ),
            "reservas": sum(1 for item in appointments if str(item.status) == "Reservado"),
            "valor_agendado": total_scheduled,
            "valor_reservado": total_reserved,
            "valor_total_previsto": total,
            "sem_valor_configurado": without_price,
            "ticket_medio_previsto": round(total / (len(appointments) - without_price), 2)
            if len(appointments) > without_price
            else 0.0,
        },
        "por_status": sorted_groups(by_status),
        "por_clinica": sorted_groups(by_clinic),
        "por_servico": sorted_groups(by_service),
        "itens": items,
        "truncado": len(appointments) >= 1000,
        "dados_pessoais_incluidos": False,
        "premissas": [
            "Agendado, Confirmado, Em atendimento e Reservado entram na projecao.",
            "Reservas ficam separadas porque ainda dependem de confirmacao.",
            "Na ausencia de OS vinculada, aplica-se o preco comercial oficial vigente.",
            "O total e previsao de producao da agenda, nao valor ja recebido.",
        ],
        "aviso": (
            "Cancelamentos, faltas, descontos e alteracoes posteriores podem mudar o valor realizado."
        ),
    }


def relatorio_debitos_pendentes(
    ctx: AssistenteIAToolContext,
    *,
    clinica: str,
    somente_vencidos: bool,
) -> dict[str, Any]:
    clinica_obj, error = _resolve_named_record(
        ctx.db,
        Clinica,
        clinica,
        entity_label="clinica",
    )
    if error:
        return error

    hoje = datetime.now(LOCAL_TZ).date()
    os_query = ctx.db.query(OrdemServico).filter(
        OrdemServico.clinica_id == clinica_obj.id,
        OrdemServico.status == "Pendente",
    )
    if somente_vencidos:
        os_query = os_query.filter(func.date(OrdemServico.data_atendimento) <= hoje.isoformat())
    orders = os_query.order_by(OrdemServico.data_atendimento.asc(), OrdemServico.id.asc()).limit(200).all()

    service_ids = {int(item.servico_id) for item in orders if item.servico_id}
    service_map = {
        int(item.id): str(item.nome)
        for item in ctx.db.query(Servico).filter(Servico.id.in_(service_ids)).all()
    } if service_ids else {}
    order_items: list[dict[str, Any]] = []
    for item in orders:
        atendimento = _as_local_datetime(item.data_atendimento)
        atendimento_data = atendimento.date() if atendimento else None
        order_items.append(
            {
                "ordem_servico_id": int(item.id),
                "numero_os": str(item.numero_os),
                "data_atendimento": atendimento_data.isoformat() if atendimento_data else None,
                "dias_pendente": max(0, (hoje - atendimento_data).days) if atendimento_data else None,
                "servico": service_map.get(int(item.servico_id), f"Servico #{item.servico_id}"),
                "valor": round(float(item.valor_final or 0), 2),
            }
        )

    account_query = ctx.db.query(ContaReceber).filter(
        ContaReceber.clinica_id == clinica_obj.id,
        ContaReceber.status.in_(["Pendente", "Atrasado"]),
    )
    if somente_vencidos:
        account_query = account_query.filter(func.date(ContaReceber.data_vencimento) < hoje.isoformat())
    accounts = account_query.order_by(ContaReceber.data_vencimento.asc(), ContaReceber.id.asc()).limit(200).all()
    account_items: list[dict[str, Any]] = []
    for item in accounts:
        due = _as_local_datetime(item.data_vencimento)
        due_date = due.date() if due else None
        account_items.append(
            {
                "conta_receber_id": int(item.id),
                "descricao": str(item.descricao or ""),
                "cliente": str(item.cliente or "") or None,
                "vencimento": due_date.isoformat() if due_date else None,
                "dias_em_atraso": max(0, (hoje - due_date).days) if due_date else None,
                "status": str(item.status or "Pendente"),
                "valor": round(float(item.valor or 0), 2),
            }
        )

    total_orders = round(sum(float(item["valor"]) for item in order_items), 2)
    total_accounts = round(sum(float(item["valor"]) for item in account_items), 2)
    return {
        "ok": True,
        "clinica": {"id": int(clinica_obj.id), "nome": str(clinica_obj.nome)},
        "data_referencia": hoje.isoformat(),
        "somente_vencidos": bool(somente_vencidos),
        "ordens_servico_pendentes": {
            "quantidade": len(order_items),
            "total": total_orders,
            "items": order_items[:100],
            "truncado": len(order_items) > 100,
        },
        "contas_receber_pendentes": {
            "quantidade": len(account_items),
            "total": total_accounts,
            "items": account_items[:100],
            "truncado": len(account_items) > 100,
        },
        "total_estimado_sem_deduplicacao": round(total_orders + total_accounts, 2),
        "aviso": "Ordens de servico e contas a receber sao fontes separadas e podem representar o mesmo debito; apresente os subtotais antes do total estimado.",
    }
