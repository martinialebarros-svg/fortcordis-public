from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.sql import func

from app.db.database import Base


class ChaveApi(Base):
    """Chave de API ligada ao usuario que a criou.

    escopo "leitura" so consulta; escopo "escrita" tambem grava, mas so vale
    no Stage (APP_ENV=stage). Guarda apenas o SHA-256 do segredo; o segredo e mostrado
    uma unica vez, na criacao.
    """

    __tablename__ = "chaves_api"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False, index=True)
    nome = Column(String(120), nullable=False)
    escopo = Column(String(16), nullable=False, default="leitura")
    prefixo = Column(String(16), nullable=False)
    segredo_hash = Column(String(64), nullable=False, unique=True, index=True)
    criada_em = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    expira_em = Column(DateTime(timezone=True), nullable=False)
    revogada_em = Column(DateTime(timezone=True), nullable=True)
    ultimo_uso_em = Column(DateTime(timezone=True), nullable=True)
