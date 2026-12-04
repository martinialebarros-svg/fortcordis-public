"""Acesso de leitura do assistente, período autorizado e resumo operacional."""

import os
import secrets
from datetime import date, datetime, timedelta
from typing import Any, Optional

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.core.config import settings
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.servico import Servico

from . import (
    consultas,
    disponibilidade,
    funcionamento,
    horarios,
    relacionados,
)
from .constantes import (
    AGENDA_STATUS_NAO_ANCORA,
    AGENDA_STATUS_PERMITIDOS,
    ASSISTENTE_AGENDA_DEFAULT_MAX_WINDOW_DAYS,
    ASSISTENTE_AGENDA_DEFAULT_WINDOW_DAYS,
    ASSISTENTE_AGENDA_HARD_MAX_WINDOW_DAYS,
    ASSISTENTE_AGENDA_MAX_WINDOW_ENV,
    ASSISTENTE_AGENDA_TOKEN_ENV,
    LOCAL_TZ,
)


def _obter_max_window_assistente_agenda() -> int:
    raw = str(
        os.getenv(ASSISTENTE_AGENDA_MAX_WINDOW_ENV)
        or getattr(settings, ASSISTENTE_AGENDA_MAX_WINDOW_ENV, "")
        or ""
    ).strip()
    try:
        value = int(raw) if raw else ASSISTENTE_AGENDA_DEFAULT_MAX_WINDOW_DAYS
    except ValueError:
        value = ASSISTENTE_AGENDA_DEFAULT_MAX_WINDOW_DAYS
    return max(1, min(ASSISTENTE_AGENDA_HARD_MAX_WINDOW_DAYS, value))


def _validar_acesso_assistente_agenda(request: Request) -> None:
    expected = str(
        os.getenv(ASSISTENTE_AGENDA_TOKEN_ENV)
        or getattr(settings, ASSISTENTE_AGENDA_TOKEN_ENV, "")
        or ""
    ).strip()
    if len(expected) < 20:
        raise HTTPException(
            status_code=403,
            detail="Integracao read-only do assistente de agenda desabilitada.",
        )

    headers = getattr(request, "headers", {}) or {}
    provided = str(headers.get("x-assistente-agenda-token") or "").strip()
    auth_header = str(headers.get("authorization") or "").strip()
    if not provided and auth_header.lower().startswith("bearer "):
        provided = auth_header[7:].strip()

    if not provided or not secrets.compare_digest(provided, expected):
        raise HTTPException(status_code=403, detail="Token do assistente de agenda invalido.")


def _parse_data_assistente_agenda(value: Optional[str], *, field_label: str, default: date) -> date:
    raw = str(value or "").strip()
    if not raw:
        return default
    data_iso = horarios._extract_date_filter(raw)
    if not data_iso:
        raise HTTPException(status_code=422, detail=f"{field_label} invalida. Use YYYY-MM-DD.")
    try:
        return agenda_api.datetime.strptime(data_iso, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=422, detail=f"{field_label} invalida. Use YYYY-MM-DD.")


def _resolver_periodo_assistente_agenda(
    data_inicio: Optional[str],
    data_fim: Optional[str],
) -> tuple[str, str, int]:
    hoje = horarios._agora(LOCAL_TZ).date()
    inicio_ref = _parse_data_assistente_agenda(
        data_inicio,
        field_label="Data inicial",
        default=hoje,
    )
    fim_padrao = inicio_ref + timedelta(days=ASSISTENTE_AGENDA_DEFAULT_WINDOW_DAYS)
    fim_ref = _parse_data_assistente_agenda(
        data_fim,
        field_label="Data final",
        default=fim_padrao,
    )
    if fim_ref < inicio_ref:
        raise HTTPException(status_code=422, detail="Data final nao pode ser anterior a data inicial.")

    total_dias = (fim_ref - inicio_ref).days + 1
    max_dias = _obter_max_window_assistente_agenda()
    if total_dias > max_dias:
        raise HTTPException(
            status_code=422,
            detail=f"Janela maxima para assistente de agenda e de {max_dias} dias.",
        )

    return inicio_ref.isoformat(), fim_ref.isoformat(), total_dias


def _primeiro_nome_paciente_assistente(
    agendamento: Agendamento,
    *,
    paciente_nome: Optional[str] = None,
) -> Optional[str]:
    raw = " ".join(str(paciente_nome or agendamento.paciente or "").split())
    if not raw:
        return None
    return raw.split(" ", 1)[0]


def _serialize_agendamento_assistente_readonly(
    agendamento: Agendamento,
    *,
    paciente_nome: Optional[str] = None,
    clinica_nome: Optional[str] = None,
    servico_nome: Optional[str] = None,
    incluir_paciente: bool = False,
) -> dict[str, Any]:
    inicio_dt, fim_dt = horarios._intervalo_local_agendamento(agendamento)
    data = str(agendamento.data or "").strip()
    hora = str(agendamento.hora or "").strip()
    if inicio_dt is not None:
        if not data:
            data = inicio_dt.date().isoformat()
        if not hora:
            hora = inicio_dt.strftime("%H:%M")

    duracao_minutos = None
    if inicio_dt is not None and fim_dt is not None and fim_dt > inicio_dt:
        duracao_minutos = int((fim_dt - inicio_dt).total_seconds() // 60)

    item: dict[str, Any] = {
        "agendamento_id": agendamento.id,
        "data": data or None,
        "inicio": hora or (inicio_dt.strftime("%H:%M") if inicio_dt else None),
        "fim": fim_dt.strftime("%H:%M") if fim_dt else None,
        "duracao_minutos": duracao_minutos,
        "status": agendamento.status,
        "conta_como_ancora": relacionados._status_conta_como_ancora(agendamento.status),
        "clinica": {
            "id": agendamento.clinica_id,
            "nome": clinica_nome or agendamento.clinica or "Clinica nao informada",
        },
        "servico": {
            "id": agendamento.servico_id,
            "nome": servico_nome or agendamento.servico or "",
        },
    }
    if incluir_paciente:
        item["paciente_primeiro_nome"] = _primeiro_nome_paciente_assistente(
            agendamento,
            paciente_nome=paciente_nome,
        )
    return item


def _incrementar_resumo_assistente(bucket: dict[str, int], key: Optional[Any]) -> None:
    key_txt = str(key or "nao_informado").strip() or "nao_informado"
    bucket[key_txt] = int(bucket.get(key_txt, 0)) + 1


def _clinicas_ativas_assistente(db: Session) -> list[dict[str, Any]]:
    clinicas = (
        db.query(Clinica)
        .filter(Clinica.ativo == True)  # noqa: E712
        .order_by(Clinica.nome.asc(), Clinica.id.asc())
        .all()
    )
    return [
        {
            "id": clinica.id,
            "nome": clinica.nome,
            "cidade": clinica.cidade,
            "estado": clinica.estado,
            "regiao_operacional": clinica.regiao_operacional,
        }
        for clinica in clinicas
    ]


def _servicos_ativos_assistente(db: Session) -> list[dict[str, Any]]:
    servicos = (
        db.query(Servico)
        .filter(Servico.ativo == True)  # noqa: E712
        .order_by(Servico.nome.asc(), Servico.id.asc())
        .all()
    )
    return [
        {
            "id": servico.id,
            "nome": servico.nome,
            "duracao_minutos": servico.duracao_minutos,
        }
        for servico in servicos
    ]


def _status_operacional_assistente(status_value: Optional[Any]) -> str:
    status_txt = str(status_value or "").strip().casefold()
    if status_txt in {"agendado", "reservado", "confirmado"}:
        return "aguardando"
    if status_txt == "em atendimento":
        return "em_atendimento"
    if status_txt in {"realizado", "concluido", "concluído"}:
        return "finalizado"
    if status_txt == "cancelado":
        return "cancelado"
    if status_txt == "faltou":
        return "faltou"
    return "outro"


def _datas_periodo_assistente(inicio_iso: str, fim_iso: str) -> list[str]:
    try:
        inicio_ref = agenda_api.datetime.strptime(inicio_iso, "%Y-%m-%d").date()
        fim_ref = agenda_api.datetime.strptime(fim_iso, "%Y-%m-%d").date()
    except ValueError:
        return []
    total = max(0, (fim_ref - inicio_ref).days)
    return [(inicio_ref + timedelta(days=offset)).isoformat() for offset in range(total + 1)]


def _merge_intervalos_assistente(intervalos: list[tuple[datetime, datetime]]) -> list[tuple[datetime, datetime]]:
    ordenados = sorted(
        [(inicio, fim) for inicio, fim in intervalos if fim > inicio],
        key=lambda item: item[0],
    )
    merged: list[tuple[agenda_api.datetime, agenda_api.datetime]] = []
    for inicio, fim in ordenados:
        if not merged or inicio > merged[-1][1]:
            merged.append((inicio, fim))
            continue
        merged[-1] = (merged[-1][0], max(merged[-1][1], fim))
    return merged


def _resumir_operacional_dia_assistente(
    db: Session,
    *,
    data_iso: str,
    agendamentos_periodo: list[dict],
    agora_local: datetime,
    min_slot_minutos: int = 30,
) -> dict[str, Any]:
    janela_inicio, janela_fim, motivo_fechado = disponibilidade._obter_janela_funcionamento_data(db, data_iso)
    agendamentos_dia = [
        item
        for item in agendamentos_periodo
        if isinstance(item.get("inicio"), agenda_api.datetime) and item["inicio"].date().isoformat() == data_iso
    ]
    agendamentos_dia.sort(key=lambda item: (item["inicio"], item.get("id") or 0))

    fila_status = {
        "aguardando": 0,
        "em_atendimento": 0,
        "finalizado": 0,
        "cancelado": 0,
        "faltou": 0,
        "outro": 0,
    }
    pendencias = {
        "sem_confirmacao": 0,
        "sem_clinica": 0,
        "sem_servico": 0,
        "sem_horario_fim": 0,
    }
    atrasos: list[dict[str, Any]] = []
    conflitos: list[dict[str, Any]] = []
    por_clinica: dict[str, int] = {}
    intervalos_ocupados: list[tuple[agenda_api.datetime, agenda_api.datetime]] = []
    anterior: Optional[dict] = None

    for item in agendamentos_dia:
        inicio_item = item.get("inicio")
        fim_item = item.get("fim")
        if not isinstance(inicio_item, agenda_api.datetime):
            continue
        if not isinstance(fim_item, agenda_api.datetime) or fim_item <= inicio_item:
            fim_item = inicio_item + timedelta(minutes=30)
            pendencias["sem_horario_fim"] += 1

        status_item = str(item.get("status") or "").strip() or "Agendado"
        status_operacional = _status_operacional_assistente(status_item)
        fila_status[status_operacional] = int(fila_status.get(status_operacional, 0)) + 1
        _incrementar_resumo_assistente(por_clinica, item.get("clinica_nome"))
        if status_item in {"Agendado", "Reservado"}:
            pendencias["sem_confirmacao"] += 1
        if not item.get("clinica_id"):
            pendencias["sem_clinica"] += 1
        if not item.get("servico_id"):
            pendencias["sem_servico"] += 1

        if status_item not in AGENDA_STATUS_NAO_ANCORA:
            intervalos_ocupados.append((inicio_item, fim_item))
            if (
                inicio_item.date() == agora_local.date()
                and inicio_item < agora_local
                and status_item in {"Agendado", "Reservado", "Confirmado"}
            ):
                atrasos.append(
                    {
                        "agendamento_id": item.get("id"),
                        "status": status_item,
                        "inicio": inicio_item.strftime("%H:%M"),
                        "clinica": item.get("clinica_nome") or "Clinica nao informada",
                        "minutos_desde_inicio": max(0, horarios._minutos_entre(inicio_item, agora_local)),
                    }
                )

        if anterior:
            anterior_fim = anterior.get("fim")
            if isinstance(anterior_fim, agenda_api.datetime) and inicio_item < anterior_fim:
                conflitos.append(
                    {
                        "tipo": "sobreposicao",
                        "agendamento_id": item.get("id"),
                        "agendamento_anterior_id": anterior.get("id"),
                        "inicio": inicio_item.strftime("%H:%M"),
                        "fim_anterior": anterior_fim.strftime("%H:%M"),
                    }
                )
            if not isinstance(anterior_fim, agenda_api.datetime) or fim_item > anterior_fim:
                anterior = {**item, "fim": fim_item}
        else:
            anterior = {**item, "fim": fim_item}

    vagas: list[dict[str, Any]] = []
    minutos_janela = 0
    minutos_ocupados = 0
    if janela_inicio is not None and janela_fim is not None:
        minutos_janela = max(0, horarios._minutos_entre(janela_inicio, janela_fim))
        intervalos_clipped = [
            (max(inicio, janela_inicio), min(fim, janela_fim))
            for inicio, fim in intervalos_ocupados
            if fim > janela_inicio and inicio < janela_fim
        ]
        intervalos_merged = _merge_intervalos_assistente(intervalos_clipped)
        minutos_ocupados = sum(max(0, horarios._minutos_entre(inicio, fim)) for inicio, fim in intervalos_merged)

        cursor = janela_inicio
        for inicio_ocupado, fim_ocupado in intervalos_merged:
            if inicio_ocupado > cursor:
                duracao_livre = horarios._minutos_entre(cursor, inicio_ocupado)
                if duracao_livre >= min_slot_minutos:
                    vagas.append(
                        {
                            "inicio": cursor.strftime("%H:%M"),
                            "fim": inicio_ocupado.strftime("%H:%M"),
                            "duracao_minutos": duracao_livre,
                        }
                    )
            if fim_ocupado > cursor:
                cursor = fim_ocupado
        if cursor < janela_fim:
            duracao_livre = horarios._minutos_entre(cursor, janela_fim)
            if duracao_livre >= min_slot_minutos:
                vagas.append(
                    {
                        "inicio": cursor.strftime("%H:%M"),
                        "fim": janela_fim.strftime("%H:%M"),
                        "duracao_minutos": duracao_livre,
                    }
                )

    ocupacao_percentual = 0
    if minutos_janela > 0:
        ocupacao_percentual = round(min(100.0, minutos_ocupados / minutos_janela * 100), 1)

    gargalos: list[dict[str, Any]] = []
    if conflitos:
        gargalos.append({"tipo": "conflito_horario", "severidade": "alta", "total": len(conflitos)})
    if atrasos:
        gargalos.append({"tipo": "atraso_operacional", "severidade": "media", "total": len(atrasos)})
    if ocupacao_percentual >= 85:
        gargalos.append({"tipo": "ocupacao_alta", "severidade": "media", "ocupacao_percentual": ocupacao_percentual})
    if not vagas and janela_inicio is not None:
        gargalos.append({"tipo": "sem_vagas_livres", "severidade": "media"})

    return {
        "data": data_iso,
        "janela": (
            {
                "inicio": janela_inicio.strftime("%H:%M"),
                "fim": janela_fim.strftime("%H:%M"),
                "minutos": minutos_janela,
            }
            if janela_inicio is not None and janela_fim is not None
            else {"fechada": True, "motivo": motivo_fechado or "Agenda fechada."}
        ),
        "fila_status": fila_status,
        "total_agendamentos_ativos": len(agendamentos_dia),
        "por_clinica": por_clinica,
        "ocupacao": {
            "minutos_ocupados": minutos_ocupados,
            "percentual": ocupacao_percentual,
        },
        "vagas_livres": vagas[:12],
        "vagas_livres_truncado": len(vagas) > 12,
        "atrasos": atrasos[:20],
        "conflitos": conflitos[:20],
        "pendencias": pendencias,
        "gargalos": gargalos,
    }


def _gerar_contexto_operacional_assistente(
    db: Session,
    *,
    data_inicio_iso: str,
    data_fim_iso: str,
) -> dict[str, Any]:
    datas = _datas_periodo_assistente(data_inicio_iso, data_fim_iso)
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    agendamentos_periodo = disponibilidade._listar_agendamentos_ativos_periodo(
        db,
        data_inicio_iso,
        data_fim_iso,
    )
    dias = [
        _resumir_operacional_dia_assistente(
            db,
            data_iso=data_iso,
            agendamentos_periodo=agendamentos_periodo,
            agora_local=agora_local,
        )
        for data_iso in datas
    ]
    return {
        "gerado_em": horarios._agora(LOCAL_TZ).isoformat(),
        "modo": "read_only_sanitizado",
        "totais": {
            "agendamentos_ativos": sum(int(dia.get("total_agendamentos_ativos") or 0) for dia in dias),
            "conflitos": sum(len(dia.get("conflitos") or []) for dia in dias),
            "atrasos": sum(len(dia.get("atrasos") or []) for dia in dias),
            "dias_com_gargalo": sum(1 for dia in dias if dia.get("gargalos")),
            "vagas_livres": sum(len(dia.get("vagas_livres") or []) for dia in dias),
        },
        "dias": dias,
        "orientacao_nox": [
            "Use fila_status para responder sobre andamento do dia.",
            "Use vagas_livres como candidatos iniciais; antes de orientar agendamento, considere regras de rota e assistente guiado.",
            "Use conflitos, atrasos, pendencias e gargalos para priorizar atencao humana.",
            "Nao trate vagas_livres como confirmacao automatica de agendamento.",
        ],
    }


def obter_contexto_assistente_agenda_readonly(
    request: Request,
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    status: Optional[str] = None,
    clinica_id: Optional[int] = None,
    servico_id: Optional[int] = None,
    incluir_paciente: bool = False,
    limit: int = 200,
    db: Session = Depends(get_db),
):
    """
    Contexto minimo e read-only da agenda para assistentes externos autorizados.

    A rota usa token dedicado e nao retorna telefone, tutor, observacoes, laudos,
    financeiro nem dados completos de paciente. Serve para o assistente entender
    disponibilidade, ancoras e regras operacionais sem ganhar capacidade de escrita.
    """
    _validar_acesso_assistente_agenda(request)
    if status and status not in AGENDA_STATUS_PERMITIDOS:
        raise HTTPException(
            status_code=422,
            detail=f"Status invalido. Use: {', '.join(AGENDA_STATUS_PERMITIDOS)}",
        )

    inicio, fim, total_dias = _resolver_periodo_assistente_agenda(data_inicio, data_fim)
    limit_eff = max(1, min(500, int(limit or 200)))

    query_ids = consultas._aplicar_filtros_lista_agenda(
        db.query(Agendamento.id),
        data_inicio=inicio,
        data_fim=fim,
        status=status,
        origem_atendimento=None,
        clinica_id=clinica_id,
        servico_id=servico_id,
        paciente_id=None,
        paciente_nome=None,
        tutor_nome=None,
        clinica_nome=None,
        servico_nome=None,
    )
    total = query_ids.order_by(None).count()
    ids_paginados = [
        row[0]
        for row in query_ids.order_by(Agendamento.inicio.asc(), Agendamento.id.asc())
        .limit(limit_eff)
        .all()
    ]

    rows = []
    if ids_paginados:
        rows = (
            consultas._query_agendamentos_com_relacionados(db)
            .filter(Agendamento.id.in_(ids_paginados))
            .order_by(Agendamento.inicio.asc(), Agendamento.id.asc())
            .all()
        )

    items: list[dict[str, Any]] = []
    por_data: dict[str, int] = {}
    por_status: dict[str, int] = {}
    por_clinica: dict[str, int] = {}
    for agendamento, paciente_nome, clinica_nome, servico_nome, _tutor_nome, _tutor_telefone, _tutor_id_relacionado in rows:
        item = _serialize_agendamento_assistente_readonly(
            agendamento,
            paciente_nome=paciente_nome,
            clinica_nome=clinica_nome,
            servico_nome=servico_nome,
            incluir_paciente=incluir_paciente,
        )
        items.append(item)
        _incrementar_resumo_assistente(por_data, item.get("data"))
        _incrementar_resumo_assistente(por_status, item.get("status"))
        clinica_item = item.get("clinica") if isinstance(item.get("clinica"), dict) else {}
        _incrementar_resumo_assistente(por_clinica, clinica_item.get("nome"))

    agenda_semanal, agenda_feriados, agenda_excecoes = funcionamento._obter_regras_agenda(db)
    agenda_rota_regras = agenda_api._obter_regras_rota_agenda(db)

    return {
        "ok": True,
        "contrato": {
            "modo": "read_only",
            "escopo": "agenda_operacional",
            "janela_maxima_dias": _obter_max_window_assistente_agenda(),
            "dados_excluidos": [
                "telefone",
                "tutor",
                "observacoes",
                "laudos",
                "financeiro",
                "dados_completos_paciente",
            ],
            "acoes_permitidas": [
                "consultar_ocupacao",
                "explicar_regras",
                "preparar_sugestoes",
                "pedir_confirmacao_humana",
            ],
            "acoes_bloqueadas": [
                "criar_agendamento",
                "editar_agendamento",
                "cancelar_agendamento",
                "consultar_contato_do_tutor",
            ],
        },
        "periodo": {
            "data_inicio": inicio,
            "data_fim": fim,
            "total_dias": total_dias,
        },
        "agenda": {
            "total": total,
            "limit": limit_eff,
            "truncado": total > len(items),
            "items": items,
            "resumo": {
                "por_data": por_data,
                "por_status": por_status,
                "por_clinica": por_clinica,
            },
        },
        "operacional": _gerar_contexto_operacional_assistente(
            db,
            data_inicio_iso=inicio,
            data_fim_iso=fim,
        ),
        "catalogos": {
            "clinicas_ativas": _clinicas_ativas_assistente(db),
            "servicos_ativos": _servicos_ativos_assistente(db),
        },
        "regras": {
            "fonte": "configuracoes",
            "status_permitidos": AGENDA_STATUS_PERMITIDOS,
            "status_que_contam_como_ancora": [
                status_item
                for status_item in AGENDA_STATUS_PERMITIDOS
                if relacionados._status_conta_como_ancora(status_item)
            ],
            "agenda_semanal": agenda_semanal,
            "agenda_feriados": agenda_feriados,
            "agenda_excecoes": agenda_excecoes,
            "agenda_rota_regras": agenda_rota_regras,
        },
        "assistente_guiado": {
            "regra_geral": (
                "Use as mesmas regras de janela operacional, feriados, excecoes, "
                "ancoras por clinica e politica de oferta por rota/frequencia antes "
                "de sugerir horarios."
            ),
            "referencias_backend": {
                "orquestrador_ofertas": "POST /api/v1/agenda/assistente/ofertas",
                "sugestao_proximidade": "POST /api/v1/agenda/sugestao-proximidade",
                "panorama_horarios": "POST /api/v1/agenda/sugestoes-horario",
                "encerramento_sem_agendamento": "POST /api/v1/agenda/assistente/encerramento",
            },
            "orientacao_operacional": [
                "Nunca confirme agendamento sozinho; apresente sugestoes e peca validacao humana.",
                "Priorize slots aderentes a rota e frequencia configuradas.",
                "Quando nao houver oferta aderente, registre a necessidade de excecao ou encaminhe para humano.",
                "Nao use dados pessoais fora do minimo necessario para localizar ocupacao da agenda.",
            ],
        },
    }
