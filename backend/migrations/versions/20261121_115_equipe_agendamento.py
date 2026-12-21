"""Migra somente vínculos inequívocos. Nunca procura a equipe pelo paciente."""
from sqlalchemy import inspect, text

VERSION = "20261121_115"
DESCRIPTION = "Equipe cirúrgica independente por agendamento"


def upgrade(connection, dialect):
    columns = {c["name"] for c in inspect(connection).get_columns("agendamentos")}
    for campo in ("cirurgiao_id", "anestesista_id", "equipe_versao"):
        if campo not in columns:
            connection.execute(text(f"ALTER TABLE agendamentos ADD COLUMN {campo} INTEGER"))
    if not inspect(connection).has_table("atendimentos_clinicos"):
        return
    connection.execute(text("""
        UPDATE agendamentos AS ag
           SET cirurgiao_id = a.cirurgiao_id, anestesista_id = a.anestesista_id,
               equipe_versao = 1
          FROM atendimentos_clinicos AS a
         WHERE ag.id = a.agendamento_id AND ag.paciente_id = a.paciente_id
           AND (ag.clinica_id = a.clinica_id OR (ag.clinica_id IS NULL AND a.clinica_id IS NULL))
           AND ag.equipe_versao IS NULL
           AND ag.cirurgiao_id IS NULL AND ag.anestesista_id IS NULL
           AND (a.cirurgiao_id IS NOT NULL OR a.anestesista_id IS NOT NULL)
           AND NOT EXISTS (SELECT 1 FROM atendimentos_clinicos AS outro
                            WHERE outro.agendamento_id = ag.id AND outro.id <> a.id)
    """))
