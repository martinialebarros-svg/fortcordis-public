"""O diagnóstico da VPS não pode imprimir credenciais nem mensagens brutas de erro."""
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
SCRIPT = BACKEND_DIR / "diagnostico_vps.py"

SENHA = "SenhaMarcadorDiag9f3"
USUARIO = "usuariomarcadordiag"
HOST = "hostmarcadordiag.invalid"
CHAVE = "ChaveMarcadorDiag-0123456789abcdefghijklmnopqrstuvwxyz"


def executar_diagnostico(database_url: str) -> str:
    env = {
        key: value for key, value in os.environ.items()
        if key not in {"DATABASE_URL", "SECRET_KEY"}
    }
    env.update({"DATABASE_URL": database_url, "SECRET_KEY": CHAVE, "PYTHONIOENCODING": "utf-8"})
    resultado = subprocess.run(
        [sys.executable, str(SCRIPT)],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=120,
    )
    return resultado.stdout + resultado.stderr


class DiagnosticoVpsSigiloTest(unittest.TestCase):
    def assert_sem_segredos(self, saida: str, *marcadores: str) -> None:
        for marcador in (SENHA, CHAVE, CHAVE[:10], *marcadores):
            self.assertNotIn(marcador, saida)

    def test_postgres_inacessivel_nao_expoe_url_nem_erro_bruto(self) -> None:
        url = (
            f"postgresql://{USUARIO}:{SENHA}@{HOST}:5432/bancomarcadordiag"
            "?connect_timeout=3"
        )
        saida = executar_diagnostico(url)

        self.assert_sem_segredos(saida, USUARIO, HOST, "bancomarcadordiag", url)
        self.assertIn("DATABASE_URL: definida", saida)
        self.assertIn("SECRET_KEY: definida", saida)
        self.assertIn("Tipo de banco configurado: PostgreSQL", saida)
        self.assertIn("Não foi possível validar a conexão (", saida)

    def test_sqlite_acessivel_nao_expoe_caminho_nem_chave(self) -> None:
        with tempfile.TemporaryDirectory(prefix="pastamarcadordiag-") as pasta:
            caminho = Path(pasta) / "bancomarcadordiag.db"
            url = f"sqlite:///{caminho}"
            saida = executar_diagnostico(url)

        self.assert_sem_segredos(saida, "pastamarcadordiag", "bancomarcadordiag", url)
        self.assertIn("Tipo de banco configurado: SQLite", saida)
        self.assertIn("Conexão estabelecida", saida)


if __name__ == "__main__":
    unittest.main()
