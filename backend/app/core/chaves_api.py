"""Chaves de API.

Uma chave autentica como o usuario que a criou e segue as permissoes dele.

- escopo "leitura": so consultas (GET/HEAD); pode existir em qualquer ambiente.
- escopo "escrita": consultas e gravacoes; so e criada e so funciona com
  APP_ENV=stage (ou staging), com validade de ate 180 dias. Qualquer outro
  valor, inclusive o padrao "development" e producao, bloqueia a escrita: se o
  .env de producao nao disser nada, a chave continua so lendo.

Nenhuma chave usa as rotas de sessao do navegador (/auth, exceto /auth/me) nem
as de administracao (/admin): chave nao cria chave, usuario ou permissao.

O servidor guarda apenas o SHA-256 do segredo: o segredo tem 256 bits
aleatorios, entao um hash rapido basta e a busca e direta pelo hash.
"""
from __future__ import annotations

import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.chave_api import ChaveApi
from app.models.user import User

PREFIXO_CHAVE = "fcapi_"
ESCOPO_LEITURA = "leitura"
ESCOPO_ESCRITA = "escrita"
ESCOPOS = (ESCOPO_LEITURA, ESCOPO_ESCRITA)
METODOS_LEITURA = frozenset({"GET", "HEAD"})
VALIDADE_PADRAO_DIAS = {ESCOPO_LEITURA: 90, ESCOPO_ESCRITA: 90}
VALIDADE_MAXIMA_DIAS = {ESCOPO_LEITURA: 365, ESCOPO_ESCRITA: 180}
# Atualizar o ultimo uso a cada pedido gravaria no banco a cada consulta.
INTERVALO_REGISTRO_USO = timedelta(minutes=10)
_PREFIXOS_BLOQUEADOS = ("/api/v1/auth", "/api/v1/admin")
_ROTAS_LIBERADAS = frozenset({"/api/v1/auth/me"})
_AMBIENTES_COM_ESCRITA = frozenset({"stage", "staging"})


class ChaveApiInvalida(Exception):
    """Chave inexistente, revogada, expirada ou de usuario inativo."""


class ChaveApiNaoPermitida(Exception):
    """Chave valida usada fora do que ela permite."""


def eh_chave_api(token: str | None) -> bool:
    return bool(token) and str(token).startswith(PREFIXO_CHAVE)


def escrita_permitida_no_ambiente() -> bool:
    return str(settings.APP_ENV or "").strip().lower() in _AMBIENTES_COM_ESCRITA


def hash_segredo(segredo: str) -> str:
    return hashlib.sha256(segredo.encode("utf-8")).hexdigest()


def gerar_segredo() -> str:
    return PREFIXO_CHAVE + secrets.token_urlsafe(32)


def prefixo_exibicao(segredo: str) -> str:
    return segredo[: len(PREFIXO_CHAVE) + 6]


def _agora() -> datetime:
    return datetime.now(timezone.utc)


def _como_utc(valor: datetime | None) -> datetime | None:
    if valor is None:
        return None
    if valor.tzinfo is None:
        return valor.replace(tzinfo=timezone.utc)
    return valor


def criar_chave(
    db: Session, *, usuario: User, nome: str, escopo: str, validade_dias: int
) -> tuple[ChaveApi, str]:
    if escopo not in ESCOPOS:
        raise ValueError("escopo invalido")
    if escopo == ESCOPO_ESCRITA and not escrita_permitida_no_ambiente():
        raise ChaveApiNaoPermitida("Chave de escrita so pode ser criada no Stage.")
    dias = int(validade_dias)
    if dias < 1 or dias > VALIDADE_MAXIMA_DIAS[escopo]:
        raise ValueError("validade fora do limite")
    segredo = gerar_segredo()
    chave = ChaveApi(
        usuario_id=usuario.id,
        nome=nome.strip()[:120],
        escopo=escopo,
        prefixo=prefixo_exibicao(segredo),
        segredo_hash=hash_segredo(segredo),
        expira_em=_agora() + timedelta(days=dias),
    )
    db.add(chave)
    db.flush()
    return chave, segredo


def verificar_uso_permitido(chave: ChaveApi, metodo: str, caminho: str) -> None:
    caminho = (caminho or "").rstrip("/") or "/"
    if caminho not in _ROTAS_LIBERADAS and any(
        caminho == prefixo or caminho.startswith(prefixo + "/") for prefixo in _PREFIXOS_BLOQUEADOS
    ):
        raise ChaveApiNaoPermitida("Esta rota nao aceita chave de API.")
    if (metodo or "").upper() in METODOS_LEITURA:
        return
    if chave.escopo != ESCOPO_ESCRITA:
        raise ChaveApiNaoPermitida("Chave de API somente leitura: use apenas consultas (GET).")
    if not escrita_permitida_no_ambiente():
        raise ChaveApiNaoPermitida("Chave de escrita so vale no Stage.")


def carregar_chave(db: Session, segredo: str) -> tuple[ChaveApi, User]:
    if not eh_chave_api(segredo):
        raise ChaveApiInvalida("formato")
    chave = db.query(ChaveApi).filter(ChaveApi.segredo_hash == hash_segredo(segredo)).first()
    if chave is None or chave.revogada_em is not None:
        raise ChaveApiInvalida("inexistente ou revogada")
    agora = _agora()
    if _como_utc(chave.expira_em) <= agora:
        raise ChaveApiInvalida("expirada")
    usuario = db.query(User).filter(User.id == chave.usuario_id).first()
    if usuario is None or usuario.ativo != 1:
        raise ChaveApiInvalida("usuario inativo")

    ultimo = _como_utc(chave.ultimo_uso_em)
    if ultimo is None or agora - ultimo >= INTERVALO_REGISTRO_USO:
        chave.ultimo_uso_em = agora
        try:
            db.commit()
        except Exception:
            db.rollback()
    return chave, usuario
