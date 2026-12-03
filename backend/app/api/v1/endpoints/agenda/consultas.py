"""Listagem, filtros, registros relacionados, configuração e consulta de agendamentos."""

from typing import Any, Optional

from fastapi import Depends, HTTPException
from sqlalchemy import and_, exists, func, or_
from sqlalchemy.orm import Session

from app.api.v1.endpoints.tutores import GeocodeEnderecoPayload, geocode_endereco_tutor
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.configuracao import Configuracao
from app.models.laudo import Laudo
from app.models.ordem_servico import OrdemServico
from app.models.paciente import Paciente
from app.models.servico import Servico
from app.models.tutor import Tutor
from app.models.user import User
from app.services.agenda_sobreposicao import ler_concessao as ler_concessao_sobreposicao

from . import (
    excecoes,
    funcionamento,
    horarios,
    relacionados,
    reservas,
)
from . import (
    primeira_saida as rota_inicial,
)
from .constantes import AGENDA_RELACIONADOS_MAX_IDS, ORIGEM_ATENDIMENTO_DOMICILIAR


def _parse_agendamento_ids_param(value: str) -> list[int]:
    tokens = str(value or "").split(",")
    if not tokens or any(not token.strip() for token in tokens):
        raise HTTPException(status_code=400, detail="Informe agendamento_ids separados por virgula.")

    ids: list[int] = []
    vistos: set[int] = set()
    for token in tokens:
        normalizado = token.strip()
        if not normalizado.isdigit():
            raise HTTPException(status_code=400, detail="agendamento_ids deve conter apenas inteiros positivos.")
        agendamento_id = int(normalizado)
        if agendamento_id <= 0:
            raise HTTPException(status_code=400, detail="agendamento_ids deve conter apenas inteiros positivos.")
        if agendamento_id in vistos:
            continue
        vistos.add(agendamento_id)
        ids.append(agendamento_id)

    if len(ids) > AGENDA_RELACIONADOS_MAX_IDS:
        raise HTTPException(
            status_code=400,
            detail=f"agendamento_ids aceita no maximo {AGENDA_RELACIONADOS_MAX_IDS} IDs unicos.",
        )
    return ids


def _normalize_text_filter(value: Optional[str]) -> Optional[str]:
    raw = " ".join(str(value or "").split())
    return raw.strip() or None


def _build_contains_pattern(value: str) -> str:
    escaped = (
        value.replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )
    return f"%{escaped}%"


def _serialize_agendamento(
    agendamento: Agendamento,
    *,
    paciente_nome: Optional[str] = None,
    tutor_nome: Optional[str] = None,
    tutor_telefone: Optional[str] = None,
    tutor_id_relacionado: Optional[int] = None,
    clinica_nome: Optional[str] = None,
    servico_nome: Optional[str] = None,
) -> dict:
    inicio_dt = horarios._coerce_datetime(agendamento.inicio)
    fim_dt = horarios._coerce_datetime(agendamento.fim)
    reserva_expira_dt = horarios._coerce_datetime(getattr(agendamento, "reserva_expira_em", None))
    excecao_deslocamento_em = horarios._coerce_datetime(
        getattr(agendamento, "excecao_deslocamento_concedida_em", None)
    )
    tutor_id_resolvido = relacionados._resolver_tutor_id_relacionado(agendamento, tutor_id_relacionado)

    data = agendamento.data
    hora = agendamento.hora
    if inicio_dt is not None:
        if not data:
            data = inicio_dt.strftime("%Y-%m-%d")
        if not hora:
            hora = inicio_dt.strftime("%H:%M")

    return {
        "id": agendamento.id,
        "paciente_id": agendamento.paciente_id,
        "tutor_id": tutor_id_resolvido,
        "clinica_id": agendamento.clinica_id,
        "servico_id": agendamento.servico_id,
        "origem_atendimento": relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None)),
        "inicio": inicio_dt.strftime("%Y-%m-%d %H:%M:%S") if inicio_dt else None,
        "fim": fim_dt.strftime("%Y-%m-%d %H:%M:%S") if fim_dt else None,
        "status": reservas._status_efetivo_agendamento(agendamento),
        "reserva_expira_em": reserva_expira_dt.isoformat() if reserva_expira_dt else None,
        "excecao_agenda_fechada_ativa": funcionamento._excecao_agenda_fechada_ativa(agendamento),
        "observacoes": agendamento.observacoes,
        "data": data,
        "hora": hora,
        "paciente": paciente_nome or agendamento.paciente or "Paciente nao informado",
        "tutor": tutor_nome or agendamento.tutor or "Tutor nao informado",
        "telefone": tutor_telefone or agendamento.telefone or "",
        "servico": servico_nome or agendamento.servico or "",
        "clinica": clinica_nome or agendamento.clinica or (
            "Atendimento domiciliar"
            if relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None)) == ORIGEM_ATENDIMENTO_DOMICILIAR
            else "Clinica nao informada"
        ),
        "criado_por_nome": agendamento.criado_por_nome,
        "confirmado_por_nome": agendamento.confirmado_por_nome,
        "created_at": str(agendamento.created_at) if agendamento.created_at else None,
        "excecao_sobreposicao": ler_concessao_sobreposicao(agendamento) or None,
        "excecao_deslocamento_ativa": excecoes._excecao_deslocamento_ativa(agendamento),
        "excecao_deslocamento_concedida_em": (
            excecao_deslocamento_em.isoformat() if excecao_deslocamento_em else None
        ),
        "excecao_deslocamento_concedida_por_nome": getattr(
            agendamento, "excecao_deslocamento_concedida_por_nome", None
        ),
        "excecao_deslocamento_motivo": getattr(agendamento, "excecao_deslocamento_motivo", None),
    }


def _query_agendamentos_com_relacionados(db: Session):
    return (
        db.query(
            Agendamento,
            Paciente.nome.label("paciente_nome"),
            Clinica.nome.label("clinica_nome"),
            Servico.nome.label("servico_nome"),
            Tutor.nome.label("tutor_nome"),
            Tutor.telefone.label("tutor_telefone"),
            func.coalesce(Agendamento.tutor_id, Paciente.tutor_id).label("tutor_id_relacionado"),
        )
        .outerjoin(Paciente, Agendamento.paciente_id == Paciente.id)
        .outerjoin(Clinica, Agendamento.clinica_id == Clinica.id)
        .outerjoin(Servico, Agendamento.servico_id == Servico.id)
        .outerjoin(
            Tutor,
            or_(
                Paciente.tutor_id == Tutor.id,
                and_(Paciente.id.is_(None), Agendamento.tutor_id == Tutor.id),
            ),
        )
    )


def _aplicar_filtros_lista_agenda(
    query,
    *,
    data_inicio: Optional[str],
    data_fim: Optional[str],
    status: Optional[str],
    origem_atendimento: Optional[str],
    clinica_id: Optional[int],
    servico_id: Optional[int],
    paciente_id: Optional[int],
    paciente_nome: Optional[str],
    tutor_nome: Optional[str],
    clinica_nome: Optional[str],
    servico_nome: Optional[str],
):
    # Filtra por coluna data (YYYY-MM-DD) para evitar drift de timezone entre navegador e servidor.
    data_inicio_filtro = horarios._extract_date_filter(data_inicio)
    data_fim_filtro = horarios._extract_date_filter(data_fim)
    if data_inicio_filtro:
        query = query.filter(Agendamento.data >= data_inicio_filtro)
    if data_fim_filtro:
        query = query.filter(Agendamento.data <= data_fim_filtro)
    if status == "Expirado":
        query = query.filter(
            or_(
                Agendamento.status == "Expirado",
                and_(
                    Agendamento.status == "Reservado",
                    Agendamento.reserva_expira_em.isnot(None),
                    Agendamento.reserva_expira_em <= func.now(),
                ),
            )
        )
    elif status == "Reservado":
        query = query.filter(Agendamento.status == "Reservado").filter(
            or_(
                Agendamento.reserva_expira_em.is_(None),
                Agendamento.reserva_expira_em > func.now(),
            )
        )
    elif status:
        query = query.filter(Agendamento.status == status)
    if origem_atendimento and str(origem_atendimento).strip().lower() != "todos":
        origem_normalizada = relacionados._normalizar_origem_atendimento(origem_atendimento)
        query = query.filter(Agendamento.origem_atendimento == origem_normalizada)
    if clinica_id:
        query = query.filter(Agendamento.clinica_id == clinica_id)
    if servico_id:
        query = query.filter(Agendamento.servico_id == servico_id)
    if paciente_id:
        query = query.filter(Agendamento.paciente_id == paciente_id)

    paciente_nome_filtro = _normalize_text_filter(paciente_nome)
    if paciente_nome_filtro:
        pattern = _build_contains_pattern(paciente_nome_filtro)
        query = query.filter(
            or_(
                Agendamento.paciente.ilike(pattern, escape="\\"),
                exists().where(Paciente.id == Agendamento.paciente_id).where(
                    Paciente.nome.ilike(pattern, escape="\\")
                ),
            )
        )

    tutor_nome_filtro = _normalize_text_filter(tutor_nome)
    if tutor_nome_filtro:
        pattern = _build_contains_pattern(tutor_nome_filtro)
        query = query.filter(
            or_(
                Agendamento.tutor.ilike(pattern, escape="\\"),
                exists()
                .where(Paciente.id == Agendamento.paciente_id)
                .where(Paciente.tutor_id == Tutor.id)
                .where(Tutor.nome.ilike(pattern, escape="\\")),
            )
        )

    clinica_nome_filtro = _normalize_text_filter(clinica_nome)
    if clinica_nome_filtro:
        pattern = _build_contains_pattern(clinica_nome_filtro)
        query = query.filter(
            or_(
                Agendamento.clinica.ilike(pattern, escape="\\"),
                exists().where(Clinica.id == Agendamento.clinica_id).where(
                    Clinica.nome.ilike(pattern, escape="\\")
                ),
            )
        )

    servico_nome_filtro = _normalize_text_filter(servico_nome)
    if servico_nome_filtro:
        pattern = _build_contains_pattern(servico_nome_filtro)
        query = query.filter(
            or_(
                Agendamento.servico.ilike(pattern, escape="\\"),
                exists().where(Servico.id == Agendamento.servico_id).where(
                    Servico.nome.ilike(pattern, escape="\\")
                ),
            )
        )

    return query


def listar_agendamentos(
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    status: Optional[str] = None,
    origem_atendimento: Optional[str] = None,
    clinica_id: Optional[int] = None,
    servico_id: Optional[int] = None,
    paciente_id: Optional[int] = None,
    paciente_nome: Optional[str] = None,
    tutor_nome: Optional[str] = None,
    clinica_nome: Optional[str] = None,
    servico_nome: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Lista agendamentos com filtros e nomes dos relacionados"""
    query_ids = _aplicar_filtros_lista_agenda(
        db.query(Agendamento.id),
        data_inicio=data_inicio,
        data_fim=data_fim,
        status=status,
        origem_atendimento=origem_atendimento,
        clinica_id=clinica_id,
        servico_id=servico_id,
        paciente_id=paciente_id,
        paciente_nome=paciente_nome,
        tutor_nome=tutor_nome,
        clinica_nome=clinica_nome,
        servico_nome=servico_nome,
    )

    total = query_ids.order_by(None).count()
    ids_paginados = [
        row[0]
        for row in query_ids.order_by(Agendamento.inicio.asc(), Agendamento.id.asc()).offset(skip).limit(limit).all()
    ]

    results = []
    if ids_paginados:
        results = (
            _query_agendamentos_com_relacionados(db)
            .filter(Agendamento.id.in_(ids_paginados))
            .order_by(Agendamento.inicio.asc(), Agendamento.id.asc())
            .all()
        )

    items = [
        _serialize_agendamento(
            ag,
            paciente_nome=paciente_nome,
            clinica_nome=clinica_nome,
            servico_nome=servico_nome,
            tutor_nome=tutor_nome,
            tutor_telefone=tutor_telefone,
            tutor_id_relacionado=tutor_id_relacionado,
        )
        for ag, paciente_nome, clinica_nome, servico_nome, tutor_nome, tutor_telefone, tutor_id_relacionado in results
    ]

    agenda_semanal, agenda_feriados, agenda_excecoes = funcionamento._obter_regras_agenda(db)

    return {
        "total": total,
        "items": items,
        "agenda_semanal": agenda_semanal,
        "agenda_feriados": agenda_feriados,
        "agenda_excecoes": agenda_excecoes,
    }


def _serialize_endereco_relacionado(entidade: Any) -> dict[str, Any]:
    return {
        "id": entidade.id,
        "nome": entidade.nome,
        "endereco": entidade.endereco,
        "numero": entidade.numero,
        "bairro": entidade.bairro,
        "cidade": entidade.cidade,
        "estado": entidade.estado,
        "cep": entidade.cep,
        "latitude": entidade.latitude,
        "longitude": entidade.longitude,
        "endereco_normalizado": entidade.endereco_normalizado,
    }


def listar_relacionados_agenda(
    agendamento_ids: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retorna apenas os resumos relacionados ao lote visivel da Agenda."""
    del current_user
    ids_solicitados = _parse_agendamento_ids_param(agendamento_ids)

    relacoes = (
        db.query(
            Agendamento.id.label("agendamento_id"),
            Agendamento.clinica_id.label("clinica_id"),
            func.coalesce(Agendamento.tutor_id, Paciente.tutor_id).label("tutor_id"),
        )
        .outerjoin(Paciente, Paciente.id == Agendamento.paciente_id)
        .filter(Agendamento.id.in_(ids_solicitados))
        .all()
    )
    ids_validos = sorted({int(item.agendamento_id) for item in relacoes})
    if not ids_validos:
        return {
            "agendamento_ids": [],
            "laudos": [],
            "ordens_servico": [],
            "clinicas": [],
            "tutores": [],
        }

    laudos_rows = (
        db.query(
            Laudo.id,
            Laudo.agendamento_id,
            Laudo.paciente_id,
            Laudo.tipo,
            Laudo.status,
            Laudo.titulo,
        )
        .filter(Laudo.agendamento_id.in_(ids_validos))
        .all()
    )
    laudos_por_chave: dict[tuple[int, str], dict[str, Any]] = {}
    for laudo in laudos_rows:
        agendamento_id = int(laudo.agendamento_id)
        tipo = str(laudo.tipo or "")
        if not tipo:
            continue
        chave = (agendamento_id, tipo)
        anterior = laudos_por_chave.get(chave)
        if anterior is None or int(laudo.id) > int(anterior["id"]):
            laudos_por_chave[chave] = {
                "id": int(laudo.id),
                "agendamento_id": agendamento_id,
                "paciente_id": int(laudo.paciente_id),
                "tipo": tipo,
                "status": str(laudo.status or ""),
                "titulo": str(laudo.titulo or f"Laudo {laudo.id}"),
            }

    ordens_rows = (
        db.query(
            OrdemServico.id,
            OrdemServico.agendamento_id,
            OrdemServico.numero_os,
            OrdemServico.status,
            OrdemServico.valor_servico,
            OrdemServico.desconto,
            OrdemServico.valor_final,
        )
        .filter(OrdemServico.agendamento_id.in_(ids_validos))
        .all()
    )
    ordens_por_agendamento: dict[int, dict[str, Any]] = {}
    for ordem in ordens_rows:
        agendamento_id = int(ordem.agendamento_id)
        anterior = ordens_por_agendamento.get(agendamento_id)
        if anterior is None or int(ordem.id) > int(anterior["id"]):
            ordens_por_agendamento[agendamento_id] = {
                "id": int(ordem.id),
                "agendamento_id": agendamento_id,
                "numero_os": str(ordem.numero_os or ""),
                "status": str(ordem.status or ""),
                "valor_servico": float(ordem.valor_servico or 0),
                "desconto": float(ordem.desconto or 0),
                "valor_final": float(ordem.valor_final or 0),
            }

    ids_clinica = sorted(
        {
            int(item.clinica_id)
            for item in relacoes
            if item.clinica_id is not None and int(item.clinica_id) > 0
        }
    )
    ids_tutor = sorted(
        {
            int(item.tutor_id)
            for item in relacoes
            if item.tutor_id is not None and int(item.tutor_id) > 0
        }
    )
    clinicas = db.query(Clinica).filter(Clinica.id.in_(ids_clinica)).all() if ids_clinica else []
    tutores = db.query(Tutor).filter(Tutor.id.in_(ids_tutor)).all() if ids_tutor else []

    return {
        "agendamento_ids": ids_validos,
        "laudos": sorted(
            laudos_por_chave.values(),
            key=lambda item: (item["agendamento_id"], item["tipo"], item["id"]),
        ),
        "ordens_servico": sorted(
            ordens_por_agendamento.values(),
            key=lambda item: (item["agendamento_id"], item["id"]),
        ),
        "clinicas": sorted(
            (_serialize_endereco_relacionado(clinica) for clinica in clinicas),
            key=lambda item: item["id"],
        ),
        "tutores": sorted(
            (_serialize_endereco_relacionado(tutor) for tutor in tutores),
            key=lambda item: item["id"],
        ),
    }


def obter_configuracao_agenda(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retorna regras de funcionamento da agenda para qualquer usuario com acesso ao modulo Agenda.
    Evita depender de permissao do modulo Configuracoes apenas para ler horario de funcionamento.
    """
    config = db.query(Configuracao).first()
    agenda_semanal, agenda_feriados, agenda_excecoes = funcionamento._obter_regras_agenda(db)
    agenda_rota_regras = rota_inicial._obter_regras_rota_agenda(db)

    return {
        "horario_comercial_inicio": getattr(config, "horario_comercial_inicio", "08:00") if config else "08:00",
        "horario_comercial_fim": getattr(config, "horario_comercial_fim", "18:00") if config else "18:00",
        "dias_trabalho": getattr(config, "dias_trabalho", "1,2,3,4,5") if config else "1,2,3,4,5",
        "agenda_semanal": agenda_semanal,
        "agenda_feriados": agenda_feriados,
        "agenda_excecoes": agenda_excecoes,
        "agenda_rota_regras": agenda_rota_regras,
    }


def agendamentos_hoje(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Lista agendamentos de hoje"""
    hoje_str = horarios._agora().strftime("%Y-%m-%d")
    results = (
        _query_agendamentos_com_relacionados(db)
        .filter(Agendamento.data == hoje_str)
        .order_by(Agendamento.inicio.asc(), Agendamento.id.asc())
        .all()
    )
    items = [
        _serialize_agendamento(
            agendamento,
            paciente_nome=paciente_nome,
            clinica_nome=clinica_nome,
            servico_nome=servico_nome,
            tutor_nome=tutor_nome,
            tutor_telefone=tutor_telefone,
            tutor_id_relacionado=tutor_id_relacionado,
        )
        for agendamento, paciente_nome, clinica_nome, servico_nome, tutor_nome, tutor_telefone, tutor_id_relacionado in results
    ]
    return {"total": len(items), "items": items}


def geocode_tutor_para_agendamento(
    payload: GeocodeEnderecoPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # A single address entered inside Agenda is part of scheduling. Its own
    # registered action permits one confirmed Geocoding unit, never a batch.
    if not all(str(getattr(payload, field) or "").strip() for field in ("endereco", "numero", "cidade", "estado")):
        raise HTTPException(status_code=422, detail="Preencha endereço, número, cidade e UF para localizar o tutor na Agenda.")
    return geocode_endereco_tutor(payload, db=db, current_user=current_user)


def obter_agendamento(
    agendamento_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Obtem um agendamento especifico"""
    agendamento = db.query(Agendamento).filter(Agendamento.id == agendamento_id).first()
    if not agendamento:
        raise HTTPException(status_code=404, detail="Agendamento nao encontrado")
    related = relacionados._fetch_related_names(db, agendamento)
    return _serialize_agendamento(agendamento, **related)
