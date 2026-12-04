"""Normalização clínica, pendências documentais, vínculo com agendamento e garantias de integridade da conclusão."""

import re
import unicodedata
from datetime import datetime
from typing import Any, Dict, List, Optional, Union

from fastapi import HTTPException, Request, status
from sqlalchemy import and_, func, or_, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.models.agendamento import Agendamento
from app.models.atendimento_clinico import AtendimentoClinico
from app.models.configuracao import Configuracao
from app.models.ordem_servico import OrdemServico
from app.models.user import User
from app.schemas.atendimento import DiagnosticoPayload

from .datas import ATENDIMENTO_LOCAL_TZ

ATENDIMENTO_STATUS_CANONICOS = {
    "triagem": "Triagem",
    "em atendimento": "Em atendimento",
    "aguardando exames": "Aguardando exames",
    "retorno agendado": "Retorno agendado",
    "concluido": "Concluido",
}

ATENDIMENTO_TIPOS_HORARIO = {"comercial", "plantao"}

ATENDIMENTO_AGENDA_STATUS_TERMINAIS = {"Cancelado", "Faltou", "Expirado"}

ATENDIMENTO_FINALIZATION_LOCK_KEY = 24052302

ORIGEM_ATENDIMENTO_DOMICILIAR = "domiciliar"

ORIGEM_ATENDIMENTO_PADRAO = "clinica_parceira"


def _normalizar_diagnostico(diagnostico: Optional[Union[DiagnosticoPayload, str]]) -> Dict[str, Optional[str]]:
    if isinstance(diagnostico, str):
        texto = diagnostico.strip()
        return {
            "diagnostico_principal": texto,
            "diagnostico_secundario": "",
            "diagnostico_diferencial": "",
            "prognostico": None,
        }

    if diagnostico is None:
        return {
            "diagnostico_principal": "",
            "diagnostico_secundario": "",
            "diagnostico_diferencial": "",
            "prognostico": None,
        }

    return {
        "diagnostico_principal": diagnostico.diagnostico_principal or "",
        "diagnostico_secundario": diagnostico.diagnostico_secundario or "",
        "diagnostico_diferencial": diagnostico.diagnostico_diferencial or "",
        "prognostico": diagnostico.prognostico or None,
    }


def _normalizar_token_status_atendimento(value: Any) -> str:
    raw = unicodedata.normalize("NFKD", str(value or "").strip())
    sem_acentos = "".join(ch for ch in raw if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", sem_acentos).strip().lower()


def _normalizar_status_atendimento(value: Any) -> str:
    token = _normalizar_token_status_atendimento(value)
    status_canonico = ATENDIMENTO_STATUS_CANONICOS.get(token)
    if status_canonico:
        return status_canonico
    permitidos = ", ".join(ATENDIMENTO_STATUS_CANONICOS.values())
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail=f"Status de atendimento invalido. Use um destes estados: {permitidos}.",
    )


def _status_atendimento_concluido(value: Any) -> bool:
    return _normalizar_token_status_atendimento(value) == "concluido"


def _tem_texto_clinico(value: Any) -> bool:
    return bool(str(value or "").strip())


def _calcular_pendencias_documentacao(
    *,
    queixa_principal: Any,
    anamnese: Any,
    exame_fisico: Any,
    dados_clinicos: Any,
    diagnostico_principal: Any,
    diagnostico_secundario: Any,
    diagnostico_diferencial: Any,
    plano_terapeutico: Any,
) -> List[str]:
    """Pendencias de documentacao clinica minima, independente de status.

    Usada tanto para bloquear a primeira conclusao
    (`_validar_primeira_conclusao_atendimento`) quanto para sinalizar, depois,
    quais atendimentos ja concluidos ficaram com documentacao incompleta
    (`listar_atendimentos`, filtro `documentacao_incompleta`).
    """
    pendencias: List[str] = []
    if not _tem_texto_clinico(queixa_principal):
        pendencias.append("queixa principal")
    if not any(_tem_texto_clinico(item) for item in (anamnese, exame_fisico, dados_clinicos)):
        pendencias.append("anamnese, exame fisico ou dados clinicos")
    if not any(
        _tem_texto_clinico(item)
        for item in (
            diagnostico_principal,
            diagnostico_secundario,
            diagnostico_diferencial,
            plano_terapeutico,
        )
    ):
        pendencias.append("diagnostico ou plano terapeutico")
    return pendencias


def _condicao_sql_documentacao_incompleta():
    """Equivalente em SQL de `_calcular_pendencias_documentacao` retornar
    pendencias, para filtrar no banco sem quebrar paginacao."""

    def _vazio(coluna):
        return func.trim(func.coalesce(coluna, "")) == ""

    grupo_queixa = _vazio(AtendimentoClinico.queixa_principal)
    grupo_evolucao = and_(
        _vazio(AtendimentoClinico.anamnese),
        _vazio(AtendimentoClinico.exame_fisico),
        _vazio(AtendimentoClinico.dados_clinicos),
    )
    grupo_diagnostico = and_(
        _vazio(AtendimentoClinico.diagnostico_principal),
        _vazio(AtendimentoClinico.diagnostico_secundario),
        _vazio(AtendimentoClinico.diagnostico_diferencial),
        _vazio(AtendimentoClinico.plano_terapeutico),
    )
    return or_(grupo_queixa, grupo_evolucao, grupo_diagnostico)


def _validar_primeira_conclusao_atendimento(
    *,
    status_atual: Any,
    status_destino: Any,
    queixa_principal: Any,
    anamnese: Any,
    exame_fisico: Any,
    dados_clinicos: Any,
    diagnostico_principal: Any,
    diagnostico_secundario: Any,
    diagnostico_diferencial: Any,
    plano_terapeutico: Any,
    confirmado: bool = False,
) -> List[str]:
    """Barreira clinica minima antes da primeira conclusao do atendimento.

    Devolve a lista de pendencias (vazia se nao houver). Com pendencias e sem
    confirmacao, bloqueia com 409 confirmavel. Com `confirmado=True`, deixa
    passar e devolve as pendencias para o chamador decidir se audita a
    conclusao com documentacao incompleta.
    """
    if not _status_atendimento_concluido(status_destino) or _status_atendimento_concluido(status_atual):
        return []

    pendencias = _calcular_pendencias_documentacao(
        queixa_principal=queixa_principal,
        anamnese=anamnese,
        exame_fisico=exame_fisico,
        dados_clinicos=dados_clinicos,
        diagnostico_principal=diagnostico_principal,
        diagnostico_secundario=diagnostico_secundario,
        diagnostico_diferencial=diagnostico_diferencial,
        plano_terapeutico=plano_terapeutico,
    )

    if not pendencias:
        return []

    if not confirmado:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "codigo": "CONFIRMACAO_CONCLUSAO_PENDENCIAS",
                "mensagem": (
                    "Faltam preencher: "
                    + "; ".join(pendencias)
                    + ". Confirme para concluir mesmo assim, ou mantenha o "
                    "atendimento em andamento e continue depois."
                ),
                "confirmavel": True,
                "pendencias": pendencias,
            },
        )

    return pendencias


def _auditar_conclusao_com_pendencias(
    *,
    current_user: User,
    atendimento: AtendimentoClinico,
    pendencias: List[str],
    request: Optional[Request] = None,
) -> None:
    """Concluir sem diagnostico/plano terapeutico e uma decisao clinica que
    precisa deixar rastro, mesmo sendo permitida apos confirmacao explicita."""
    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="atendimento_clinico",
        entidade_id=atendimento.id,
        acao="CONCLUIR_COM_PENDENCIAS",
        descricao=(
            f"Atendimento #{atendimento.id} concluido com documentacao incompleta: "
            + "; ".join(pendencias)
        ),
        detalhes={"pendencias": pendencias, "paciente_id": atendimento.paciente_id},
        request=request,
    )


def _normalizar_tipo_horario_atendimento(value: Any) -> str:
    tipo_horario = str(value or "").strip().lower()
    if tipo_horario not in ATENDIMENTO_TIPOS_HORARIO:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Tipo de horario invalido. Use comercial ou plantao.",
        )
    return tipo_horario


def _normalizar_origem_atendimento(value: Any) -> str:
    raw = str(value or "").strip().lower()
    aliases = {
        "": ORIGEM_ATENDIMENTO_PADRAO,
        "clinica": ORIGEM_ATENDIMENTO_PADRAO,
        "clinica_parceira": ORIGEM_ATENDIMENTO_PADRAO,
        "parceira": ORIGEM_ATENDIMENTO_PADRAO,
        "domiciliar": ORIGEM_ATENDIMENTO_DOMICILIAR,
    }
    origem = aliases.get(raw, raw)
    if origem not in {ORIGEM_ATENDIMENTO_PADRAO, ORIGEM_ATENDIMENTO_DOMICILIAR}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Origem do agendamento invalida para finalizar o atendimento.",
        )
    return origem


def _adquirir_lock_finalizacao(db: Session) -> None:
    if db.info.get("_atendimento_finalization_lock"):
        return

    dialect_name = str(getattr(getattr(db.get_bind(), "dialect", None), "name", "")).lower()
    if dialect_name == "sqlite":
        if not db.in_transaction():
            db.execute(text("BEGIN IMMEDIATE"))
    elif dialect_name in {"postgres", "postgresql"}:
        db.execute(
            text("SELECT pg_advisory_xact_lock(:lock_key)"),
            {"lock_key": ATENDIMENTO_FINALIZATION_LOCK_KEY},
        )
    else:
        (
            db.query(Configuracao)
            .order_by(Configuracao.id.asc())
            .with_for_update()
            .first()
        )
    db.info["_atendimento_finalization_lock"] = True


def _buscar_os_ativa(db: Session, agendamento_id: int) -> Optional[OrdemServico]:
    return (
        db.query(OrdemServico)
        .filter(
            OrdemServico.agendamento_id == agendamento_id,
            or_(OrdemServico.status.is_(None), OrdemServico.status != "Cancelado"),
        )
        .order_by(OrdemServico.id.desc())
        .first()
    )


def _gerar_numero_os_finalizacao(db: Session) -> str:
    mes_ano = datetime.now(ATENDIMENTO_LOCAL_TZ).strftime("%Y%m")
    ultima_os = (
        db.query(OrdemServico)
        .filter(OrdemServico.numero_os.like(f"OS{mes_ano}%"))
        .order_by(OrdemServico.id.desc())
        .first()
    )

    sequencia = 1
    if ultima_os and ultima_os.numero_os:
        sufixo = "".join(ch for ch in str(ultima_os.numero_os)[-4:] if ch.isdigit())
        if len(sufixo) == 4:
            sequencia = int(sufixo) + 1

    while (
        db.query(OrdemServico)
        .filter(OrdemServico.numero_os == f"OS{mes_ano}{sequencia:04d}")
        .first()
    ):
        sequencia += 1
    return f"OS{mes_ano}{sequencia:04d}"


def _carregar_e_validar_agendamento_atendimento(
    db: Session,
    *,
    agendamento_id: int,
    paciente_id: int,
    clinica_id: Optional[int],
    atendimento_id_excluir: Optional[int] = None,
    lock: bool = False,
) -> Agendamento:
    duplicado_query = db.query(AtendimentoClinico).filter(
        AtendimentoClinico.agendamento_id == agendamento_id
    )
    if atendimento_id_excluir is not None:
        duplicado_query = duplicado_query.filter(AtendimentoClinico.id != atendimento_id_excluir)
    duplicado = duplicado_query.order_by(AtendimentoClinico.id.asc()).first()
    if duplicado:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"O agendamento #{agendamento_id} ja possui o atendimento "
                f"#{duplicado.id}. Abra o registro existente."
            ),
        )

    agendamento_query = db.query(Agendamento).filter(Agendamento.id == agendamento_id)
    if lock:
        agendamento_query = agendamento_query.with_for_update()
    agendamento = agendamento_query.first()
    if not agendamento:
        raise HTTPException(status_code=404, detail="Agendamento vinculado nao encontrado.")

    if not agendamento.paciente_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="O agendamento precisa ter um paciente antes de iniciar o atendimento.",
        )
    if int(agendamento.paciente_id) != int(paciente_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="O paciente do atendimento e diferente do paciente da Agenda.",
        )

    origem = _normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None))
    if origem != ORIGEM_ATENDIMENTO_DOMICILIAR and not agendamento.clinica_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="O agendamento precisa ter uma clinica antes de iniciar o atendimento.",
        )
    if (
        clinica_id is not None
        and agendamento.clinica_id is not None
        and int(agendamento.clinica_id) != int(clinica_id)
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A clinica do atendimento e diferente da base operacional da Agenda.",
        )
    return agendamento


def _raise_atendimento_integrity_conflict(
    db: Session,
    *,
    agendamento_id: Optional[int],
    exc: IntegrityError,
    atendimento_id_excluir: Optional[int] = None,
) -> None:
    db.rollback()
    if agendamento_id:
        existente_query = db.query(AtendimentoClinico).filter(
            AtendimentoClinico.agendamento_id == agendamento_id
        )
        if atendimento_id_excluir is not None:
            existente_query = existente_query.filter(
                AtendimentoClinico.id != atendimento_id_excluir
            )
        existente = existente_query.order_by(AtendimentoClinico.id.asc()).first()
        if existente:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"O agendamento #{agendamento_id} ja possui o atendimento "
                    f"#{existente.id}. Abra o registro existente."
                ),
            ) from exc
    raise HTTPException(
        status_code=409,
        detail="O atendimento entrou em conflito com outro registro salvo simultaneamente.",
    ) from exc


def _commit_atendimento_com_guard(
    db: Session,
    *,
    agendamento_id: Optional[int],
    atendimento_id_excluir: Optional[int] = None,
) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        _raise_atendimento_integrity_conflict(
            db,
            agendamento_id=agendamento_id,
            exc=exc,
            atendimento_id_excluir=atendimento_id_excluir,
        )


def _auditar_desvinculo_agendamento(
    *,
    current_user: User,
    atendimento: AtendimentoClinico,
    agendamento_id: Optional[int],
    request: Optional[Request] = None,
) -> None:
    """Desvincular prontuario da Agenda e acao explicita e precisa deixar rastro."""
    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="atendimento_clinico",
        entidade_id=atendimento.id,
        acao="DESVINCULAR_AGENDAMENTO",
        descricao=(
            f"Atendimento #{atendimento.id} desvinculado do agendamento #{agendamento_id}."
        ),
        detalhes={
            "agendamento_id_anterior": agendamento_id,
            "paciente_id": atendimento.paciente_id,
            "clinica_id": atendimento.clinica_id,
            "status_atendimento": atendimento.status,
        },
        request=request,
    )
