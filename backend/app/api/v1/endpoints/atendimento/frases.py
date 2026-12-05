"""Biblioteca de frases clínicas e operações de manutenção."""

from typing import Optional

from fastapi import Depends, Query
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.atendimento import ClinicalPhrasePayload
from app.services.atendimento.clinical_phrase_crud_service import (
    atualizar_frase_clinica,
    criar_frase_clinica,
    desativar_frase_clinica,
    restaurar_frase_clinica,
)
from app.services.clinical_phrase_service import montar_contexto_frases_clinicas


def listar_frases_clinicas_atendimento(
    secao: Optional[str] = None,
    search: Optional[str] = None,
    include_inactive: int = 0,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=500, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return montar_contexto_frases_clinicas(
        db,
        secao=(secao or "").strip() or None,
        search=(search or "").strip() or None,
        include_inactive=bool(include_inactive),
        skip=skip,
        limit=limit,
    )


def criar_frase_clinica_atendimento(
    payload: ClinicalPhrasePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return criar_frase_clinica(db, payload, created_by=current_user.id)


def atualizar_frase_clinica_atendimento(
    phrase_id: int,
    payload: ClinicalPhrasePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return atualizar_frase_clinica(db, phrase_id, payload)


def desativar_frase_clinica_atendimento(
    phrase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return desativar_frase_clinica(db, phrase_id)


def restaurar_frase_clinica_atendimento(
    phrase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return restaurar_frase_clinica(db, phrase_id)
