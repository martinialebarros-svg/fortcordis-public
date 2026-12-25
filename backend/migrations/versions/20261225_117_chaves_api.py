"""Chaves de API (leitura em qualquer ambiente, escrita so fora de producao)."""

from sqlalchemy import text

VERSION = "20261225_117"
DESCRIPTION = "Cria a tabela de chaves de API, guardadas apenas como SHA-256"


def upgrade(connection, dialect):
    from app.models.chave_api import ChaveApi

    ChaveApi.__table__.create(connection, checkfirst=True)
    if dialect == "postgresql":
        table = ChaveApi.__tablename__
        connection.execute(text(f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY'))
        connection.execute(text(f'REVOKE ALL ON "{table}" FROM PUBLIC'))
        for role in ("anon", "authenticated"):
            if connection.execute(text("SELECT 1 FROM pg_roles WHERE rolname=:role"), {"role": role}).scalar():
                connection.execute(text(f'REVOKE ALL ON "{table}" FROM "{role}"'))
