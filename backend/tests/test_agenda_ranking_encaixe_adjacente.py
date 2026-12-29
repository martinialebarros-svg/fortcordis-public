import json
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DATABASE_URL", "sqlite:///./fortcordis.db")
os.environ.setdefault("SECRET_KEY", "agenda-ranking-encaixe-adjacente-secret-key-123456")

from app.api.v1.endpoints import agenda
from app.models.agendamento import Agendamento
from app.models.auditoria_evento import AuditoriaEvento
from app.models.clinica import Clinica
from app.models.configuracao import Configuracao
from app.models.servico import Servico
from app.models.tutor import Tutor
from app.models.google_maps_cost_control import COST_TABLES
from app.services import google_maps_cost_control as cost_guard


def _agenda_semanal_aberta() -> dict[str, dict[str, object]]:
    return {
        str(dia): {"ativo": True, "inicio": "08:00", "fim": "18:00"}
        for dia in range(1, 8)
    }


class DateTimeFixa(datetime):
    @classmethod
    def now(cls, tz=None):
        if tz is not None:
            return cls(2026, 12, 28, 10, 0, 0, tzinfo=tz)
        return cls(2026, 12, 28, 10, 0, 0)


class AgendaRankingEncaixeAdjacenteTest(unittest.TestCase):
    def setUp(self):
        patcher = patch.object(
            agenda.primeira_saida,
            "estimar_deslocamento",
            return_value=(2.0, 5, "google_distance_matrix_traffic"),
        )
        patcher.start()
        self.addCleanup(patcher.stop)
        clock = patch.object(agenda.horarios, "datetime", DateTimeFixa)
        clock.start()
        self.addCleanup(clock.stop)

    def _build_session(self):
        tmpdir = tempfile.TemporaryDirectory()
        db_path = Path(tmpdir.name) / "agenda-ranking-encaixe.db"
        engine = create_engine(f"sqlite:///{db_path}")
        for table in (
            Configuracao.__table__,
            Clinica.__table__,
            Servico.__table__,
            Tutor.__table__,
            Agendamento.__table__,
            AuditoriaEvento.__table__,
            *COST_TABLES,
        ):
            table.create(engine, checkfirst=True)
        policy = patch.object(cost_guard.database, "engine", engine)
        policy.start()
        self.addCleanup(policy.stop)
        session = sessionmaker(bind=engine, autocommit=False, autoflush=False)()
        return tmpdir, session, engine

    def _seed_config(self, db):
        db.add(
            Configuracao(
                agenda_semanal=json.dumps(_agenda_semanal_aberta()),
                agenda_feriados=json.dumps([]),
                agenda_excecoes=json.dumps([]),
                agenda_rota_regras=json.dumps(
                    {
                        "base": {
                            "label": "Base sintetica de teste",
                            "address": "Endereco sintetico, Fortaleza - CE",
                            "zip_code": "60000-000",
                            "lat": -3.7319,
                            "lng": -38.5267,
                        }
                    }
                ),
            )
        )
        db.commit()

    def _seed_clinicas(self, db):
        vet_world = Clinica(
            nome="Vet World",
            ativo=True,
            latitude=-3.7400,
            longitude=-38.5000,
            cidade="Fortaleza",
            estado="CE",
            bairro="Aldeota",
            regiao_operacional="Fortaleza",
            place_id="vet-world-teste",
        )
        casa_pet = Clinica(
            nome="Casa Pet",
            ativo=True,
            latitude=-3.7450,
            longitude=-38.5050,
            cidade="Fortaleza",
            estado="CE",
            bairro="Aldeota",
            regiao_operacional="Fortaleza",
            place_id="casa-pet-teste",
        )
        db.add_all([vet_world, casa_pet])
        db.commit()
        db.refresh(vet_world)
        db.refresh(casa_pet)
        return vet_world, casa_pet

    def _criar_agendamento(self, db, *, clinica_id: int, data: str, hora: str, duracao_minutos: int, clinica_nome: str):
        inicio = datetime.fromisoformat(f"{data}T{hora}:00")
        agendamento = Agendamento(
            clinica_id=clinica_id,
            origem_atendimento="clinica_parceira",
            inicio=inicio,
            fim=inicio + timedelta(minutes=duracao_minutos),
            data=data,
            hora=hora,
            status="Agendado",
            clinica=clinica_nome,
        )
        db.add(agendamento)
        db.commit()
        db.refresh(agendamento)
        return agendamento

    def _sugerir(self, db, clinica_id: int, *, data: str, limite: int = 8, duracao: int = 45):
        payload = agenda.SugestaoHorarioPayload(
            data=data,
            clinica_id=clinica_id,
            duracao_minutos=duracao,
            intervalo_minutos=15,
            limite=limite,
            perfil_deslocamento="comercial",
        )
        with patch.object(agenda.destinos, "_obter_duracao_deslocamento_cacheado", return_value=(12, "mock")):
            return agenda.sugerir_horarios_agenda(
                payload=payload,
                db=db,
                current_user=SimpleNamespace(id=1),
            )

    def test_exemplo_vet_world_prioriza_vao_apos_12h45_para_casa_pet(self):
        tmpdir, db, engine = self._build_session()
        try:
            self._seed_config(db)
            vet_world, casa_pet = self._seed_clinicas(db)
            self._criar_agendamento(
                db,
                clinica_id=vet_world.id,
                data="2026-12-29",
                hora="12:00",
                duracao_minutos=45,
                clinica_nome="Vet World",
            )

            resposta = self._sugerir(db, casa_pet.id, data="2026-12-29", limite=8)
            todos = self._sugerir(db, casa_pet.id, data="2026-12-29", limite=50)

            self.assertTrue(resposta["ok"])
            self.assertGreater(len(resposta["items"]), 0)
            self.assertEqual(
                [item["inicio"] for item in resposta["items"]],
                [item["inicio"] for item in todos["items"][:8]],
            )

            primeiros = resposta["items"][:4]
            for item in primeiros:
                inicio = item["inicio"][-5:]
                fim = item["fim"][-5:]
                encaixa_depois = inicio >= "12:45" and inicio < "14:15"
                encaixa_antes = fim <= "12:00" and fim >= "11:00"
                self.assertTrue(
                    encaixa_depois or encaixa_antes,
                    f"slot {item['inicio']} deveria encostar no atendimento da Vet World",
                )
                self.assertEqual(int(item.get("prioridade_encaixe", 99)), 1)
                self.assertTrue(bool(item.get("adjacente_regiao")))

            inicios = [item["inicio"][-5:] for item in resposta["items"]]
            self.assertIn("12:45", [item["inicio"][-5:] for item in todos["items"]])
            self.assertLess(inicios.index("12:45"), inicios.index("14:15") if "14:15" in inicios else 99)
            self.assertNotEqual(inicios[0], "14:15")
            self.assertTrue(any(horario >= "12:45" and horario < "14:15" for horario in inicios[:3]))

            for item in todos["items"]:
                inicio = datetime.strptime(item["inicio"], "%Y-%m-%d %H:%M")
                fim = datetime.strptime(item["fim"], "%Y-%m-%d %H:%M")
                self.assertEqual(int((fim - inicio).total_seconds() // 60), 45)
                self.assertGreaterEqual(inicio.strftime("%H:%M"), "08:00")
                self.assertLessEqual(fim.strftime("%H:%M"), "18:00")
                self.assertFalse(inicio < datetime(2026, 12, 29, 12, 45) and fim > datetime(2026, 12, 29, 12, 0))
        finally:
            db.close()
            engine.dispose()
            tmpdir.cleanup()

    def test_limite_exibe_encaixes_priorizados(self):
        tmpdir, db, engine = self._build_session()
        try:
            self._seed_config(db)
            vet_world, casa_pet = self._seed_clinicas(db)
            self._criar_agendamento(
                db,
                clinica_id=vet_world.id,
                data="2026-12-29",
                hora="12:00",
                duracao_minutos=45,
                clinica_nome="Vet World",
            )
            resposta = self._sugerir(db, casa_pet.id, data="2026-12-29", limite=2)
            self.assertEqual(len(resposta["items"]), 2)
            for item in resposta["items"]:
                self.assertEqual(int(item.get("prioridade_encaixe", 99)), 1)
                inicio = item["inicio"][-5:]
                fim = item["fim"][-5:]
                self.assertTrue(inicio >= "12:45" or fim <= "12:00")
        finally:
            db.close()
            engine.dispose()
            tmpdir.cleanup()

    def test_mesma_clinica_continua_na_frente_da_mesma_regiao(self):
        tmpdir, db, engine = self._build_session()
        try:
            self._seed_config(db)
            vet_world, casa_pet = self._seed_clinicas(db)
            self._criar_agendamento(
                db,
                clinica_id=casa_pet.id,
                data="2026-12-29",
                hora="09:00",
                duracao_minutos=45,
                clinica_nome="Casa Pet",
            )
            self._criar_agendamento(
                db,
                clinica_id=vet_world.id,
                data="2026-12-29",
                hora="12:00",
                duracao_minutos=45,
                clinica_nome="Vet World",
            )
            resposta = self._sugerir(db, casa_pet.id, data="2026-12-29", limite=4)
            self.assertGreater(len(resposta["items"]), 0)
            primeiro = resposta["items"][0]
            self.assertEqual(int(primeiro.get("prioridade_encaixe", 99)), 0)
            self.assertTrue(bool(primeiro.get("adjacente_ancora")))
        finally:
            db.close()
            engine.dispose()
            tmpdir.cleanup()

    def test_dia_sem_agendamentos_mantem_ordem_atual(self):
        tmpdir, db, engine = self._build_session()
        try:
            self._seed_config(db)
            _vet_world, casa_pet = self._seed_clinicas(db)
            resposta = self._sugerir(db, casa_pet.id, data="2026-12-30", limite=8)
            self.assertTrue(resposta["ok"])
            self.assertFalse(bool(resposta.get("tem_agendamentos_no_dia")))
            items = resposta["items"]
            self.assertGreater(len(items), 0)
            ordenados = sorted(items, key=lambda item: (item["score"], item["risco"], item["inicio"]))
            self.assertEqual([item["inicio"] for item in items], [item["inicio"] for item in ordenados])
            self.assertTrue(all(item["inicio"][-5:] >= "16:00" for item in items[:6]))
            self.assertTrue(all(int(item.get("prioridade_encaixe", 2)) == 2 for item in items))
        finally:
            db.close()
            engine.dispose()
            tmpdir.cleanup()

    def test_assistente_mostra_vao_da_data_pedida_antes_de_horario_distante(self):
        tmpdir, db, engine = self._build_session()
        try:
            self._seed_config(db)
            vet_world, casa_pet = self._seed_clinicas(db)
            self._criar_agendamento(
                db,
                clinica_id=vet_world.id,
                data="2026-12-29",
                hora="12:00",
                duracao_minutos=45,
                clinica_nome="Vet World",
            )
            payload = agenda.AssistenteOfertaPayload(
                clinica_id=casa_pet.id,
                data="2026-12-29",
                data_contato="2026-12-28",
                duracao_minutos=45,
                intervalo_minutos=15,
                limite=8,
                perfil_deslocamento="comercial",
                limite_minutos=25,
            )
            with patch.object(agenda.destinos, "_obter_duracao_deslocamento_cacheado", return_value=(12, "mock")), patch.object(
                agenda.auditoria, "_registrar_evento_funil_assistente"
            ):
                resposta = agenda.orquestrar_ofertas_assistente(
                    payload=payload,
                    request=None,
                    db=db,
                    current_user=SimpleNamespace(id=1, tem_papel=lambda _papel: True),
                )
            items = resposta["panorama_ofertas"]["items"]
            self.assertGreater(len(items), 0)
            primeiro = items[0]
            self.assertTrue(str(primeiro["inicio"]).startswith("2026-12-29"))
            inicio = str(primeiro["inicio"])[-5:]
            fim = str(primeiro["fim"])[-5:]
            self.assertTrue(inicio >= "12:45" or fim <= "12:00")
            self.assertNotEqual(inicio, "14:15")
        finally:
            db.close()
            engine.dispose()
            tmpdir.cleanup()


if __name__ == "__main__":
    unittest.main()
