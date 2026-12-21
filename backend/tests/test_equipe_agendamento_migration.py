import runpy
import unittest
from pathlib import Path

from sqlalchemy import create_engine, text


class EquipeAgendamentoMigrationTest(unittest.TestCase):
    def test_migracao_sem_heranca_por_paciente(self):
        versoes = Path(__file__).resolve().parents[1] / "migrations" / "versions"
        upgrade = runpy.run_path(str(versoes / "20261121_115_equipe_agendamento.py"))["upgrade"]
        with create_engine("sqlite://").begin() as db:
            db.execute(text("CREATE TABLE agendamentos (id INTEGER PRIMARY KEY, paciente_id INTEGER, clinica_id INTEGER)"))
            db.execute(text("""CREATE TABLE atendimentos_clinicos (
                id INTEGER PRIMARY KEY, agendamento_id INTEGER, paciente_id INTEGER,
                clinica_id INTEGER, cirurgiao_id INTEGER, anestesista_id INTEGER)"""))
            db.execute(text("INSERT INTO agendamentos VALUES (1,7,3),(2,7,3),(3,7,3),(4,7,3)"))
            db.execute(text("""INSERT INTO atendimentos_clinicos VALUES
                (1,1,7,3,5,6),(2,NULL,7,3,8,9),(3,3,99,3,5,6),
                (4,4,7,3,12,13),(5,4,7,3,14,15)"""))
            upgrade(db, "sqlite")
            consulta = text("SELECT cirurgiao_id, anestesista_id FROM agendamentos ORDER BY id")
            self.assertEqual(db.execute(consulta).all(), [(5, 6)] + [(None, None)] * 3)
            db.execute(text("UPDATE agendamentos SET cirurgiao_id=NULL, anestesista_id=NULL, equipe_versao=2 WHERE id=1"))
            upgrade(db, "sqlite")
            self.assertEqual(db.execute(consulta).all(), [(None, None)] * 4)
