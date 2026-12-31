import os
import sys
import threading
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from pydantic import ValidationError
from sqlalchemy import create_engine, text

BACKEND_DIR = Path(__file__).resolve().parents[1]
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("DATABASE_URL", "sqlite:///./fortcordis.db")
os.environ.setdefault("SECRET_KEY", "database-connection-pool-test-secret-key-1234567890")

from app.core.config import Settings
from app.db import database


class DatabaseConnectionPoolTest(unittest.TestCase):
    def setUp(self) -> None:
        self.pool_settings = SimpleNamespace(
            DATABASE_CONNECT_TIMEOUT_SECONDS=10,
            DATABASE_POOL_PRE_PING=True,
            DATABASE_POOL_SIZE=5,
            DATABASE_MAX_OVERFLOW=5,
            DATABASE_POOL_TIMEOUT_SECONDS=15,
            DATABASE_POOL_RECYCLE_SECONDS=1800,
        )

    def test_postgresql_options_bound_capacity_and_waits(self) -> None:
        options = database.build_database_engine_options(
            "postgresql+psycopg2://fortcordis:secret@db.example.test:5432/fortcordis",
            self.pool_settings,
        )

        self.assertEqual(
            options,
            {
                "connect_args": {"connect_timeout": 10},
                "pool_pre_ping": True,
                "pool_size": 5,
                "max_overflow": 5,
                "pool_timeout": 15,
                "pool_recycle": 1800,
                "poolclass": database.ObservedQueuePool,
            },
        )

    def test_sqlite_keeps_only_its_thread_compatibility_option(self) -> None:
        options = database.build_database_engine_options(
            "sqlite:///./fortcordis.db",
            self.pool_settings,
        )

        self.assertEqual(options, {"connect_args": {"check_same_thread": False}})

    def test_sqlite_memory_urls_use_live_thread_safe_pool(self) -> None:
        for url in (
            "sqlite://",
            "sqlite:///:memory:",
            "sqlite:///file:fortcordis?mode=memory&cache=shared&uri=true",
        ):
            with self.subTest(url=url):
                options = database.build_database_engine_options(url, self.pool_settings)
                self.assertEqual(
                    options,
                    {
                        "connect_args": {"check_same_thread": False},
                        "poolclass": database.LiveThreadSafeSingletonThreadPool,
                    },
                )

    def test_sqlite_memory_engine_uses_live_thread_safe_pool(self) -> None:
        engine = database.create_database_engine("sqlite://", self.pool_settings)
        try:
            self.assertIsInstance(engine.pool, database.LiveThreadSafeSingletonThreadPool)
            self.assertIsInstance(engine.pool.recreate(), database.LiveThreadSafeSingletonThreadPool)
        finally:
            engine.dispose()

    def _memory_engine(self, pool_size: int):
        return create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=database.LiveThreadSafeSingletonThreadPool,
            pool_size=pool_size,
        )

    def test_memory_pool_never_closes_connection_of_live_thread(self) -> None:
        engine = self._memory_engine(pool_size=2)
        holder_connected = threading.Event()
        release_holder = threading.Event()
        holder_result: dict = {}

        def holder() -> None:
            # Mantem a conexao em uso enquanto outras threads estouram o pool.
            try:
                with engine.connect() as conn:
                    conn.execute(text("CREATE TABLE t (x INTEGER)"))
                    conn.execute(text("INSERT INTO t VALUES (7)"))
                    holder_connected.set()
                    release_holder.wait(5)
                    holder_result["value"] = conn.execute(text("SELECT x FROM t")).scalar()
            except Exception as exc:  # pragma: no cover - so em regressao
                holder_result["error"] = repr(exc)
                holder_connected.set()

        def visitor(stop: threading.Event) -> None:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            stop.wait(5)

        stop_visitors = threading.Event()
        holder_thread = threading.Thread(target=holder)
        holder_thread.start()
        self.assertTrue(holder_connected.wait(5))
        visitors = [threading.Thread(target=visitor, args=(stop_visitors,)) for _ in range(4)]
        try:
            for thread in visitors:
                thread.start()
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            # Todas as threads seguem vivas: nenhuma conexao pode ter sido fechada.
            self.assertEqual(len(engine.pool._all_conns), 6)
        finally:
            release_holder.set()
            holder_thread.join(5)
            stop_visitors.set()
            for thread in visitors:
                thread.join(5)
            engine.dispose()

        self.assertEqual(holder_result, {"value": 7})

    def test_memory_pool_closes_connections_of_finished_threads(self) -> None:
        engine = self._memory_engine(pool_size=2)

        def touch() -> None:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))

        try:
            for _ in range(5):
                thread = threading.Thread(target=touch)
                thread.start()
                thread.join(5)
            # As conexoes das threads encerradas sao recolhidas na limpeza.
            self.assertLessEqual(len(engine.pool._all_conns), 2)
        finally:
            engine.dispose()

    def test_engine_factory_delegates_the_postgresql_options(self) -> None:
        database_url = "postgresql+psycopg2://fortcordis:secret@db.example.test:5432/fortcordis"
        with patch("app.db.database.create_engine") as create_engine:
            database.create_database_engine(database_url, self.pool_settings)

        create_engine.assert_called_once_with(
            database_url,
            connect_args={"connect_timeout": 10},
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=5,
            pool_timeout=15,
            pool_recycle=1800,
            poolclass=database.ObservedQueuePool,
        )

    def test_settings_reject_invalid_pool_capacity(self) -> None:
        with self.assertRaises(ValidationError):
            Settings(
                _env_file=None,
                DATABASE_URL="sqlite:///./fortcordis.db",
                DATABASE_POOL_SIZE=0,
            )


if __name__ == "__main__":
    unittest.main()
