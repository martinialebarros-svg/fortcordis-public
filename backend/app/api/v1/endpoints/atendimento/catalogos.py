"""Catálogo de exames e painéis personalizados."""

import json
from datetime import datetime
from typing import List, Optional

from fastapi import Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.catalogo_exame import CatalogoExame, PainelExame, PainelExameItem
from app.models.user import User
from app.schemas.atendimento import CatalogoExameCustomPayload, PainelExamePayload
from app.services.atendimento.catalogo_exame_custom_service import (
    gerar_codigo_unico_catalogo_exame,
    obter_catalogo_exame_customizado,
)
from app.services.atendimento.painel_service import (
    CUSTOM_PAINEL_EXAME_PREFIX,
    gerar_codigo_unico_painel_exame,
    obter_painel_exame_customizado,
    resolver_ids_catalogo_exames,
    serializar_painel_exame_com_itens,
    substituir_itens_painel_exame,
)
from app.services.exam_catalog_service import (
    catalogo_exame_to_dict,
    montar_contexto_catalogo_exames,
)


def listar_catalogo_exames_atendimento(
    search: Optional[str] = None,
    categoria: Optional[str] = None,
    ativos: int = 1,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return montar_contexto_catalogo_exames(
        db,
        search=search,
        categoria=categoria,
        ativos=ativos,
    )


def _normalizar_sinonimos_catalogo_exame(values: List[str], nome: str) -> List[str]:
    normalized: List[str] = []
    seen = {nome.casefold()}
    for value in values:
        item = str(value or "").strip()
        key = item.casefold()
        if not item or key in seen:
            continue
        seen.add(key)
        normalized.append(item)
    return normalized


def _validar_nome_catalogo_exame_disponivel(
    db: Session,
    nome: str,
    *,
    ignore_id: Optional[int] = None,
) -> None:
    query = db.query(CatalogoExame).filter(
        CatalogoExame.ativo == 1,
        func.lower(CatalogoExame.nome) == nome.lower(),
    )
    if ignore_id is not None:
        query = query.filter(CatalogoExame.id != ignore_id)
    if query.first() is not None:
        raise HTTPException(status_code=409, detail="Ja existe um exame ativo com esse nome no catalogo.")


def _aplicar_payload_catalogo_exame_customizado(
    exame: CatalogoExame,
    payload: CatalogoExameCustomPayload,
) -> None:
    nome = (payload.nome or "").strip()
    categoria = (payload.categoria or "").strip()
    if len(nome) < 2:
        raise HTTPException(status_code=422, detail="Informe o nome do exame com pelo menos 2 caracteres.")
    if len(categoria) < 2:
        raise HTTPException(status_code=422, detail="Informe a categoria do exame com pelo menos 2 caracteres.")

    exame.nome = nome
    exame.categoria = categoria
    exame.subcategoria = (payload.subcategoria or "").strip() or None
    exame.especie_alvo = (payload.especie_alvo or "").strip() or None
    exame.prioridade_padrao = (payload.prioridade_padrao or "Rotina").strip() or "Rotina"
    exame.valor_padrao = float(payload.valor_padrao or 0)
    exame.preparo = (payload.preparo or "").strip() or None
    exame.observacoes_padrao = (payload.observacoes_padrao or "").strip() or None
    exame.sinonimos_json = json.dumps(
        _normalizar_sinonimos_catalogo_exame(payload.sinonimos, nome),
        ensure_ascii=False,
    )
    exame.ativo = 1
    exame.updated_at = datetime.now()


def criar_catalogo_exame_customizado_atendimento(
    payload: CatalogoExameCustomPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    nome = (payload.nome or "").strip()
    _validar_nome_catalogo_exame_disponivel(db, nome)
    exame = CatalogoExame(
        codigo=gerar_codigo_unico_catalogo_exame(db, nome),
        created_at=datetime.now(),
    )
    _aplicar_payload_catalogo_exame_customizado(exame, payload)
    db.add(exame)
    db.commit()
    db.refresh(exame)
    return catalogo_exame_to_dict(exame)


def atualizar_catalogo_exame_customizado_atendimento(
    exame_id: int,
    payload: CatalogoExameCustomPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    exame = obter_catalogo_exame_customizado(db, exame_id)
    nome = (payload.nome or "").strip()
    _validar_nome_catalogo_exame_disponivel(db, nome, ignore_id=exame.id)
    exame.codigo = gerar_codigo_unico_catalogo_exame(db, nome, ignore_id=exame.id)
    _aplicar_payload_catalogo_exame_customizado(exame, payload)
    db.commit()
    db.refresh(exame)
    return catalogo_exame_to_dict(exame)


def excluir_catalogo_exame_customizado_atendimento(
    exame_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    exame = obter_catalogo_exame_customizado(db, exame_id)
    db.query(PainelExameItem).filter(
        PainelExameItem.catalogo_exame_id == exame.id
    ).delete(synchronize_session=False)
    exame.ativo = 0
    exame.updated_at = datetime.now()
    db.commit()
    return {"message": "Exame customizado removido do catalogo.", "id": exame.id}


def listar_paineis_customizados_atendimento(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    paineis = (
        db.query(PainelExame)
        .filter(PainelExame.ativo == 1, PainelExame.codigo.like(f"{CUSTOM_PAINEL_EXAME_PREFIX}%"))
        .order_by(PainelExame.categoria.asc(), PainelExame.nome.asc())
        .all()
    )
    return [serializar_painel_exame_com_itens(db, painel) for painel in paineis]


def criar_painel_customizado_atendimento(
    payload: PainelExamePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    nome = (payload.nome or "").strip()
    if not nome:
        raise HTTPException(status_code=422, detail="Nome do painel e obrigatorio.")

    ordered_exam_ids = resolver_ids_catalogo_exames(db, payload)
    codigo = gerar_codigo_unico_painel_exame(db, nome)
    now = datetime.now()

    painel = PainelExame(
        codigo=codigo,
        nome=nome,
        categoria=(payload.categoria or "").strip(),
        especie_alvo=(payload.especie_alvo or "").strip(),
        observacoes=(payload.observacoes or "").strip(),
        ativo=1 if payload.ativo is None else int(payload.ativo),
        created_at=now,
        updated_at=now,
    )
    db.add(painel)
    db.flush()
    substituir_itens_painel_exame(db, painel.id, ordered_exam_ids)
    db.commit()
    db.refresh(painel)
    return serializar_painel_exame_com_itens(db, painel)


def atualizar_painel_customizado_atendimento(
    painel_id: int,
    payload: PainelExamePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    painel = obter_painel_exame_customizado(db, painel_id)
    nome = (payload.nome or "").strip()
    if not nome:
        raise HTTPException(status_code=422, detail="Nome do painel e obrigatorio.")

    ordered_exam_ids = resolver_ids_catalogo_exames(db, payload)
    painel.codigo = gerar_codigo_unico_painel_exame(db, nome, ignore_id=painel.id)
    painel.nome = nome
    painel.categoria = (payload.categoria or "").strip()
    painel.especie_alvo = (payload.especie_alvo or "").strip()
    painel.observacoes = (payload.observacoes or "").strip()
    painel.ativo = 1 if payload.ativo is None else int(payload.ativo)
    painel.updated_at = datetime.now()

    substituir_itens_painel_exame(db, painel.id, ordered_exam_ids)
    db.commit()
    db.refresh(painel)
    return serializar_painel_exame_com_itens(db, painel)


def excluir_painel_customizado_atendimento(
    painel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    painel = obter_painel_exame_customizado(db, painel_id)
    painel.ativo = 0
    painel.updated_at = datetime.now()
    db.commit()
    return {"message": "Painel removido com sucesso.", "id": painel_id}
