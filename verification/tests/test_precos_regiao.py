"""Regional price rules used when an order is generated from an appointment."""

from datetime import datetime
from decimal import Decimal

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.models.clinica import Clinica
from app.models.servico import Servico
from app.models.tabela_preco import PrecoServicoClinica
from app.services.precos_service import calcular_preco_servico


@pytest.fixture()
def db():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False})
    for model in (Clinica, Servico, PrecoServicoClinica):
        model.__table__.create(engine)
    session = sessionmaker(bind=engine, autoflush=False)()
    servico = Servico(
        nome="Ecocardiograma",
        ativo=True,
        duracao_minutos=30,
        preco=Decimal("100.00"),
        preco_fortaleza_comercial=Decimal("280.00"),
        preco_fortaleza_plantao=Decimal("360.00"),
        preco_rm_comercial=Decimal("350.00"),
        preco_rm_plantao=Decimal("450.00"),
        preco_domiciliar_comercial=Decimal("420.00"),
        preco_domiciliar_plantao=Decimal("520.00"),
    )
    fortaleza = Clinica(nome="Fortaleza", cidade="Fortaleza", tabela_preco_id=1, ativo=True, whatsapps=[])
    metropolitana = Clinica(nome="Maracanau", cidade="Maracanau", tabela_preco_id=2, ativo=True, whatsapps=[])
    domiciliar = Clinica(nome="Domiciliar", cidade="Eusebio", tabela_preco_id=3, ativo=True, whatsapps=[])
    session.add_all([servico, fortaleza, metropolitana, domiciliar])
    session.commit()
    try:
        yield session, servico, fortaleza, metropolitana, domiciliar
    finally:
        session.close()
        engine.dispose()


def test_preco_muda_com_a_regiao_e_com_o_horario(db):
    session, servico, fortaleza, metropolitana, domiciliar = db
    assert calcular_preco_servico(session, fortaleza.id, servico.id, "comercial") == Decimal("280.00")
    assert calcular_preco_servico(session, fortaleza.id, servico.id, "plantao") == Decimal("360.00")
    assert calcular_preco_servico(session, metropolitana.id, servico.id, "comercial") == Decimal("350.00")
    assert calcular_preco_servico(session, domiciliar.id, servico.id, "plantao") == Decimal("520.00")


def test_preco_negociado_da_clinica_vence_a_tabela_da_regiao(db):
    session, servico, fortaleza, _metropolitana, _domiciliar = db
    session.add(
        PrecoServicoClinica(
            clinica_id=fortaleza.id,
            servico_id=servico.id,
            preco_comercial=Decimal("190.00"),
            preco_plantao=Decimal("240.00"),
            ativo=1,
            created_at=datetime(2026, 1, 1),
        )
    )
    session.commit()
    assert calcular_preco_servico(session, fortaleza.id, servico.id, "comercial") == Decimal("190.00")


def test_domiciliar_sem_clinica_usa_a_tabela_domiciliar(db):
    session, servico, *_ = db
    assert calcular_preco_servico(
        session,
        None,
        servico.id,
        "comercial",
        origem_atendimento="domiciliar",
    ) == Decimal("420.00")


def test_servico_inexistente_nao_inventa_preco(db):
    session, *_ = db
    with pytest.raises(HTTPException) as caught:
        calcular_preco_servico(session, 1, 9999, "comercial")
    assert caught.value.status_code == 404
