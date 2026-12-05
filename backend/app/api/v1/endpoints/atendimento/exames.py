"""Sincronização, ajustes, status e integridade das solicitações de exame."""

import logging
import unicodedata
from collections import defaultdict
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.portal_release import is_portal_released_status
from app.models.atendimento_clinico import AnexoAtendimento, AtendimentoClinico, ExameAjuste
from app.models.catalogo_exame import CatalogoExame, PainelExame
from app.models.laudo import Exame, Laudo
from app.models.user import User
from app.schemas.atendimento import ExameSolicitacaoPayload

from . import arquivos_anexos, datas

logger = logging.getLogger(__package__)


def _registrar_ajuste_exame(
    db: Session,
    *,
    exame: Exame,
    atendimento_id: int,
    campo: str,
    valor_anterior: Any,
    valor_novo: Any,
    current_user: User,
    motivo: str = "Atualizacao manual do exame",
) -> None:
    anterior = "" if valor_anterior is None else str(valor_anterior).strip()
    novo = "" if valor_novo is None else str(valor_novo).strip()
    if anterior == novo:
        return

    db.add(
        ExameAjuste(
            exame_id=exame.id,
            atendimento_id=atendimento_id,
            campo=campo,
            valor_anterior=anterior,
            valor_novo=novo,
            motivo=motivo,
            responsavel_id=current_user.id,
            responsavel_nome=current_user.nome,
        )
    )


def _map_ajustes_por_exame(
    db: Session,
    exame_ids: List[int],
) -> Dict[int, List[dict]]:
    if not exame_ids:
        return {}

    ajustes = (
        db.query(ExameAjuste)
        .filter(ExameAjuste.exame_id.in_(exame_ids))
        .order_by(ExameAjuste.created_at.desc(), ExameAjuste.id.desc())
        .all()
    )
    grouped: Dict[int, List[dict]] = defaultdict(list)
    for ajuste in ajustes:
        grouped[ajuste.exame_id].append(
            {
                "id": ajuste.id,
                "campo": ajuste.campo,
                "valor_anterior": ajuste.valor_anterior or "",
                "valor_novo": ajuste.valor_novo or "",
                "motivo": ajuste.motivo or "",
                "responsavel_id": ajuste.responsavel_id,
                "responsavel_nome": ajuste.responsavel_nome or "",
                "created_at": datas._to_iso(ajuste.created_at),
            }
        )
    return grouped


def _map_exame(exame: Exame) -> dict:
    return {
        "id": exame.id,
        "catalogo_exame_id": exame.catalogo_exame_id,
        "painel_exame_id": exame.painel_exame_id,
        "painel_exame_nome": exame.painel_exame_nome or "",
        "tipo_exame": exame.tipo_exame,
        "categoria_exame": exame.categoria_exame or "",
        "preparo": exame.preparo or "",
        "prioridade": exame.prioridade or "Rotina",
        "status": exame.status,
        "resultado": exame.resultado or "",
        "valor_referencia": exame.valor_referencia or "",
        "unidade": exame.unidade or "",
        "observacoes": exame.observacoes or "",
        "valor": exame.valor or 0,
        "laudo_id": exame.laudo_id,
        "data_solicitacao": datas._to_iso(exame.data_solicitacao),
        "data_resultado": datas._to_operational_iso(exame.data_resultado),
        "visualizado_portal_em": datas._to_iso(exame.visualizado_portal_em),
    }


def _normalizar_status(value: Optional[str]) -> str:
    status = (value or "").strip().lower()
    if not status:
        return ""
    normalizado = unicodedata.normalize("NFKD", status)
    normalizado = "".join(ch for ch in normalizado if not unicodedata.combining(ch))
    normalizado = normalizado.replace("\u00ad", "")
    return " ".join(normalizado.split())


def _status_exame_concluido(value: Optional[str]) -> bool:
    status = _normalizar_status(value)
    return status in {"concluido", "concluida"} or status.startswith("concluid")


def _status_exame_regressao_bloqueada(value: Optional[str]) -> bool:
    """Status que nao pode ser rebaixado por efeito colateral de upload."""
    return _status_exame_concluido(value) or is_portal_released_status(value)


def _contar_anexos_por_exame(db: Session, atendimento_id: int) -> dict[int, int]:
    """Contagem de anexos por exame em uma consulta, para derivar status."""
    linhas = (
        db.query(AnexoAtendimento.exame_id, func.count(AnexoAtendimento.id))
        .filter(
            AnexoAtendimento.atendimento_id == atendimento_id,
            AnexoAtendimento.exame_id.isnot(None),
        )
        .group_by(AnexoAtendimento.exame_id)
        .all()
    )
    return {int(exame_id): int(total) for exame_id, total in linhas if exame_id is not None}


def _derivar_status_exame(
    *,
    status_atual: Optional[str],
    resultado: Optional[str],
    total_anexos: int,
) -> str:
    """Status do exame e propriedade do servidor.

    A liberacao no portal e preservada porque e o valor exato que autoriza o
    acesso da clinica parceira; revogar exige acao explicita.
    """
    if is_portal_released_status(status_atual):
        return str(status_atual)
    if (resultado or "").strip():
        return "Concluido"
    if total_anexos > 0:
        return "Em andamento"
    return "Solicitado"


def _motivo_bloqueio_exclusao_exame(exame: Exame, total_anexos: int) -> Optional[str]:
    """Motivo para recusar a exclusao de um exame do prontuario."""
    if exame.laudo_id:
        return (
            f"O exame #{exame.id} possui laudo vinculado (#{exame.laudo_id}) e nao pode ser "
            "excluido pelo prontuario."
        )
    if is_portal_released_status(exame.status):
        return (
            f"O exame #{exame.id} esta liberado no portal da clinica parceira. Revogue a "
            "liberacao antes de excluir."
        )
    if total_anexos > 0:
        return (
            f"O exame #{exame.id} possui {total_anexos} arquivo(s) anexado(s). Remova os "
            "arquivos antes de excluir o exame."
        )
    return None


def _sync_exames(
    db: Session,
    atendimento: AtendimentoClinico,
    exames_payload: List[ExameSolicitacaoPayload],
    current_user: User,
) -> None:
    existentes = {
        exame.id: exame
        for exame in db.query(Exame).filter(Exame.atendimento_id == atendimento.id).all()
    }
    anexos_por_exame = _contar_anexos_por_exame(db, atendimento.id)
    excluir_ids: list[int] = []

    # Uma query por id distinto para todo o payload, em vez de uma por item
    # (o mesmo id de catalogo/painel se repete em todo autosave, ja que o
    # cliente reenvia os campos denormalizados a cada PUT independente do
    # que de fato mudou - buildAtendimentoPayload sempre inclui `exames`).
    catalogo_ids = {item.catalogo_exame_id for item in exames_payload if item.catalogo_exame_id}
    catalogos_por_id = (
        {c.id: c for c in db.query(CatalogoExame).filter(CatalogoExame.id.in_(catalogo_ids)).all()}
        if catalogo_ids
        else {}
    )
    painel_ids = {item.painel_exame_id for item in exames_payload if item.painel_exame_id}
    paineis_por_id = (
        {p.id: p for p in db.query(PainelExame).filter(PainelExame.id.in_(painel_ids)).all()}
        if painel_ids
        else {}
    )

    for payload in exames_payload:
        if payload.destroy:
            # Exclusao acontece somente por marcacao explicita. Item novo ou ja
            # inexistente e ignorado, para que repetir o save seja idempotente.
            if payload.id and payload.id in existentes:
                excluir_ids.append(payload.id)
            continue

        exame = None
        if payload.id is not None:
            exame = existentes.get(payload.id)
            if exame is None:
                # Um id so existe para registros ja persistidos. Recriar o
                # exame quando chega um autosave atrasado de outra aba (ou
                # logo apos uma exclusao) transforma uma atualizacao velha em
                # um novo item e faz a solicitacao voltar duplicada no PDF.
                logger.warning(
                    "Payload de exame ignorado por id inexistente (atendimento_id=%s, exame_id=%s)",
                    atendimento.id,
                    payload.id,
                )
                continue
        campos_exame_antes = (
            {
                "resultado": exame.resultado,
                "valor_referencia": exame.valor_referencia,
                "unidade": exame.unidade,
                "prioridade": exame.prioridade,
                "status": exame.status,
                "observacoes": exame.observacoes,
            }
            if exame is not None
            else None
        )

        if exame is None:
            exame = Exame(
                atendimento_id=atendimento.id,
                paciente_id=atendimento.paciente_id,
                criado_por_id=current_user.id,
                criado_por_nome=current_user.nome,
            )
            db.add(exame)

        catalogo_exame = catalogos_por_id.get(payload.catalogo_exame_id) if payload.catalogo_exame_id else None
        painel_exame = paineis_por_id.get(payload.painel_exame_id) if payload.painel_exame_id else None

        exame.atendimento_id = atendimento.id
        exame.paciente_id = atendimento.paciente_id
        exame.catalogo_exame_id = catalogo_exame.id if catalogo_exame else None
        exame.painel_exame_id = painel_exame.id if painel_exame else None
        exame.painel_exame_nome = (
            (payload.painel_exame_nome or "").strip()
            or (painel_exame.nome if painel_exame else "")
            or None
        )
        exame.tipo_exame = (
            (payload.tipo_exame or "").strip()
            or (catalogo_exame.nome if catalogo_exame else "").strip()
        )
        exame.categoria_exame = (
            (payload.categoria_exame or "").strip()
            or (catalogo_exame.categoria if catalogo_exame else "")
            or None
        )
        exame.preparo = (
            (payload.preparo or "").strip()
            or (catalogo_exame.preparo if catalogo_exame else "")
            or None
        )
        exame.prioridade = (payload.prioridade or "Rotina").strip() or "Rotina"
        exame.status = _derivar_status_exame(
            status_atual=exame.status,
            resultado=payload.resultado,
            total_anexos=anexos_por_exame.get(payload.id or 0, 0),
        )
        if not is_portal_released_status(exame.status):
            # Mesmo cuidado que _derivar_status_exame ja tem com o status:
            # enquanto o exame esta liberado no portal, o conteudo que a
            # clinica parceira/tutor ja visualizou (resultado, referencia,
            # unidade, observacoes) nao pode ser sobrescrito por um
            # save/autosave sem trilha nem nova notificacao - so a acao
            # explicita de revogar reabre esses campos para edicao.
            exame.resultado = (payload.resultado or "").strip() or None
            exame.valor_referencia = (payload.valor_referencia or "").strip() or None
            exame.unidade = (payload.unidade or "").strip() or None
            exame.observacoes = (
                (payload.observacoes or "").strip()
                or (catalogo_exame.observacoes_padrao if catalogo_exame else "")
                or ""
            )
        exame.valor = payload.valor if payload.valor not in (None, "") else (catalogo_exame.valor_padrao if catalogo_exame else 0)
        if payload.laudo_id and payload.laudo_id != exame.laudo_id:
            # O frontend so faz round-trip do valor ja hidratado, mas o payload
            # e a verdade do cliente - um laudo_id de outro paciente nao pode
            # ser aceito (exporia o exame como "liberado" via o laudo alheio no
            # portal da clinica parceira). Sem laudo valido para este paciente,
            # mantem o vinculo atual em vez de aceitar o valor recebido.
            laudo_valido = (
                db.query(Laudo)
                .filter(Laudo.id == payload.laudo_id, Laudo.paciente_id == atendimento.paciente_id)
                .first()
            )
            exame.laudo_id = payload.laudo_id if laudo_valido else exame.laudo_id
        elif not payload.laudo_id and exame.laudo_id:
            # Payload vazio para um exame que ja tem laudo vinculado no banco:
            # o atendimento nunca oferece um jeito de desvincular por aqui (o
            # vinculo so e criado por laudos.py) - um payload vazio aqui e
            # sempre um snapshot desatualizado do cliente (o vinculo foi
            # criado por outra aba/sessao enquanto este atendimento estava
            # aberto), nunca uma intencao real de desvincular. Mesmo cuidado
            # que _derivar_status_exame ja tem com o status.
            pass
        else:
            exame.laudo_id = payload.laudo_id
        exame.data_solicitacao = exame.data_solicitacao or datetime.now()
        exame.data_resultado = datas._to_local_naive(datas._parse_datetime(payload.data_resultado)) if payload.data_resultado else exame.data_resultado
        if _status_exame_concluido(exame.status) and exame.data_resultado is None:
            exame.data_resultado = datetime.now()

        if campos_exame_antes is not None:
            for campo, valor_anterior in campos_exame_antes.items():
                _registrar_ajuste_exame(
                    db,
                    exame=exame,
                    atendimento_id=atendimento.id,
                    campo=campo,
                    valor_anterior=valor_anterior,
                    valor_novo=getattr(exame, campo),
                    current_user=current_user,
                )

    for exame_id in excluir_ids:
        exame = existentes[exame_id]
        motivo = _motivo_bloqueio_exclusao_exame(exame, anexos_por_exame.get(exame_id, 0))
        if motivo:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=motivo)
        arquivos_anexos._excluir_anexos_por_exame(db, exame.id)
        db.delete(exame)
