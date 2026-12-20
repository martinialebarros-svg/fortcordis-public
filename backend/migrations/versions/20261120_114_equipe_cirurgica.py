"""Equipe opcional do atendimento, sem concessão de acesso ao portal."""
from sqlalchemy import inspect, text

VERSION = "20261120_114"
DESCRIPTION = "Cirurgião e anestesista por atendimento"


def upgrade(connection, dialect):
    table = "atendimentos_clinicos"
    columns = {col["name"] for col in inspect(connection).get_columns(table)}
    for field in ("cirurgiao_id", "anestesista_id"):
        if field not in columns:
            connection.execute(text(
                f"ALTER TABLE {table} ADD COLUMN {field} INTEGER "
                "REFERENCES portal_partner_profiles(id)"
            ))
