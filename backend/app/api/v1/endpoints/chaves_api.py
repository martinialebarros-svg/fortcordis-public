"""Gestao de chaves de API (apenas administradores, apenas pela sessao).

As rotas /admin nao aceitam chave de API (ver app.core.chaves_api), entao uma
chave nunca cria, lista ou revoga chaves.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core import chaves_api
from app.core.security import require_papel
from app.db.database import get_db
from app.models.chave_api import ChaveApi
from app.models.user import User
from app.services.auditoria_service import registrar_auditoria

router = APIRouter()


class ChaveApiCreate(BaseModel):
    nome: str = Field(..., min_length=1, max_length=120)
    escopo: Literal["leitura", "escrita"] = "leitura"
    validade_dias: Optional[int] = Field(None, ge=1)


def _iso(valor: datetime | None) -> str | None:
    if valor is None:
        return None
    if valor.tzinfo is None:
        valor = valor.replace(tzinfo=timezone.utc)
    return valor.isoformat()


def _situacao(chave: ChaveApi) -> str:
    if chave.revogada_em is not None:
        return "revogada"
    expira = chave.expira_em
    if expira is not None and expira.tzinfo is None:
        expira = expira.replace(tzinfo=timezone.utc)
    if expira is not None and expira <= datetime.now(timezone.utc):
        return "expirada"
    return "ativa"


def _serializar(chave: ChaveApi, usuarios: dict[int, User]) -> dict:
    dono = usuarios.get(chave.usuario_id)
    return {
        "id": chave.id,
        "nome": chave.nome,
        "escopo": chave.escopo,
        "prefixo": chave.prefixo,
        "usuario_id": chave.usuario_id,
        "usuario_nome": getattr(dono, "nome", None),
        "criada_em": _iso(chave.criada_em),
        "expira_em": _iso(chave.expira_em),
        "revogada_em": _iso(chave.revogada_em),
        "ultimo_uso_em": _iso(chave.ultimo_uso_em),
        "situacao": _situacao(chave),
    }


def _usuarios_das_chaves(db: Session, chaves: list[ChaveApi]) -> dict[int, User]:
    ids = {c.usuario_id for c in chaves}
    if not ids:
        return {}
    return {u.id: u for u in db.query(User).filter(User.id.in_(ids)).all()}


@router.get("/opcoes")
def opcoes_chaves(current_user: User = Depends(require_papel("admin"))):
    _ = current_user
    return {
        "escrita_permitida": chaves_api.escrita_permitida_no_ambiente(),
        "validade_padrao_dias": chaves_api.VALIDADE_PADRAO_DIAS,
        "validade_maxima_dias": chaves_api.VALIDADE_MAXIMA_DIAS,
    }


@router.get("")
def listar_chaves(
    current_user: User = Depends(require_papel("admin")),
    db: Session = Depends(get_db),
):
    _ = current_user
    chaves = db.query(ChaveApi).order_by(ChaveApi.criada_em.desc(), ChaveApi.id.desc()).all()
    usuarios = _usuarios_das_chaves(db, chaves)
    return [_serializar(c, usuarios) for c in chaves]


@router.post("", status_code=status.HTTP_201_CREATED)
def criar_chave(
    payload: ChaveApiCreate,
    request: Request,
    current_user: User = Depends(require_papel("admin")),
    db: Session = Depends(get_db),
):
    nome = payload.nome.strip()
    if not nome:
        raise HTTPException(status_code=400, detail="Informe um nome para a chave.")
    validade = payload.validade_dias or chaves_api.VALIDADE_PADRAO_DIAS[payload.escopo]
    maxima = chaves_api.VALIDADE_MAXIMA_DIAS[payload.escopo]
    if validade > maxima:
        raise HTTPException(status_code=400, detail=f"Validade maxima para chave de {payload.escopo}: {maxima} dias.")
    try:
        chave, segredo = chaves_api.criar_chave(
            db, usuario=current_user, nome=nome, escopo=payload.escopo, validade_dias=validade
        )
    except chaves_api.ChaveApiNaoPermitida as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    registrar_auditoria(
        current_user=current_user,
        modulo="usuarios_permissoes",
        entidade="chave_api",
        entidade_id=chave.id,
        acao="CRIAR",
        descricao=f"Chave de API ({chave.escopo}) criada: {chave.nome} ({chave.prefixo}...)",
        detalhes={"escopo": chave.escopo, "validade_dias": validade},
        request=request,
        db=db,
    )
    db.commit()
    db.refresh(chave)
    resposta = _serializar(chave, {current_user.id: current_user})
    # O segredo so aparece aqui; o servidor guarda apenas o hash.
    resposta["chave"] = segredo
    return resposta


@router.delete("/{chave_id}")
def revogar_chave(
    chave_id: int,
    request: Request,
    current_user: User = Depends(require_papel("admin")),
    db: Session = Depends(get_db),
):
    chave = db.query(ChaveApi).filter(ChaveApi.id == chave_id).first()
    if chave is None:
        raise HTTPException(status_code=404, detail="Chave nao encontrada.")
    if chave.revogada_em is None:
        chave.revogada_em = datetime.now(timezone.utc)
        registrar_auditoria(
            current_user=current_user,
            modulo="usuarios_permissoes",
            entidade="chave_api",
            entidade_id=chave.id,
            acao="REVOGAR",
            descricao=f"Chave de API ({chave.escopo}) revogada: {chave.nome} ({chave.prefixo}...)",
            request=request,
            db=db,
        )
        db.commit()
        db.refresh(chave)
    return _serializar(chave, _usuarios_das_chaves(db, [chave]))
