"""A equipe pertence exclusivamente ao agendamento selecionado."""
from fastapi import Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.user import User
from app.services.equipe_cirurgica import validar_equipe


class EquipeAgendamento(BaseModel):
    model_config = ConfigDict(extra="forbid")
    cirurgiao_id: int | None = Field(gt=0)
    anestesista_id: int | None = Field(gt=0)
    versao: int = Field(ge=0)


def obter_equipe(agendamento_id: int, db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_user)):
    ag = db.get(Agendamento, agendamento_id)
    if not ag:
        raise HTTPException(404, "Agendamento não encontrado.")
    return {
        "agendamento_id": ag.id, "clinica_id": ag.clinica_id,
        "inicio": ag.inicio, "versao": ag.equipe_versao or 0,
        "cirurgiao_id": ag.cirurgiao_id, "anestesista_id": ag.anestesista_id,
    }


def salvar_equipe(agendamento_id: int, payload: EquipeAgendamento,
                  db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if db.get(Agendamento, agendamento_id) is None:
        raise HTTPException(404, "Agendamento não encontrado.")
    validar_equipe(db, payload.cirurgiao_id, payload.anestesista_id)
    atualizado = db.query(Agendamento).filter(
        Agendamento.id == agendamento_id,
        func.coalesce(Agendamento.equipe_versao, 0) == payload.versao,
    ).update({
        Agendamento.cirurgiao_id: payload.cirurgiao_id,
        Agendamento.anestesista_id: payload.anestesista_id,
        Agendamento.equipe_versao: payload.versao + 1,
    }, synchronize_session=False)
    if not atualizado:
        db.rollback()
        raise HTTPException(409, "A equipe mudou. Reabra o agendamento para revisar.")
    db.commit()
    db.expire_all()
    return obter_equipe(agendamento_id, db, current_user)
