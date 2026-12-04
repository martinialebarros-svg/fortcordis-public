"""Consulta e manutenção de alertas clínicos do paciente."""

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import AlertaClinico
from app.models.paciente import Paciente
from app.models.user import User
from app.schemas.atendimento import AlertaPayload

from . import datas


# === ALERTAS CLÃNICOS ===
def listar_alertas_paciente(
    paciente_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    alertas = (
        db.query(AlertaClinico)
        .filter(AlertaClinico.paciente_id == paciente_id, AlertaClinico.ativo == 1)
        .order_by(AlertaClinico.gravidade.desc(), AlertaClinico.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": a.id,
                "paciente_id": a.paciente_id,
                "tipo": a.tipo,
                "titulo": a.titulo,
                "descricao": a.descricao or "",
                "gravidade": a.gravidade or "media",
                "data_inicio": datas._to_iso(a.data_inicio),
                "data_fim": datas._to_iso(a.data_fim),
            }
            for a in alertas
        ]
    }


def criar_alerta(
    paciente_id: int,
    payload: AlertaPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente nao encontrado.")

    alerta = AlertaClinico(
        paciente_id=paciente_id,
        tipo=payload.tipo,
        titulo=payload.titulo,
        descricao=payload.descricao,
        gravidade=payload.gravidade or "media",
    )
    db.add(alerta)
    db.commit()
    db.refresh(alerta)

    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="alerta_clinico",
        entidade_id=alerta.id,
        acao="ALERTA_CLINICO_CRIADO",
        descricao=f"Alerta clinico '{alerta.titulo}' ({alerta.gravidade}) criado para o paciente #{paciente_id}.",
        detalhes={
            "paciente_id": paciente_id,
            "tipo": alerta.tipo,
            "titulo": alerta.titulo,
            "gravidade": alerta.gravidade,
        },
        request=request,
    )

    return {
        "id": alerta.id,
        "paciente_id": alerta.paciente_id,
        "tipo": alerta.tipo,
        "titulo": alerta.titulo,
        "descricao": alerta.descricao or "",
        "gravidade": alerta.gravidade,
    }


def atualizar_alerta(
    alerta_id: int,
    payload: AlertaPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alerta = db.query(AlertaClinico).filter(AlertaClinico.id == alerta_id).first()
    if not alerta:
        raise HTTPException(status_code=404, detail="Alerta nao encontrado.")

    valores_anteriores = {
        "tipo": alerta.tipo,
        "titulo": alerta.titulo,
        "descricao": alerta.descricao or "",
        "gravidade": alerta.gravidade,
    }

    alerta.tipo = payload.tipo
    alerta.titulo = payload.titulo
    alerta.descricao = payload.descricao or ""
    alerta.gravidade = payload.gravidade or "media"
    db.commit()
    db.refresh(alerta)

    valores_novos = {
        "tipo": alerta.tipo,
        "titulo": alerta.titulo,
        "descricao": alerta.descricao or "",
        "gravidade": alerta.gravidade,
    }
    alteracoes = {
        campo: {"antes": valores_anteriores[campo], "depois": valores_novos[campo]}
        for campo in valores_anteriores
        if valores_anteriores[campo] != valores_novos[campo]
    }
    if alteracoes:
        atendimento_api.registrar_auditoria(
            current_user=current_user,
            modulo="atendimento",
            entidade="alerta_clinico",
            entidade_id=alerta.id,
            acao="ALERTA_CLINICO_ATUALIZADO",
            descricao=f"Alerta clinico #{alerta.id} atualizado: {', '.join(sorted(alteracoes))}.",
            detalhes={"paciente_id": alerta.paciente_id, "alteracoes": alteracoes},
            request=request,
        )

    return {
        "id": alerta.id,
        "paciente_id": alerta.paciente_id,
        "tipo": alerta.tipo,
        "titulo": alerta.titulo,
        "descricao": alerta.descricao or "",
        "gravidade": alerta.gravidade,
    }


def desativar_alerta(
    alerta_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alerta = db.query(AlertaClinico).filter(AlertaClinico.id == alerta_id).first()
    if not alerta:
        raise HTTPException(status_code=404, detail="Alerta nao encontrado.")

    alerta.ativo = 0
    db.commit()

    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="alerta_clinico",
        entidade_id=alerta_id,
        acao="ALERTA_CLINICO_DESATIVADO",
        descricao=f"Alerta clinico '{alerta.titulo}' ({alerta.gravidade}) desativado.",
        detalhes={
            "paciente_id": alerta.paciente_id,
            "tipo": alerta.tipo,
            "titulo": alerta.titulo,
            "gravidade": alerta.gravidade,
        },
        request=request,
    )
    return {"message": "Alerta desativado com sucesso.", "id": alerta_id}
