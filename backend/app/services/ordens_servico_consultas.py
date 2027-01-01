"""Consultas e saldos das ordens de serviço: busca da OS com os nomes de
paciente, tutor, clínica e serviço; a consulta filtrada da lista; o
destinatário da cobrança; e o valor já recebido e o saldo em aberto de cada
OS.

O texto de cada nome é o mesmo de ordens_servico.py, que reexporta todos:
as rotas e os testes continuam achando os nomes lá. Nenhum deles é
substituído pelos testes nem chama um nome substituído.
"""

from decimal import Decimal
from typing import Any, Dict, List, Optional

from fastapi import HTTPException
from sqlalchemy import String, and_, case, cast, func, inspect, or_
from sqlalchemy.orm import Session

from app.models.clinica import Clinica
from app.models.financeiro import OrdemServicoPagamento, Transacao
from app.models.ordem_servico import OrdemServico
from app.models.paciente import Paciente
from app.models.servico import Servico
from app.models.tutor import Tutor
from app.services.ordens_servico_recibo_dados import CENTAVO, _to_decimal, _serialize_os


ORIGENS_ATENDIMENTO_OS = {"clinica_parceira", "domiciliar"}


def _normalizar_origem_atendimento_os(valor: Optional[str]) -> Optional[str]:
    raw = str(valor or "").strip().lower()
    if not raw or raw == "todos":
        return None
    aliases = {
        "clinica": "clinica_parceira",
        "clinica_parceira": "clinica_parceira",
        "parceira": "clinica_parceira",
        "domiciliar": "domiciliar",
    }
    origem = aliases.get(raw, raw)
    if origem not in ORIGENS_ATENDIMENTO_OS:
        raise HTTPException(
            status_code=400,
            detail="Origem de atendimento invalida. Use clinica_parceira ou domiciliar.",
        )
    return origem


def _find_os_with_names(db: Session, os_id: int):
    return (
        db.query(
            OrdemServico,
            Paciente.nome.label("paciente_nome"),
            Tutor.id.label("tutor_id"),
            Tutor.nome.label("tutor_nome"),
            Tutor.telefone.label("tutor_telefone"),
            Tutor.whatsapp.label("tutor_whatsapp"),
            Tutor.email.label("tutor_email"),
            Clinica.nome.label("clinica_nome"),
            Clinica.telefone.label("clinica_telefone"),
            Clinica.email.label("clinica_email"),
            Servico.nome.label("servico_nome"),
        )
        .outerjoin(Paciente, OrdemServico.paciente_id == Paciente.id)
        .outerjoin(Tutor, Paciente.tutor_id == Tutor.id)
        .outerjoin(Clinica, OrdemServico.clinica_id == Clinica.id)
        .outerjoin(Servico, OrdemServico.servico_id == Servico.id)
        .filter(OrdemServico.id == os_id)
        .first()
    )


def _serialize_os_row(row: Any, valor_recebido: Decimal = Decimal("0.00")) -> dict:
    (
        os_data,
        paciente_nome,
        tutor_id,
        tutor_nome,
        tutor_telefone,
        tutor_whatsapp,
        tutor_email,
        clinica_nome,
        clinica_telefone,
        clinica_email,
        servico_nome,
    ) = row
    return _serialize_os(
        os_data,
        paciente_nome=paciente_nome,
        tutor_id=tutor_id,
        tutor_nome=tutor_nome,
        tutor_telefone=tutor_telefone,
        tutor_whatsapp=tutor_whatsapp,
        tutor_email=tutor_email,
        clinica_nome=clinica_nome,
        clinica_telefone=clinica_telefone,
        clinica_email=clinica_email,
        servico_nome=servico_nome,
        valor_recebido=valor_recebido,
    )


def _valores_recebidos_ativos(db: Session, os_ids: List[int]) -> Dict[int, Decimal]:
    """Soma somente pagamentos cujas transacoes continuam ativas."""
    ids = sorted({int(os_id) for os_id in os_ids if os_id})
    if not ids:
        return {}
    if not _tem_tabelas_recebimentos(db):
        return {}
    rows = (
        db.query(
            OrdemServicoPagamento.ordem_servico_id,
            func.coalesce(func.sum(OrdemServicoPagamento.valor_bruto), 0),
        )
        .join(Transacao, Transacao.id == OrdemServicoPagamento.transacao_id)
        .filter(
            OrdemServicoPagamento.ordem_servico_id.in_(ids),
            Transacao.tipo == "entrada",
            Transacao.status.in_(["Recebido", "Pago"]),
        )
        .group_by(OrdemServicoPagamento.ordem_servico_id)
        .all()
    )
    return {
        int(os_id): _to_decimal(valor).quantize(CENTAVO)
        for os_id, valor in rows
    }


def _valor_recebido_ativo(db: Session, os_id: int) -> Decimal:
    return _valores_recebidos_ativos(db, [os_id]).get(int(os_id), Decimal("0.00"))


def _saldo_em_aberto_os(db: Session, os_data: OrdemServico) -> Decimal:
    if os_data.status != "Pendente":
        return Decimal("0.00")
    valor_total = _to_decimal(os_data.valor_final).quantize(CENTAVO)
    recebido = _valor_recebido_ativo(db, os_data.id)
    return max(Decimal("0.00"), valor_total - recebido).quantize(CENTAVO)


def _tem_tabelas_recebimentos(db: Session) -> bool:
    bind = db.get_bind()
    if bind.dialect.name == "sqlite":
        # Consulta direta ao driver evita acrescentar round-trips instrumentados
        # aos endpoints; alguns bancos temporarios antigos criam so o recorte de OS.
        driver = db.connection().connection.driver_connection
        nomes = {
            row[0]
            for row in driver.execute(
                "SELECT name FROM sqlite_master WHERE type='table' "
                "AND name IN ('ordens_servico_pagamentos', 'transacoes')"
            ).fetchall()
        }
        return nomes == {"ordens_servico_pagamentos", "transacoes"}
    inspector = inspect(bind)
    return inspector.has_table("ordens_servico_pagamentos") and inspector.has_table("transacoes")


def _recebimentos_ativos_por_os_subquery(db: Session):
    return (
        db.query(
            OrdemServicoPagamento.ordem_servico_id.label("os_id"),
            func.coalesce(func.sum(OrdemServicoPagamento.valor_bruto), 0).label("valor_recebido"),
        )
        .join(Transacao, Transacao.id == OrdemServicoPagamento.transacao_id)
        .filter(
            Transacao.tipo == "entrada",
            Transacao.status.in_(["Recebido", "Pago"]),
        )
        .group_by(OrdemServicoPagamento.ordem_servico_id)
        .subquery()
    )


def _destinatario_cobranca_sql():
    domiciliar = func.trim(func.coalesce(OrdemServico.origem_atendimento, "")) == "domiciliar"
    veterinario = func.trim(func.coalesce(OrdemServico.responsavel_pagamento_tipo, "clinica")) == "veterinario"
    nome_tutor = func.coalesce(func.nullif(func.trim(Tutor.nome), ""), "Tutor nao informado")
    nome_clinica = func.coalesce(func.nullif(func.trim(Clinica.nome), ""), "Clinica nao informada")
    nome_veterinario = func.coalesce(
        func.nullif(func.trim(OrdemServico.responsavel_pagamento_nome), ""),
        "Veterinario parceiro nao informado",
    )
    nome = case((veterinario, nome_veterinario), (domiciliar, nome_tutor), else_=nome_clinica)
    chave = case(
        (veterinario, case(
            (OrdemServico.responsavel_pagamento_id.isnot(None),
             "veterinario:" + cast(OrdemServico.responsavel_pagamento_id, String)),
            else_="veterinario-nome:" + func.lower(nome_veterinario),
        )),
        (domiciliar, case(
            (Tutor.id.isnot(None), "tutor:" + cast(Tutor.id, String)),
            else_="tutor-nome:" + func.lower(nome_tutor),
        )),
        else_=case(
            (OrdemServico.clinica_id.isnot(None), "clinica:" + cast(OrdemServico.clinica_id, String)),
            else_="clinica-nome:" + func.lower(nome_clinica),
        ),
    )
    return chave, nome, case((veterinario, "veterinario"), (domiciliar, "tutor"), else_="clinica")


def _query_ordens_filtradas(
    db: Session,
    status: Optional[str] = None,
    origem_atendimento: Optional[str] = None,
    clinica_id: Optional[int] = None,
    servico_id: Optional[int] = None,
    tipo_horario: Optional[str] = None,
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    search: Optional[str] = None,
    destinatario_chave: Optional[str] = None,
    os_id: Optional[int] = None,
):
    """Lista ordens de servico com filtros."""
    query = (
        db.query(
            OrdemServico,
            Paciente.nome.label("paciente_nome"),
            Tutor.id.label("tutor_id"),
            Tutor.nome.label("tutor_nome"),
            Tutor.telefone.label("tutor_telefone"),
            Tutor.whatsapp.label("tutor_whatsapp"),
            Tutor.email.label("tutor_email"),
            Clinica.nome.label("clinica_nome"),
            Clinica.telefone.label("clinica_telefone"),
            Clinica.email.label("clinica_email"),
            Servico.nome.label("servico_nome"),
        )
        .outerjoin(Paciente, OrdemServico.paciente_id == Paciente.id)
        .outerjoin(Tutor, Paciente.tutor_id == Tutor.id)
        .outerjoin(Clinica, OrdemServico.clinica_id == Clinica.id)
        .outerjoin(Servico, OrdemServico.servico_id == Servico.id)
    )

    if os_id is not None:
        query = query.filter(OrdemServico.id == os_id)
    origem_atendimento_norm = _normalizar_origem_atendimento_os(origem_atendimento)
    if status:
        query = query.filter(OrdemServico.status == status)
    if origem_atendimento_norm:
        query = query.filter(OrdemServico.origem_atendimento == origem_atendimento_norm)
    if clinica_id:
        query = query.filter(OrdemServico.clinica_id == clinica_id)
    if servico_id:
        query = query.filter(OrdemServico.servico_id == servico_id)
    if tipo_horario:
        query = query.filter(OrdemServico.tipo_horario == tipo_horario)
    if data_inicio:
        query = query.filter(func.date(OrdemServico.data_atendimento) >= data_inicio)
    if data_fim:
        query = query.filter(func.date(OrdemServico.data_atendimento) <= data_fim)

    if search and search.strip():
        # Same visible fields as the list; input is a literal substring, not SQL wildcards.
        termo = search.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{termo}%"
        clinica_label = case(
            (and_(
                func.trim(func.coalesce(Clinica.nome, "")) == "",
                OrdemServico.origem_atendimento == "domiciliar",
            ), "Atendimento domiciliar"),
            else_=Clinica.nome,
        )
        query = query.filter(or_(
            OrdemServico.numero_os.ilike(pattern, escape="\\"),
            Paciente.nome.ilike(pattern, escape="\\"),
            Tutor.nome.ilike(pattern, escape="\\"),
            Servico.nome.ilike(pattern, escape="\\"),
            clinica_label.ilike(pattern, escape="\\"),
            OrdemServico.responsavel_pagamento_nome.ilike(pattern, escape="\\"),
        ))

    if destinatario_chave is not None:
        chave, _, _ = _destinatario_cobranca_sql()
        query = query.filter(
            chave == destinatario_chave,
            or_(OrdemServico.status.is_(None), OrdemServico.status != "Cancelado"),
        )
    return query
