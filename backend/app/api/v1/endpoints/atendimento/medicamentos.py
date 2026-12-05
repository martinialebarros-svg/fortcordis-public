"""Consulta, cadastro, edição e desativação no banco de medicamentos."""

import json
from datetime import datetime
from typing import Optional

from fastapi import Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import Medicamento
from app.models.user import User
from app.schemas.atendimento import MedicamentoPayload
from app.services.medication_automation import medication_to_dict


def _serialize_medicamento(item: Medicamento) -> dict:
    return medication_to_dict(item)


def listar_medicamentos(
    search: Optional[str] = None,
    ativos: int = 1,
    skip: int = 0,
    limit: int = 200,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    query = db.query(Medicamento)
    if ativos == 1:
        query = query.filter(Medicamento.ativo == 1)
    if search:
        termo = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Medicamento.nome.ilike(termo),
                Medicamento.principio_ativo.ilike(termo),
                Medicamento.categoria.ilike(termo),
                Medicamento.classe_terapeutica.ilike(termo),
            )
        )

    total = query.count()
    items = (
        query.order_by(Medicamento.nome.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "items": [_serialize_medicamento(item) for item in items],
    }


def criar_medicamento(
    payload: MedicamentoPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    nome_limpo = payload.nome.strip()
    if not nome_limpo:
        raise HTTPException(status_code=422, detail="Nome do medicamento e obrigatorio.")

    duplicado = (
        db.query(Medicamento)
        .filter(Medicamento.nome.ilike(nome_limpo))
        .first()
    )
    if duplicado:
        raise HTTPException(status_code=400, detail="Ja existe medicamento com esse nome.")

    medicamento = Medicamento(
        nome=nome_limpo,
        principio_ativo=payload.principio_ativo or "",
        concentracao=payload.concentracao or "",
        forma_farmaceutica=payload.forma_farmaceutica or "",
        categoria=payload.categoria or "",
        classe_terapeutica=payload.classe_terapeutica or "",
        especie_alvo=payload.especie_alvo or "Canina,Felina",
        dose_min_mg_kg=payload.dose_min_mg_kg,
        dose_max_mg_kg=payload.dose_max_mg_kg,
        dose_intervalo_horas=payload.dose_intervalo_horas,
        dose_unidade=payload.dose_unidade or "mg/kg",
        via_padrao=payload.via_padrao or "",
        duracao_padrao=payload.duracao_padrao or "",
        concentracao_mg_ml=payload.concentracao_mg_ml,
        concentracao_mg_comprimido=payload.concentracao_mg_comprimido,
        indicacoes=payload.indicacoes or "",
        contraindicacoes=payload.contraindicacoes or "",
        interacoes_json=json.dumps(payload.interacoes or []),
        observacao_seguranca=payload.observacao_seguranca or "",
        parametrizacao_origem=payload.parametrizacao_origem or "manual",
        observacoes=payload.observacoes or "",
        ativo=1 if payload.ativo else 0,
        created_at=datetime.now(),
        updated_at=datetime.now(),
    )
    db.add(medicamento)
    db.commit()
    db.refresh(medicamento)
    return _serialize_medicamento(medicamento)


def atualizar_medicamento(
    medicamento_id: int,
    payload: MedicamentoPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    medicamento = db.query(Medicamento).filter(Medicamento.id == medicamento_id).first()
    if not medicamento:
        raise HTTPException(status_code=404, detail="Medicamento nao encontrado.")

    nome_limpo = payload.nome.strip()
    if not nome_limpo:
        raise HTTPException(status_code=422, detail="Nome do medicamento e obrigatorio.")

    duplicado = (
        db.query(Medicamento)
        .filter(Medicamento.id != medicamento_id, Medicamento.nome.ilike(nome_limpo))
        .first()
    )
    if duplicado:
        raise HTTPException(status_code=400, detail="Ja existe medicamento com esse nome.")

    medicamento.nome = nome_limpo
    medicamento.principio_ativo = payload.principio_ativo or ""
    medicamento.concentracao = payload.concentracao or ""
    medicamento.forma_farmaceutica = payload.forma_farmaceutica or ""
    medicamento.categoria = payload.categoria or ""
    medicamento.classe_terapeutica = payload.classe_terapeutica or ""
    medicamento.especie_alvo = payload.especie_alvo or "Canina,Felina"
    medicamento.dose_min_mg_kg = payload.dose_min_mg_kg
    medicamento.dose_max_mg_kg = payload.dose_max_mg_kg
    medicamento.dose_intervalo_horas = payload.dose_intervalo_horas
    medicamento.dose_unidade = payload.dose_unidade or "mg/kg"
    medicamento.via_padrao = payload.via_padrao or ""
    medicamento.duracao_padrao = payload.duracao_padrao or ""
    medicamento.concentracao_mg_ml = payload.concentracao_mg_ml
    medicamento.concentracao_mg_comprimido = payload.concentracao_mg_comprimido
    medicamento.indicacoes = payload.indicacoes or ""
    medicamento.contraindicacoes = payload.contraindicacoes or ""
    medicamento.interacoes_json = json.dumps(payload.interacoes or [])
    medicamento.observacao_seguranca = payload.observacao_seguranca or ""
    medicamento.parametrizacao_origem = payload.parametrizacao_origem or medicamento.parametrizacao_origem or "manual"
    medicamento.observacoes = payload.observacoes or ""
    medicamento.ativo = 1 if payload.ativo else 0
    medicamento.updated_at = datetime.now()

    db.commit()
    db.refresh(medicamento)
    return _serialize_medicamento(medicamento)


def desativar_medicamento(
    medicamento_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    medicamento = db.query(Medicamento).filter(Medicamento.id == medicamento_id).first()
    if not medicamento:
        raise HTTPException(status_code=404, detail="Medicamento nao encontrado.")

    medicamento.ativo = 0
    medicamento.updated_at = datetime.now()
    db.commit()
    return {"message": "Medicamento desativado com sucesso.", "id": medicamento_id}
