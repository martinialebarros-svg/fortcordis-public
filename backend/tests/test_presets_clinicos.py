import os
import sys
from datetime import datetime, timedelta
from decimal import Decimal
from importlib import import_module
from pathlib import Path

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("SECRET_KEY", "presets-testes-local-synthetic-only")

from app.api.v1.endpoints.atendimento.prescricoes import _buscar_prescricao_principal
from app.core.security import get_current_user
from app.db.database import Base, get_db
from app.main import app
from app.models.atendimento_clinico import AtendimentoClinico, Medicamento, PrescricaoClinica, PrescricaoItem
from app.models.laudo import Exame
from app.models.paciente import Paciente
from app.models.preset_clinico import PresetClinico, PresetClinicoAplicacao, PresetClinicoVersao
from app.services.atendimento.preset_clinico_emissao import exigir_revisao_atual
from app.services.atendimento.preset_clinico_calculo import Apresentacao, Posologia, calcular

API = "/api/v1/atendimentos/presets-clinicos"
MIGRATION = "migrations.versions.20261231_118_biblioteca_presets_clinicos"
FORMA_LIVRE = Apresentacao(nome="Forma livre", forma="livre")


@pytest.mark.parametrize(
    "dose,unidade,peso,hora,dias,qtd,mg,administracoes",
    [
        ("0.25", "mg/kg/dose", "10", 12, None, 60, "2.5", 60),
        ("2", "mg/kg/dose", "10", 12, 2, None, "20", 4),
        ("0.5", "mg/kg/dose", "10", 24, 2, None, "5", 2),
        ("10", "mg/kg/dose", "10", 12, 28, None, "100", 56),
        ("0.625", "mg/animal", "4", 24, 2, None, "0.625", 2),
        ("0.625", "mg/animal", "6", 24, 2, None, "0.625", 2),
        ("2", "mg/kg/dia", "10", 12, 2, None, "10", 4),
        ("6", "mcg/kg", "10", 720, 91, None, "0.06", 4),
    ],
)
def test_calculo_decimal(dose, unidade, peso, hora, dias, qtd, mg, administracoes):
    pos = Posologia(
        dose=dose, unidade=unidade, via="Oral", intervalo_horas=hora,
        duracao_dias=dias, quantidade_doses=qtd,
    )
    resultado = calcular(pos, Decimal(peso), [FORMA_LIVRE], FORMA_LIVRE.nome, None, None)
    assert resultado["prescrita"] == mg
    assert resultado["mg"] == mg
    assert resultado["doses"] == administracoes


def test_fracao_requer_escolha_e_mostra_diferenca():
    pos = Posologia(dose="0.3", unidade="mg/kg/dose", via="Oral", intervalo_horas=12, quantidade_doses=3)
    comprimido = Apresentacao(nome="Teste 5 mg", forma="comprimido", concentracao="5", passo="0.25")
    with pytest.raises(ValueError, match="0.6"):
        calcular(pos, Decimal("10"), [comprimido], comprimido.nome, None, None)
    with pytest.raises(ValueError, match="fração"):
        calcular(pos, Decimal("10"), [comprimido], comprimido.nome, Decimal("0.6"), None)
    r = calcular(pos, Decimal("10"), [comprimido], comprimido.nome, Decimal("0.5"), None)
    assert (r["calculada"], r["prescrita"], r["diferenca"], r["quantidade"], r["mg"]) == ("0.6", "0.5", "-0.1", "2", "2.5")


def test_volume_e_validacao_de_frequencia():
    liquido = Apresentacao(nome="Teste", forma="liquido", concentracao="20")
    pos = Posologia(dose="0.1", unidade="mL/kg", via="Oral", intervalo_horas=24, duracao_dias=4)
    r = calcular(pos, Decimal("10"), [liquido], liquido.nome, None, None)
    assert r["prescrita"] == "1" and r["unidade"] == "mL" and r["quantidade"] == "4"
    with pytest.raises(ValidationError, match="quantidade"):
        Posologia(dose=1, unidade="mg/kg/dose", via="Oral", intervalo_horas=720, duracao_dias=60, quantidade_doses=3)
    with pytest.raises(ValidationError, match="24 horas"):
        Posologia(dose=1, unidade="mg/kg/dia", via="Oral", intervalo_horas=5, quantidade_doses=3)


@pytest.fixture()
def ambiente(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'presets.db'}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    mig = import_module(MIGRATION)
    with engine.begin() as conn:
        mig.upgrade(conn, "sqlite")
        mig.upgrade(conn, "sqlite")
    session = sessionmaker(bind=engine, autoflush=False)
    with session() as db:
        assert db.query(PresetClinico).count() == 10
        assert db.query(PresetClinicoVersao).count() == 10
        paciente = Paciente(nome="Cão fictício", especie="Cachorro", ativo=1)
        db.add(paciente)
        db.flush()
        atendimento = AtendimentoClinico(
            paciente_id=paciente.id, veterinario_id=7, peso=10, status="Em atendimento",
            data_atendimento=datetime.now() - timedelta(days=2), especie="Cachorro",
        )
        db.add(atendimento)
        db.commit()
        id = atendimento.id

    class Usuario:
        id = 7
        nome = "Veterinário de teste"
        email = "teste@example.invalid"
        papeis = {"admin"}

        def tem_papel(self, papel):
            return papel in self.papeis

    usuario = Usuario()

    def banco():
        with session() as db:
            yield db

    app.dependency_overrides[get_db] = banco
    app.dependency_overrides[get_current_user] = lambda: usuario
    try:
        with TestClient(app) as client:
            yield client, session, id, usuario
    finally:
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_current_user, None)
        engine.dispose()


def escolher(client, modelo, id, *, nome=None):
    ctx = client.get(f"{API}/atendimento/{id}/contexto").json()
    itens = [
        {"preset_id": modelo["id"], "versao": modelo["versao"], "chave": item["chave"]}
        for item in modelo["definicao"]["itens"] if item["nome"] == nome or (nome is None and item["selecao"] == "padrao")
    ]
    return {"contexto": ctx["contexto"], "especie_confirmada": True, "peso_confirmado": True, "itens": itens}


def publicado(client, nome):
    modelos = client.get(API, params={"administrar": True}).json()["itens"]
    draft = next(m for m in modelos if m["definicao"]["nome"] == nome)
    r = client.post(f"{API}/modelos/{draft['id']}/publicar", json={"revisao": draft["versao"]})
    assert r.status_code == 200, r.text
    return r.json()


def test_b2_aplicacao_revisada_e_versionada(ambiente):
    client, session, id, _ = ambiente
    modelo = publicado(client, "DMVM – B2 avançado / remodelamento importante")
    ctx = escolher(client, modelo, id)
    antiga = {**ctx, "peso_confirmado": False}
    assert client.post(f"{API}/atendimento/{id}/revisar", json=antiga).status_code == 422
    condicional = escolher(client, modelo, id, nome="Furosemida")
    r = client.post(f"{API}/atendimento/{id}/revisar", json=condicional)
    assert "Confirme a indicação" in r.json()["pendencias"][0]["mensagem"]

    r = client.post(f"{API}/atendimento/{id}/revisar", json=ctx)
    assert r.status_code == 200, r.text
    previa = r.json()
    assert not previa["pendencias"]
    medicamento = next(item for item in previa["itens"] if item["grupo"] == "medicamento")
    assert medicamento["calculo"]["prescrita"] == "2.5"
    assert medicamento["calculo"]["doses"] == 60
    assert {"Benazepril", "Furosemida"}.isdisjoint(item["nome"] for item in previa["itens"])

    payload = {**ctx, "revisao": previa["revisao"], "revisao_id": "00000000-0000-0000-0000-000000000001"}
    assert client.post(f"{API}/atendimento/{id}/aplicar", json=payload).status_code == 422
    payload["revisar_alertas"] = True
    r = client.post(f"{API}/atendimento/{id}/aplicar", json=payload)
    assert r.status_code == 200, r.text
    assert client.post(f"{API}/atendimento/{id}/aplicar", json=payload).json() == r.json()
    with session() as db:
        receita = _buscar_prescricao_principal(db, id)
        assert receita.emitida_em is None
        assert db.query(Exame).filter_by(atendimento_id=id).count() == 6
        assert db.query(PrescricaoClinica).filter_by(atendimento_id=id).count() == 1
        assert db.query(PrescricaoItem).filter_by(prescricao_id=receita.id).one().dose == "2.5 mg"
        assert db.query(PresetClinicoAplicacao).one().dados["itens"][0]["versao"] == modelo["versao"]
        atendimento = db.get(AtendimentoClinico, id)
        itens = db.query(PrescricaoItem).all()
        exigir_revisao_atual(db, atendimento, receita, itens)
        atendimento.peso = 11
        with pytest.raises(HTTPException, match="mudou após a revisão"):
            exigir_revisao_atual(db, atendimento, receita, itens)
        atendimento.peso = 10
        itens[0].apresentacao_selecionada = "Outra apresentação"
        with pytest.raises(HTTPException, match="mudou após a revisão"):
            exigir_revisao_atual(db, atendimento, receita, itens)

    duplicado = client.post(f"{API}/atendimento/{id}/revisar", json=escolher(client, modelo, id))
    assert "já consta" in duplicado.json()["pendencias"][0]["mensagem"]
    definicao = {k: v for k, v in modelo["definicao"].items() if k != "medicamentos"}
    definicao["nome"] = "Nome alterado para edição"
    r = client.put(f"{API}/modelos/{modelo['id']}", json={"revisao": modelo["versao"], "definicao": definicao})
    assert r.status_code == 200, r.text
    with session() as db:
        assert db.query(PrescricaoItem).one().dose == "2.5 mg"
        assert db.query(PresetClinicoAplicacao).one().dados["itens"][0]["versao"] == modelo["versao"]


@pytest.mark.parametrize("peso", [None, 0])
def test_peso_ausente_ou_zero(ambiente, peso):
    client, session, id, _ = ambiente
    with session() as db:
        db.get(AtendimentoClinico, id).peso = peso
        db.commit()
    modelo = publicado(client, "DMVM – B2 inicial")
    ctx = escolher(client, modelo, id)
    assert client.post(f"{API}/atendimento/{id}/revisar", json=ctx).status_code == 422


def test_especie_peso_alterado_e_publicacao_restrita(ambiente):
    client, session, id, usuario = ambiente
    modelo = publicado(client, "DMVM – B2 inicial")
    ctx = escolher(client, modelo, id)
    with session() as db:
        atendimento = db.get(AtendimentoClinico, id)
        atendimento.peso = 12
        db.get(Paciente, atendimento.paciente_id).especie = "Gato"
        db.commit()
    assert client.post(f"{API}/atendimento/{id}/revisar", json=ctx).status_code == 409
    r = client.post(f"{API}/atendimento/{id}/revisar", json=escolher(client, modelo, id))
    assert r.status_code == 422 and "espécie incompatível" in r.json()["detail"]

    usuario.papeis = {"veterinario"}
    assert client.post(f"{API}/modelos/{modelo['id']}/publicar", json={"revisao": modelo["versao"]}).status_code == 403


def test_endogard_impede_publicacao_sem_tabela_verificada(ambiente):
    client, _, _, _ = ambiente
    r = client.get(API, params={"administrar": True, "busca": "dirofilariose"})
    draft = r.json()["itens"][0]
    r = client.post(f"{API}/modelos/{draft['id']}/publicar", json={"revisao": draft["versao"]})
    assert r.status_code == 422
    assert "Endogard" in r.json()["detail"]


def test_substituicao_manual_exige_nova_posologia_e_catalogo(ambiente):
    client, session, id, _ = ambiente
    inicial = publicado(client, "DMVM – B2 inicial")
    ctx = escolher(client, inicial, id, nome="Pimobendan")
    with session() as db:
        outro = Medicamento(nome="Medicamento fictício", principio_ativo="Ativo fictício", especie_alvo="Canina", ativo=1)
        db.add(outro)
        db.commit()
        alternativa = outro.id
    assert client.put(
        f"{API}/medicamentos/{alternativa}", json={"apresentacoes": [{"nome": FORMA_LIVRE.nome, "forma": "livre"}]},
    ).status_code == 200
    ctx["itens"][0]["medicamento_alternativo_id"] = alternativa
    revisar = f"{API}/atendimento/{id}/revisar"
    assert "posologia" in client.post(revisar, json=ctx).json()["pendencias"][0]["mensagem"]
    ctx["itens"][0].update({
        "apresentacao": FORMA_LIVRE.nome,
        "ajuste_posologia": {
            "dose": "1", "unidade": "mg/animal", "via": "Oral", "intervalo_horas": 24, "duracao_dias": 1,
        },
    })
    revisao = client.post(revisar, json=ctx).json()
    assert not revisao["pendencias"]
    assert revisao["itens"][0]["nome"] == "Medicamento fictício"
    assert revisao["itens"][0]["calculo"]["prescrita"] == "1"


def test_retorno_de_dirofilariose_nao_emite_receita_futura(ambiente):
    client, session, id, _ = ambiente
    draft = client.get(API, params={"administrar": True, "busca": "dirofilariose"}).json()["itens"][0]
    definicao = draft["definicao"]
    definicao["itens"] = [item for item in definicao["itens"] if item["grupo"] == "retorno"]
    r = client.post(API, json={"definicao": definicao})
    assert r.status_code == 201, r.text
    modelo = r.json()
    publicado = client.post(f"{API}/modelos/{modelo['id']}/publicar", json={"revisao": modelo["versao"]}).json()
    ctx = escolher(client, publicado, id)
    revisado = client.post(f"{API}/atendimento/{id}/revisar", json=ctx).json()
    r = client.post(f"{API}/atendimento/{id}/aplicar", json={
        **ctx, "revisao": revisado["revisao"], "revisao_id": "00000000-0000-0000-0000-000000000002", "revisar_alertas": True,
    })
    assert r.status_code == 200, r.text
    with session() as db:
        assert "seis meses" in db.get(AtendimentoClinico, id).motivo_retorno
        assert db.query(PrescricaoClinica).filter_by(atendimento_id=id).count() == 0
