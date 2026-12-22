import asyncio
import io
import os
import sys
import tempfile
import unittest
import uuid
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from starlette.datastructures import Headers, UploadFile

BACKEND_DIR = Path(__file__).resolve().parents[1]
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "eletro-domiciliar-test-secret-key-1234567890")

from app.api.v1.endpoints import laudos
from app.db.database import Base
from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.laudo import Laudo
from app.models.paciente import Paciente
from app.models.tutor import Tutor


PDF = b"%PDF-1.4\nECG domiciliar ficticio\n"


class LaudoEletroUploadDomiciliarTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.engine = create_engine(
            f"sqlite:///{self.tmp.name}/test.db",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(self.engine)
        self.session = sessionmaker(bind=self.engine, autoflush=False)
        self.db = self.session()
        self.user = SimpleNamespace(
            id=7, nome="Veterinario Teste", email="test@example.com",
            tem_papel=lambda name: name == "admin",
        )
        tutor = Tutor(id=3, nome="Tutor teste", whatsapp="85999991234", ativo=1)
        self.db.add_all([
            tutor,
            Paciente(id=1, nome="Pet teste", tutor_id=3, ativo=1),
            Clinica(id=1, nome="Clinica teste", ativo=True),
        ])
        self.db.commit()
        self.store = patch.object(laudos, "store_atendimento_attachment_file", side_effect=self._store)
        self.store.start()

    def tearDown(self):
        self.store.stop()
        self.db.close()
        self.engine.dispose()
        self.tmp.cleanup()

    def _store(self, atendimento_id, filename, content, content_type):
        path = Path(self.tmp.name) / f"{uuid.uuid4()}.pdf"
        path.write_bytes(content)
        return str(path), filename, content_type

    def upload(self, **overrides):
        args = dict(
            arquivo=UploadFile(io.BytesIO(PDF), filename="eletro.pdf", headers=Headers({"content-type": "application/pdf"})),
            agendamento_id=None,
            atendimento_id=None,
            paciente_id=1,
            clinic_id=None,
            veterinario_parceiro_id=None,
            data_exame="2026-12-16",
            observacoes="",
            gerar_ordem_servico=False,
            servico_id=None,
            tipo_horario="comercial",
            responsavel_pagamento_tipo="clinica",
            origem_atendimento=None,
            idempotency_key=None,
            db=self.db,
            current_user=self.user,
        )
        args.update(overrides)
        return asyncio.run(laudos.criar_laudo_eletrocardiograma_por_pdf(**args))

    def test_upload_domiciliar_avulso_salva_sem_parceiro(self):
        response = self.upload(origem_atendimento="domiciliar")
        laudo = self.db.query(Laudo).one()
        self.assertEqual(response["id"], laudo.id)
        self.assertIsNone(laudo.clinic_id)
        self.assertIsNone(laudo.veterinario_parceiro_id)
        self.assertEqual(laudo.origem_atendimento, "domiciliar")
        self.assertTrue(response["atendimento_domiciliar"])
        detalhe = laudos.obter_laudo(laudo.id, self.db, self.user)
        self.assertTrue(detalhe["atendimento_domiciliar"])
        self.assertEqual(detalhe["origem_atendimento"], "domiciliar")
        self.assertIsNone(detalhe["agendamento_id"])

    def test_upload_herda_domiciliar_do_agendamento_sem_parceiro(self):
        agendamento = Agendamento(
            paciente_id=1,
            tutor_id=3,
            origem_atendimento="domiciliar",
            inicio=datetime(2026, 12, 16, 10),
        )
        self.db.add(agendamento)
        self.db.commit()
        response = self.upload(agendamento_id=agendamento.id)
        laudo = self.db.query(Laudo).one()
        self.assertEqual(laudo.agendamento_id, agendamento.id)
        self.assertEqual(laudo.origem_atendimento, "domiciliar")
        self.assertTrue(response["atendimento_domiciliar"])
        detalhe = laudos.obter_laudo(laudo.id, self.db, self.user)
        self.assertEqual(detalhe["agendamento_id"], agendamento.id)
        self.assertTrue(detalhe["atendimento_domiciliar"])
        items = laudos.listar_laudos(db=self.db, current_user=self.user)["items"]
        self.assertTrue(items[0]["atendimento_domiciliar"])

    def test_upload_clinica_parceira_ainda_exige_parceiro(self):
        with self.assertRaises(HTTPException) as caught:
            self.upload()
        self.assertEqual(caught.exception.status_code, 422)
        self.assertIn("clinica parceira", caught.exception.detail)
        self.assertEqual(self.db.query(Laudo).count(), 0)

    def test_upload_clinica_parceira_com_clinica_continua_salvando(self):
        response = self.upload(clinic_id=1)
        laudo = self.db.query(Laudo).one()
        self.assertEqual(laudo.clinic_id, 1)
        self.assertNotEqual(laudo.origem_atendimento, "domiciliar")
        self.assertFalse(response["atendimento_domiciliar"])

    def test_gerar_os_domiciliar_ainda_exige_pagador_parceiro(self):
        with self.assertRaises(HTTPException) as caught:
            self.upload(origem_atendimento="domiciliar", gerar_ordem_servico=True, servico_id=1, idempotency_key="os-domiciliar")
        self.assertEqual(caught.exception.status_code, 422)
        self.assertEqual(self.db.query(Laudo).count(), 0)

    def test_criar_ecocardiograma_herda_origem_domiciliar_do_agendamento(self):
        agendamento = Agendamento(
            paciente_id=1,
            tutor_id=3,
            origem_atendimento="domiciliar",
            inicio=datetime(2026, 12, 16, 11),
        )
        self.db.add(agendamento)
        self.db.commit()
        response = laudos.criar_laudo(
            {
                "paciente": {"id": 1, "nome": "Pet teste"},
                "tipo_laudo": "ecocardiograma",
                "agendamento_id": agendamento.id,
                "conteudo": {"conclusao": "Exame domiciliar."},
            },
            self.db,
            self.user,
        )
        laudo = self.db.query(Laudo).filter(Laudo.id == response["id"]).one()
        self.assertEqual(laudo.origem_atendimento, "domiciliar")
        self.assertEqual(response["origem_atendimento"], "domiciliar")
