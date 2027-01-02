import os
import sys
import tempfile
import unittest
from datetime import datetime
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from PIL import Image as PilImage
from pypdf import PdfReader
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parents[1]
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("DATABASE_URL", "sqlite:///./fortcordis.db")
os.environ.setdefault("SECRET_KEY", "receituario-controle-especial-secret-key-1234567890")

from app.api.v1.endpoints import atendimento
from app.api.v1.endpoints.atendimento import pdf_receituario_controle_especial as rce
from app.core.config import settings
from app.db.database import Base, get_db
from app.models.atendimento_clinico import AtendimentoClinico, PrescricaoClinica, PrescricaoItem
from app.models.configuracao import Configuracao, ConfiguracaoUsuario
from app.models.paciente import Paciente
from app.models.papel import Papel
from app.models.papel_permissao import PapelPermissao
from app.models.tutor import Tutor
from app.models.user import User
from app.services import supabase_auth


def _pdf_text(pdf_bytes: bytes) -> str:
    reader = PdfReader(BytesIO(pdf_bytes))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def _png_assinatura() -> bytes:
    buffer = BytesIO()
    imagem = PilImage.new("RGB", (80, 30), color=(255, 255, 255))
    for x in range(10, 70):
        imagem.putpixel((x, 15), (20, 20, 20))
    imagem.save(buffer, format="PNG")
    return buffer.getvalue()


class ReceituarioControleEspecialPdfTest(unittest.TestCase):
    def _paciente(self, **kwargs):
        dados = dict(
            id=10,
            nome="Thor",
            especie="Canina",
            raca="SRD",
            sexo="Macho",
            peso_kg=12.5,
            microchip="963000000000001",
            nascimento="2020",
            idade_fonte="nascimento",
        )
        dados.update(kwargs)
        return Paciente(**dados)

    def _atendimento(self):
        return AtendimentoClinico(
            id=30,
            paciente_id=10,
            tutor_id=20,
            veterinario_id=1,
            data_atendimento=datetime(2026, 12, 31, 9, 0),
            status="Em atendimento",
            criado_por_nome="Dra. Teste",
        )

    def _itens(self):
        return [
            PrescricaoItem(
                medicamento_nome="Amoxicilina",
                apresentacao_selecionada="Comprimido 250 mg",
                concentracao_personalizada="250 mg",
                dose="1 comprimido",
                frequencia="12/12h",
                duracao="7 dias",
                via="Oral",
                instrucoes="Administrar apos alimentacao.",
                ordem=0,
            )
        ]

    def test_pdf_contem_duas_vias_e_campos_obrigatorios(self) -> None:
        tutor = Tutor(
            id=20,
            nome="Ana Souza",
            cpf="00000000000",
            endereco="Rua das Flores",
            numero="100",
            bairro="Centro",
            cidade="Fortaleza",
            estado="CE",
            telefone="85999990000",
        )
        pdf = rce._gerar_pdf_receituario_controle_especial_bytes(
            self._atendimento(),
            self._paciente(),
            tutor,
            None,
            PrescricaoClinica(orientacoes_gerais="Retorno em 7 dias."),
            self._itens(),
            emitente={
                "nome_veterinario": "Dra. Teste",
                "crmv": "CRMV-CE 3236",
                "nome_empresa": "Fort Cordis Cardiologia Veterinaria",
                "endereco": "Av. Beira Mar, 1000",
                "telefone": "8533330000",
                "email": "vet@example.invalid",
                "cidade": "Fortaleza",
                "estado": "CE",
                "cnpj": "",
                "registro_estabelecimento": "",
                "cadastro_mapa": "",
                "assinatura_bytes": None,
                "logomarca_bytes": None,
            },
        )
        texto = _pdf_text(pdf)
        paginas = PdfReader(BytesIO(pdf)).pages
        self.assertEqual(len(paginas), 2)
        for trecho in (
            "RECEITUÁRIO DE CONTROLE ESPECIAL",
            "1ª via – Retenção da Farmácia ou Drogaria",
            "2ª via – Orientação ao Paciente/Tutor",
            "Dra. Teste",
            "CRMV-CE 3236",
            "Av. Beira Mar, 1000",
            "8533330000",
            "vet@example.invalid",
            "Thor",
            "Canina",
            "Ana Souza",
            "00000000000",
            "Rua das Flores",
            "Amoxicilina",
            "250 mg",
            "Comprimido 250 mg",
            "USO ORAL",
            "1 comprimido, 12/12h, por 7 dias",
            "Administrar apos alimentacao.",
            "IDENTIFICAÇÃO DO COMPRADOR",
            "IDENTIFICAÇÃO DO FORNECEDOR",
            "10 (dez) dias",
            "30 (trinta) dias",
            "Nº de cadastro no MAPA",
            "Pelagem/cor",
            "Período de carência",
            "Quantidade por extenso",
        ):
            self.assertIn(trecho, texto)

    def test_campos_ausentes_saem_como_linha_em_branco(self) -> None:
        tutor = Tutor(id=21, nome="Tutor Sem Endereco")
        pdf = rce._gerar_pdf_receituario_controle_especial_bytes(
            self._atendimento(),
            self._paciente(microchip=None),
            tutor,
            None,
            PrescricaoClinica(),
            self._itens(),
            emitente={
                "nome_veterinario": "Dra. Teste",
                "crmv": "",
                "nome_empresa": "Fort Cordis",
                "endereco": "",
                "telefone": "",
                "email": "",
                "cidade": "Fortaleza",
                "estado": "CE",
                "assinatura_bytes": None,
                "logomarca_bytes": None,
            },
        )
        texto = _pdf_text(pdf)
        self.assertIn("Endereço completo do tutor:", texto)
        self.assertIn("Endereço completo:", texto)
        self.assertIn(rce.LINHA_VAZIA, texto)
        self.assertIn("Quantidade por extenso:", texto)
        self.assertNotIn("Concentração:", texto)
        self.assertNotIn("Posologia:", texto)

    def test_assinatura_em_imagem_entra_no_pdf(self) -> None:
        pdf = rce._gerar_pdf_receituario_controle_especial_bytes(
            self._atendimento(),
            self._paciente(),
            Tutor(id=22, nome="Tutor"),
            None,
            PrescricaoClinica(),
            self._itens(),
            emitente={
                "nome_veterinario": "Dra. Teste",
                "crmv": "CRMV 1",
                "nome_empresa": "Fort Cordis",
                "endereco": "Rua A",
                "telefone": "8530000000",
                "email": "a@b.c",
                "cidade": "Fortaleza",
                "estado": "CE",
                "assinatura_bytes": _png_assinatura(),
                "logomarca_bytes": None,
            },
        )
        reader = PdfReader(BytesIO(pdf))
        imagens = []
        for page in reader.pages:
            imagens.extend(page.images)
        self.assertGreaterEqual(len(imagens), 1)
        self.assertEqual(len(reader.pages), 2)
        texto = _pdf_text(pdf)
        self.assertIn("1 comprimido, 12/12h, por 7 dias", texto)
        self.assertNotIn("Posologia:", texto)
        self.assertIn("Administrar apos alimentacao.", texto)

    def test_assinatura_perde_o_fundo_branco(self) -> None:
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as origem:
            origem.write(_png_assinatura())
            caminho = origem.name
        try:
            limpo = rce._assinatura_sem_fundo_branco(caminho)
            with PilImage.open(limpo) as imagem:
                self.assertEqual(imagem.getpixel((0, 0))[3], 0)
                self.assertGreater(imagem.getpixel((20, 15))[3], 200)
            os.unlink(limpo)
        finally:
            os.unlink(caminho)

    def test_receita_comum_permanece_com_titulo_original(self) -> None:
        pdf = atendimento._gerar_pdf_prescricao_bytes(
            self._atendimento(),
            self._paciente(),
            Tutor(id=23, nome="Tutor"),
            None,
            PrescricaoClinica(orientacoes_gerais="Repouso."),
            self._itens(),
            nome_veterinario="Dra. Teste",
            crmv="CRMV 1",
        )
        texto = _pdf_text(pdf)
        self.assertIn("RECEITA VETERINARIA", texto)
        self.assertNotIn("RECEITUÁRIO DE CONTROLE ESPECIAL", texto)
        self.assertNotIn("IDENTIFICAÇÃO DO COMPRADOR", texto)


class ReceituarioControleEspecialApiTest(unittest.TestCase):
    def setUp(self) -> None:
        provider = patch.object(settings, "AUTH_PROVIDER", "supabase")
        provider.start()
        self.addCleanup(provider.stop)
        engine = create_engine(
            "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
        )
        Base.metadata.create_all(
            engine,
            tables=[
                Base.metadata.tables[name]
                for name in (
                    "usuarios",
                    "papeis",
                    "usuario_papel",
                    "papeis_permissoes",
                    "pacientes",
                    "tutores",
                    "atendimentos_clinicos",
                    "prescricoes_clinicas",
                    "prescricoes_itens",
                    "configuracoes",
                    "configuracoes_usuario",
                )
            ],
        )
        self.addCleanup(engine.dispose)
        self.db = Session(engine)
        self.addCleanup(self.db.close)
        role = Papel(nome="veterinario")
        self.user = User(id=1, email="vet@example.invalid", nome="Veterinario sintetico", ativo=1)
        self.user.papeis.append(role)
        self.db.add(self.user)
        self.db.flush()
        self.db.add(
            PapelPermissao(
                papel_id=role.id, modulo="atendimento_clinico", visualizar=1, editar=0, excluir=0
            )
        )
        tutor = Tutor(id=1, nome="Tutor API", cpf="11111111111", ativo=1)
        paciente = Paciente(id=1, nome="Paciente API", especie="Felina", sexo="Femea", tutor_id=1, ativo=1)
        self.db.add_all(
            [
                tutor,
                paciente,
                AtendimentoClinico(id=1, paciente_id=1, tutor_id=1, veterinario_id=1, status="Concluido"),
                PrescricaoClinica(id=1, atendimento_id=1, sequencia=1),
                PrescricaoClinica(id=2, atendimento_id=1, sequencia=2),
                PrescricaoClinica(id=3, atendimento_id=1, sequencia=3),
                PrescricaoItem(
                    id=1,
                    prescricao_id=1,
                    medicamento_nome="Amoxicilina A",
                    dose="1 comprimido",
                    frequencia="12/12h",
                    via="Oral",
                ),
                PrescricaoItem(
                    id=2,
                    prescricao_id=2,
                    medicamento_nome="Amoxicilina B",
                    dose="2 comprimidos",
                    frequencia="24/24h",
                    via="Oral",
                ),
                Configuracao(
                    nome_empresa="Fort Cordis Cardiologia Veterinaria",
                    endereco="Rua da Empresa, 50",
                    telefone="8531112222",
                    email="clinica@example.invalid",
                    cidade="Fortaleza",
                    estado="CE",
                ),
                ConfiguracaoUsuario(user_id=1, crmv="CRMV-CE 3236"),
            ]
        )
        self.db.commit()
        self.identity = {
            "id": "00000000-0000-4000-8000-000000000001",
            "email": self.user.email,
            "email_confirmed_at": "2026-01-01T00:00:00Z",
            "app_metadata": {"fortcordis_user_id": self.user.id},
        }
        upstream = patch.object(supabase_auth, "request_auth", return_value=self.identity)
        upstream.start()
        self.addCleanup(upstream.stop)
        app = FastAPI()
        app.include_router(atendimento.router, prefix="/api/v1/atendimentos")
        app.dependency_overrides[get_db] = lambda: self.db
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.client.cookies.set(settings.AUTH_COOKIE_NAME, "synthetic-supabase-session")

    def test_download_da_receita_do_dia_e_da_complementar(self) -> None:
        casos = (
            ("prescricao/controle-especial/pdf", "Amoxicilina A", "Amoxicilina B"),
            ("prescricoes/2/controle-especial/pdf", "Amoxicilina B", "Amoxicilina A"),
        )
        for suffix, esperado, excluido in casos:
            with self.subTest(suffix=suffix):
                response = self.client.get(f"/api/v1/atendimentos/1/{suffix}")
                self.assertEqual(response.status_code, 200, response.text[:300])
                self.assertEqual(response.headers["content-type"], "application/pdf")
                texto = _pdf_text(response.content)
                self.assertIn(esperado, texto)
                self.assertNotIn(excluido, texto)
                self.assertIn("Veterinario sintetico", texto)
                self.assertIn("CRMV-CE 3236", texto)
                self.assertIn("Rua da Empresa, 50", texto)
                self.assertIn("Tutor API", texto)
        self.assertIsNotNone(self.db.get(PrescricaoClinica, 1).emitida_em)
        self.assertIsNotNone(self.db.get(PrescricaoClinica, 2).emitida_em)

    def test_receita_comum_continua_disponivel(self) -> None:
        response = self.client.get("/api/v1/atendimentos/1/prescricao/pdf")
        self.assertEqual(response.status_code, 200, response.text[:200])
        texto = _pdf_text(response.content)
        self.assertIn("RECEITA VETERINARIA", texto)
        self.assertIn("Amoxicilina A", texto)
        self.assertNotIn("RECEITUÁRIO DE CONTROLE ESPECIAL", texto)

    def test_sem_itens_devolve_404(self) -> None:
        response = self.client.get("/api/v1/atendimentos/1/prescricoes/3/controle-especial/pdf")
        self.assertEqual(response.status_code, 404)
        self.assertIn("sem itens", response.json()["detail"])
