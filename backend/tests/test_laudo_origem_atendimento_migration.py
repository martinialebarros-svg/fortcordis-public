import importlib.util
import os
import sys
import tempfile
import unittest
from pathlib import Path

from sqlalchemy import create_engine, inspect, text

BACKEND_DIR = Path(__file__).resolve().parents[1]
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))

MIGRATION_PATH = BACKEND_DIR / "migrations" / "versions" / "20261222_116_laudo_origem_atendimento.py"
SPEC = importlib.util.spec_from_file_location("migration_20261222_116", MIGRATION_PATH)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"Nao foi possivel carregar migracao: {MIGRATION_PATH}")
MIGRATION = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MIGRATION)


class LaudoOrigemAtendimentoMigrationTest(unittest.TestCase):
    def test_upgrade_adds_column_and_backfills_domiciliar_from_agendamento(self) -> None:
        tmpdir = tempfile.TemporaryDirectory()
        engine = create_engine(f"sqlite:///{Path(tmpdir.name) / 'laudo-origem.db'}")
        try:
            with engine.begin() as conn:
                conn.execute(text(
                    """
                    CREATE TABLE agendamentos (
                        id INTEGER PRIMARY KEY,
                        origem_atendimento TEXT
                    )
                    """
                ))
                conn.execute(text(
                    """
                    CREATE TABLE laudos (
                        id INTEGER PRIMARY KEY,
                        agendamento_id INTEGER
                    )
                    """
                ))
                conn.execute(text(
                    "INSERT INTO agendamentos (id, origem_atendimento) VALUES (1, 'domiciliar'), (2, 'clinica_parceira')"
                ))
                conn.execute(text(
                    "INSERT INTO laudos (id, agendamento_id) VALUES (10, 1), (11, 2), (12, NULL)"
                ))
                MIGRATION.upgrade(conn, "sqlite")
                MIGRATION.upgrade(conn, "sqlite")
                rows = conn.execute(text(
                    "SELECT id, origem_atendimento FROM laudos ORDER BY id"
                )).fetchall()

            columns = {column["name"] for column in inspect(engine).get_columns("laudos")}
            self.assertIn("origem_atendimento", columns)
            self.assertEqual(rows[0], (10, "domiciliar"))
            self.assertIsNone(rows[1][1])
            self.assertIsNone(rows[2][1])
        finally:
            engine.dispose()
            tmpdir.cleanup()


if __name__ == "__main__":
    unittest.main()
