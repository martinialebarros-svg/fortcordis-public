import os
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

BACKEND_DIR = Path(__file__).resolve().parents[1]
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("DATABASE_URL", "sqlite:///./fortcordis.db")
os.environ.setdefault("SECRET_KEY", "chaves-api-test-secret-key-1234567890")

from fastapi import Depends, FastAPI, WebSocketException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core import chaves_api, security
from app.core.config import settings
from app.db.database import Base, get_db
from app.models.chave_api import ChaveApi
from app.models.papel import Papel, usuario_papel
from app.models.user import User


def _sessao():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(
        engine,
        tables=[User.__table__, Papel.__table__, usuario_papel, ChaveApi.__table__],
    )
    return sessionmaker(bind=engine, autoflush=False, autocommit=False)


class _Base(unittest.TestCase):
    def setUp(self):
        self.SessionLocal = _sessao()
        self.db = self.SessionLocal()
        admin = Papel(nome="admin")
        self.db.add(admin)
        self.usuario = User(email="admin@example.com", nome="Admin", ativo=1)
        self.usuario.papeis = [admin]
        self.db.add(self.usuario)
        self.db.commit()
        self.env = mock.patch.object(settings, "APP_ENV", "stage")
        self.env.start()

    def tearDown(self):
        self.env.stop()
        self.db.close()


class CriarECarregarTest(_Base):
    def test_guarda_so_o_hash_e_mostra_o_segredo_uma_vez(self):
        chave, segredo = chaves_api.criar_chave(
            self.db, usuario=self.usuario, nome="Conferencias", escopo="leitura", validade_dias=30
        )
        self.db.commit()
        self.assertTrue(segredo.startswith("fcapi_"))
        self.assertGreater(len(segredo), 40)
        self.assertNotEqual(chave.segredo_hash, segredo)
        self.assertEqual(chave.segredo_hash, chaves_api.hash_segredo(segredo))
        self.assertTrue(segredo.startswith(chave.prefixo))
        self.assertNotIn(segredo, repr(chave.__dict__))

    def test_carrega_usuario_e_registra_uso(self):
        chave, segredo = chaves_api.criar_chave(
            self.db, usuario=self.usuario, nome="x", escopo="leitura", validade_dias=1
        )
        self.db.commit()
        achada, usuario = chaves_api.carregar_chave(self.db, segredo)
        self.assertEqual(achada.id, chave.id)
        self.assertEqual(usuario.id, self.usuario.id)
        self.assertIsNotNone(achada.ultimo_uso_em)

    def test_recusa_segredo_errado_revogada_expirada_e_usuario_inativo(self):
        chave, segredo = chaves_api.criar_chave(
            self.db, usuario=self.usuario, nome="x", escopo="leitura", validade_dias=1
        )
        self.db.commit()
        with self.assertRaises(chaves_api.ChaveApiInvalida):
            chaves_api.carregar_chave(self.db, segredo + "x")
        with self.assertRaises(chaves_api.ChaveApiInvalida):
            chaves_api.carregar_chave(self.db, "nao-e-chave")

        chave.expira_em = datetime.now(timezone.utc) - timedelta(seconds=1)
        self.db.commit()
        with self.assertRaises(chaves_api.ChaveApiInvalida):
            chaves_api.carregar_chave(self.db, segredo)

        chave.expira_em = datetime.now(timezone.utc) + timedelta(days=1)
        chave.revogada_em = datetime.now(timezone.utc)
        self.db.commit()
        with self.assertRaises(chaves_api.ChaveApiInvalida):
            chaves_api.carregar_chave(self.db, segredo)

        chave.revogada_em = None
        self.usuario.ativo = 0
        self.db.commit()
        with self.assertRaises(chaves_api.ChaveApiInvalida):
            chaves_api.carregar_chave(self.db, segredo)

    def test_validade_tem_limite_por_escopo(self):
        with self.assertRaises(ValueError):
            chaves_api.criar_chave(self.db, usuario=self.usuario, nome="x", escopo="leitura", validade_dias=366)
        with self.assertRaises(ValueError):
            chaves_api.criar_chave(self.db, usuario=self.usuario, nome="x", escopo="escrita", validade_dias=181)
        with self.assertRaises(ValueError):
            chaves_api.criar_chave(self.db, usuario=self.usuario, nome="x", escopo="tudo", validade_dias=1)

    def test_chave_de_escrita_so_e_criada_no_stage(self):
        for ambiente in ("production", "development"):
            with mock.patch.object(settings, "APP_ENV", ambiente):
                with self.assertRaises(chaves_api.ChaveApiNaoPermitida, msg=ambiente):
                    chaves_api.criar_chave(
                        self.db, usuario=self.usuario, nome="x", escopo="escrita", validade_dias=1
                    )
        with mock.patch.object(settings, "APP_ENV", "production"):
            with self.assertRaises(chaves_api.ChaveApiNaoPermitida):
                chaves_api.criar_chave(
                    self.db, usuario=self.usuario, nome="x", escopo="escrita", validade_dias=1
                )
            chave, _ = chaves_api.criar_chave(
                self.db, usuario=self.usuario, nome="x", escopo="leitura", validade_dias=1
            )
            self.assertEqual(chave.escopo, "leitura")


class UsoPermitidoTest(unittest.TestCase):
    def setUp(self):
        self.leitura = ChaveApi(escopo="leitura")
        self.escrita = ChaveApi(escopo="escrita")
        self.env = mock.patch.object(settings, "APP_ENV", "stage")
        self.env.start()

    def tearDown(self):
        self.env.stop()

    def test_leitura_so_consulta(self):
        chaves_api.verificar_uso_permitido(self.leitura, "GET", "/api/v1/financeiro/transacoes")
        chaves_api.verificar_uso_permitido(self.leitura, "HEAD", "/api/v1/agenda")
        for metodo in ("POST", "PUT", "PATCH", "DELETE"):
            with self.assertRaises(chaves_api.ChaveApiNaoPermitida):
                chaves_api.verificar_uso_permitido(self.leitura, metodo, "/api/v1/agenda")

    def test_escrita_grava_fora_de_producao(self):
        for metodo in ("GET", "POST", "PUT", "PATCH", "DELETE"):
            chaves_api.verificar_uso_permitido(self.escrita, metodo, "/api/v1/ordens-servico/1")

    def test_escrita_so_grava_no_stage(self):
        for ambiente in ("production", "development", "", "prod", "Producao"):
            with mock.patch.object(settings, "APP_ENV", ambiente):
                chaves_api.verificar_uso_permitido(self.escrita, "GET", "/api/v1/agenda")
                with self.assertRaises(chaves_api.ChaveApiNaoPermitida, msg=ambiente):
                    chaves_api.verificar_uso_permitido(self.escrita, "POST", "/api/v1/agenda")
        for ambiente in ("stage", "STAGING"):
            with mock.patch.object(settings, "APP_ENV", ambiente):
                chaves_api.verificar_uso_permitido(self.escrita, "POST", "/api/v1/agenda")

    def test_rotas_de_sessao_e_administracao_bloqueadas(self):
        for chave in (self.leitura, self.escrita):
            chaves_api.verificar_uso_permitido(chave, "GET", "/api/v1/auth/me")
            for caminho in (
                "/api/v1/auth/session",
                "/api/v1/auth/refresh",
                "/api/v1/auth",
                "/api/v1/admin/chaves-api",
                "/api/v1/admin/usuarios",
                "/api/v1/admin",
            ):
                with self.assertRaises(chaves_api.ChaveApiNaoPermitida, msg=caminho):
                    chaves_api.verificar_uso_permitido(chave, "GET", caminho)
        with self.assertRaises(chaves_api.ChaveApiNaoPermitida):
            chaves_api.verificar_uso_permitido(self.escrita, "POST", "/api/v1/admin/usuarios")


class GetCurrentUserTest(_Base):
    def setUp(self):
        super().setUp()
        app = FastAPI()

        @app.get("/api/v1/agenda")
        def ler(user: User = Depends(security.get_current_user)):
            return {"id": user.id}

        @app.post("/api/v1/agenda")
        def gravar(user: User = Depends(security.get_current_user)):
            return {"id": user.id}

        @app.get("/api/v1/admin/usuarios")
        def admin(user: User = Depends(security.get_current_user)):
            return {"id": user.id}

        def _db():
            db = self.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = _db
        self.client = TestClient(app)

    def _chave(self, escopo):
        _, segredo = chaves_api.criar_chave(
            self.db, usuario=self.usuario, nome="t", escopo=escopo, validade_dias=1
        )
        self.db.commit()
        return {"Authorization": f"Bearer {segredo}"}

    def test_leitura(self):
        h = self._chave("leitura")
        self.assertEqual(self.client.get("/api/v1/agenda", headers=h).status_code, 200)
        self.assertEqual(self.client.post("/api/v1/agenda", headers=h).status_code, 403)
        self.assertEqual(self.client.get("/api/v1/admin/usuarios", headers=h).status_code, 403)

    def test_escrita(self):
        h = self._chave("escrita")
        self.assertEqual(self.client.post("/api/v1/agenda", headers=h).status_code, 200)
        with mock.patch.object(settings, "APP_ENV", "production"):
            self.assertEqual(self.client.post("/api/v1/agenda", headers=h).status_code, 403)
            self.assertEqual(self.client.get("/api/v1/agenda", headers=h).status_code, 200)

    def test_chave_desconhecida_e_401(self):
        h = {"Authorization": "Bearer fcapi_inexistente"}
        self.assertEqual(self.client.get("/api/v1/agenda", headers=h).status_code, 401)

    def test_websocket_recusa_chave(self):
        class _WS:
            headers = {"Authorization": "Bearer fcapi_qualquer"}
            cookies: dict = {}

        with self.assertRaises(WebSocketException):
            security.get_current_websocket_user(_WS(), self.db)


if __name__ == "__main__":
    unittest.main()
