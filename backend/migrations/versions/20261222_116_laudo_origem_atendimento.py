"""Marca no laudo se o atendimento foi domiciliar, inclusive sem agenda."""
from sqlalchemy import inspect, text
from sqlalchemy.engine import Connection

VERSION = "20261222_116"
DESCRIPTION = "Adiciona origem_atendimento em laudos para envio domiciliar ao tutor"


def upgrade(connection: Connection, dialect: str) -> None:
    inspector = inspect(connection)
    if not inspector.has_table("laudos"):
        return

    columns = {column["name"] for column in inspector.get_columns("laudos")}
    if "origem_atendimento" not in columns:
        connection.execute(text(
            "ALTER TABLE laudos ADD COLUMN origem_atendimento VARCHAR(32)"
        ))

    if not inspector.has_table("agendamentos"):
        return
    agendamento_columns = {column["name"] for column in inspector.get_columns("agendamentos")}
    if "origem_atendimento" not in agendamento_columns:
        return

    connection.execute(text(
        """
        UPDATE laudos
           SET origem_atendimento = 'domiciliar'
         WHERE (origem_atendimento IS NULL OR TRIM(origem_atendimento) = '')
           AND agendamento_id IN (
                SELECT id FROM agendamentos WHERE origem_atendimento = 'domiciliar'
           )
        """
    ))
