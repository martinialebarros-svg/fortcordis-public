import os
import tempfile
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException, Request
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("DATABASE_URL", "sqlite:///./test-laudo-domiciliar-whatsapp.db")
os.environ.setdefault("SECRET_KEY", "laudo-domiciliar-whatsapp-test-secret-key-1234567890")

from app.api.v1.endpoints import laudos
from app.models.agendamento import Agendamento
from app.models.auditoria_evento import AuditoriaEvento
from app.models.clinica import Clinica
from app.models.laudo import Exame, Laudo
from app.models.paciente import Paciente
from app.models.portal_partner import PortalPartnerProfile
from app.models.tutor import Tutor


def _db_with(laudo, agendamento=None, paciente=None, tutor=None):
    if not hasattr(laudo, "whatsapp_envios"):
        laudo.whatsapp_envios = None
    db = MagicMock()
    db.query.return_value.filter.return_value.first.side_effect = [laudo, agendamento, paciente, tutor]
    return db


def _send(db):
    return laudos.enviar_laudo_domiciliar_ao_tutor(
        7,
        laudos.PortalReportWhatsAppRequest(idempotency_key="chave-teste-123"),
        Request({"type": "http", "headers": []}),
        db=db,
        current_user=SimpleNamespace(id=4),
    )


def test_envia_pdf_de_laudo_domiciliar_avulso_sem_agendamento():
    db = MagicMock()
    laudo = SimpleNamespace(
        id=7, status="Finalizado", agendamento_id=None, paciente_id=2, anexos=None,
        origem_atendimento="domiciliar", whatsapp_envios=None,
    )
    db.query.return_value.filter.return_value.first.side_effect = [
        laudo,
        SimpleNamespace(tutor_id=5, nome="Pet teste"),
        SimpleNamespace(whatsapp="85999991234", nome="Tutor teste"),
    ]
    with patch.object(laudos, "render_laudo_pdf", return_value=SimpleNamespace(content=b"%PDF-test", filename="laudo.pdf")), \
         patch.object(laudos, "send_report_pdf_in_customer_window", return_value={"message_id": "wamid.avulso"}) as send, \
         patch.object(laudos, "registrar_auditoria"):
        result = _send(db)
    assert result["message_id"] == "wamid.avulso"
    assert send.call_args.kwargs["destination"] == "5585999991234"


def test_recusa_laudo_avulso_que_nao_e_domiciliar():
    db = MagicMock()
    db.query.return_value.filter.return_value.first.side_effect = [
        SimpleNamespace(id=7, status="Finalizado", agendamento_id=None, origem_atendimento=None),
    ]
    with pytest.raises(HTTPException) as error:
        _send(db)
    assert error.value.status_code == 409


def test_recusa_agendamento_nao_domiciliar():
    db = _db_with(
        SimpleNamespace(id=7, status="Finalizado", agendamento_id=3),
        SimpleNamespace(origem_atendimento="clinica_parceira"),
    )
    with pytest.raises(HTTPException) as error:
        _send(db)
    assert error.value.status_code == 409


def test_recusa_tutor_diferente_do_agendamento():
    db = _db_with(
        SimpleNamespace(id=7, status="Finalizado", agendamento_id=3, paciente_id=2),
        SimpleNamespace(origem_atendimento="domiciliar", tutor_id=6),
        SimpleNamespace(tutor_id=5),
    )
    with pytest.raises(HTTPException) as error:
        _send(db)
    assert error.value.status_code == 409


def test_envia_pdf_gerado_ao_numero_cadastrado_do_tutor():
    db = _db_with(
        SimpleNamespace(id=7, status="Finalizado", agendamento_id=3, paciente_id=2, anexos=None),
        SimpleNamespace(origem_atendimento="domiciliar", tutor_id=5),
        SimpleNamespace(tutor_id=5, nome="Pet teste"),
        SimpleNamespace(whatsapp="(85) 99999-1234", nome="Tutor teste"),
    )
    with patch.object(laudos, "render_laudo_pdf", return_value=SimpleNamespace(content=b"%PDF-test", filename="laudo.pdf")), \
         patch.object(laudos, "send_report_pdf_in_customer_window", return_value={"message_id": "wamid.1"}) as send, \
         patch.object(laudos, "registrar_auditoria"):
        result = _send(db)
        assert result["message_id"] == "wamid.1"
        assert result["whatsapp_envios"]["tutor"]["status"] == "enviado"
        assert result["whatsapp_envios"]["tutor"]["em"]
        db.commit.assert_called_once()
    assert send.call_args.kwargs["destination"] == "5585999991234"
    assert send.call_args.kwargs["document_bytes"] == b"%PDF-test"


def test_servico_recusa_pdf_invalido_antes_da_rede():
    from app.services.whatsapp_template_delivery_service import send_report_pdf_in_customer_window, WhatsAppTemplateDeliveryError
    with patch("app.services.whatsapp_template_delivery_service.settings") as settings:
        settings.WHATSAPP_AGENDA_ENABLED = True
        settings.WHATSAPP_AGENDA_INTERNAL_TOKEN = "test-token"
        settings.WHATSAPP_AGENDA_SERVICE_URL = "http://localhost"
        with pytest.raises(WhatsAppTemplateDeliveryError):
            send_report_pdf_in_customer_window(laudo_id=7, destination="5585999991234",
                idempotency_key="chave-teste-123", document_bytes=b"nao e pdf", filename="laudo.pdf")


def test_servico_distingue_janela_fechada_de_outro_conflito():
    from app.services.whatsapp_template_delivery_service import (
        WhatsAppCustomerWindowClosed, send_report_pdf_in_customer_window,
    )
    with patch("app.services.whatsapp_template_delivery_service.settings") as settings, \
         patch("app.services.whatsapp_template_delivery_service.httpx.post") as post:
        settings.WHATSAPP_AGENDA_ENABLED = True
        settings.WHATSAPP_AGENDA_INTERNAL_TOKEN = "test-token"
        settings.WHATSAPP_AGENDA_SERVICE_URL = "http://localhost"
        post.return_value = SimpleNamespace(status_code=409, json=lambda: {
            "code": "CUSTOMER_WINDOW_CLOSED", "error": "Janela fechada"
        })
        with pytest.raises(WhatsAppCustomerWindowClosed):
            send_report_pdf_in_customer_window(laudo_id=7, destination="5585999991234",
                idempotency_key="chave-teste-123", document_bytes=b"%PDF-test", filename="laudo.pdf")
        post.return_value = SimpleNamespace(status_code=409, json=lambda: {"error": "Envio incerto"})
        with pytest.raises(HTTPException) as error:
            send_report_pdf_in_customer_window(laudo_id=7, destination="5585999991234",
                idempotency_key="chave-teste-123", document_bytes=b"%PDF-test", filename="laudo.pdf")
        assert error.value.status_code == 409


def test_lista_identifica_apenas_laudo_com_agendamento_domiciliar():
    with tempfile.TemporaryDirectory() as directory:
        engine = create_engine(f"sqlite:///{Path(directory) / 'laudos.db'}")
        for table in (Tutor.__table__, Paciente.__table__, Clinica.__table__, Laudo.__table__,
                      Exame.__table__, PortalPartnerProfile.__table__, Agendamento.__table__,
                      AuditoriaEvento.__table__):
            table.create(engine, checkfirst=True)
        db = sessionmaker(bind=engine, autocommit=False, autoflush=False)()
        try:
            tutor = Tutor(nome="Tutor teste", whatsapp="85999991234", ativo=1)
            db.add(tutor)
            db.flush()
            paciente = Paciente(nome="Paciente teste", especie="Canina", tutor_id=tutor.id, ativo=1)
            db.add(paciente)
            db.flush()
            domiciliar = Agendamento(paciente_id=paciente.id, tutor_id=tutor.id,
                origem_atendimento="domiciliar", inicio=datetime(2026, 9, 20, 10))
            clinica = Agendamento(paciente_id=paciente.id, tutor_id=tutor.id,
                origem_atendimento="clinica_parceira", inicio=datetime(2026, 9, 21, 10))
            db.add_all([domiciliar, clinica])
            db.flush()
            db.add_all([
                Laudo(paciente_id=paciente.id, veterinario_id=4, agendamento_id=domiciliar.id,
                    tipo="ecocardiograma", titulo="Domiciliar", status="Finalizado"),
                Laudo(paciente_id=paciente.id, veterinario_id=4, agendamento_id=clinica.id,
                    tipo="ecocardiograma", titulo="Clinica", status="Finalizado"),
                Laudo(paciente_id=paciente.id, veterinario_id=4, agendamento_id=None,
                    tipo="eletrocardiograma", titulo="Avulso", status="Finalizado",
                    origem_atendimento="domiciliar"),
            ])
            db.commit()
            items = laudos.listar_laudos(db=db, current_user=SimpleNamespace(id=4))["items"]
            assert {item["titulo"]: item["atendimento_domiciliar"] for item in items} == {
                "Domiciliar": True, "Clinica": False, "Avulso": True,
            }
            assert all("tutor" not in item["whatsapp_envios"] for item in items)
            db.add_all([AuditoriaEvento(modulo="laudos", entidade="laudo", entidade_id=str(item["id"]),
                acao="LAUDO_DOMICILIAR_PDF_WHATSAPP_ENVIADO", created_at=datetime(2026, 12, 16, 12))
                for item in items])
            db.commit()
            recovered = laudos.listar_laudos(db=db, current_user=SimpleNamespace(id=4))["items"]
            home = next(item for item in recovered if item["titulo"] == "Domiciliar")
            clinic = next(item for item in recovered if item["titulo"] == "Clinica")
            assert home["whatsapp_envios"]["tutor"]["status"] == "enviado"
            assert "tutor" not in clinic["whatsapp_envios"]
        finally:
            db.close()
            engine.dispose()


def test_envia_pdf_externo_original_sem_renderizar(tmp_path):
    original = tmp_path / "original.pdf"
    original.write_bytes(b"%PDF-original")
    db = _db_with(
        SimpleNamespace(id=7, status="Finalizado", agendamento_id=3, paciente_id=2, anexos="external"),
        SimpleNamespace(origem_atendimento="domiciliar", tutor_id=5),
        SimpleNamespace(tutor_id=5, nome="Pet teste"),
        SimpleNamespace(whatsapp="85999991234", nome="Tutor teste"),
    )
    with patch.object(laudos, "_extrair_pdf_externo_laudo", return_value={"anexo_id": 10}), \
         patch.object(laudos, "_buscar_anexo_pdf_externo_laudo", return_value=SimpleNamespace(caminho_arquivo=str(original))), \
         patch.object(laudos, "render_laudo_pdf") as render, \
         patch.object(laudos, "send_report_pdf_in_customer_window", return_value={"message_id": "wamid.2"}) as send, \
         patch.object(laudos, "registrar_auditoria"):
        assert _send(db)["message_id"] == "wamid.2"
    render.assert_not_called()
    assert send.call_args.kwargs["document_bytes"] == b"%PDF-original"


def test_janela_fechada_usa_modelo_de_documento_para_o_tutor():
    from app.services.whatsapp_template_delivery_service import WhatsAppCustomerWindowClosed

    db = _db_with(
        SimpleNamespace(id=7, status="Finalizado", agendamento_id=3, paciente_id=2, anexos=None),
        SimpleNamespace(origem_atendimento="domiciliar", tutor_id=5),
        SimpleNamespace(tutor_id=5, nome="Pet teste"),
        SimpleNamespace(whatsapp="85999991234", nome="Tutor teste"),
    )
    with patch.object(laudos, "render_laudo_pdf", return_value=SimpleNamespace(content=b"%PDF-test", filename="laudo.pdf")), \
         patch.object(laudos, "send_report_pdf_in_customer_window", side_effect=WhatsAppCustomerWindowClosed("fechada")), \
         patch.object(laudos, "send_approved_document_template", return_value={"message_id": "wamid.template"}) as send, \
         patch.object(laudos, "registrar_auditoria") as audit:
        assert _send(db)["message_id"] == "wamid.template"
    assert send.call_args.kwargs["template_key"] == "homeReportPdf"
    assert send.call_args.kwargs["subject_type"] == "laudo"
    assert send.call_args.kwargs["parameters"] == ["Tutor teste", "Pet teste"]
    assert audit.call_args.kwargs["detalhes"]["delivery_mode"] == "modelo_aprovado"
    assert audit.call_args.kwargs["entidade_id"] == 7
    db.commit.assert_called_once()


def test_falha_ou_envio_incerto_na_janela_nao_dispara_modelo():
    db = _db_with(
        SimpleNamespace(id=7, status="Finalizado", agendamento_id=3, paciente_id=2, anexos=None),
        SimpleNamespace(origem_atendimento="domiciliar", tutor_id=5),
        SimpleNamespace(tutor_id=5, nome="Pet teste"),
        SimpleNamespace(whatsapp="85999991234", nome="Tutor teste"),
    )
    with patch.object(laudos, "render_laudo_pdf", return_value=SimpleNamespace(content=b"%PDF-test", filename="laudo.pdf")), \
         patch.object(laudos, "send_report_pdf_in_customer_window", side_effect=HTTPException(status_code=409, detail="Envio incerto")), \
         patch.object(laudos, "send_approved_document_template") as send:
        with pytest.raises(HTTPException) as error:
            _send(db)
    assert error.value.status_code == 409
    send.assert_not_called()
    db.commit.assert_not_called()


@pytest.mark.parametrize("idempotent", [False, True])
def test_persiste_envio_sem_apagar_outros_destinos_e_preserva_data_no_retry(idempotent):
    anterior = {"status": "enviado", "em": "2026-12-16T12:00:00", "erro": None}
    laudo = SimpleNamespace(id=7, status="Finalizado", agendamento_id=3, paciente_id=2,
        anexos=None, whatsapp_envios={"clinica": anterior, "tutor": anterior})
    db = _db_with(laudo, SimpleNamespace(origem_atendimento="domiciliar", tutor_id=5),
        SimpleNamespace(tutor_id=5, nome="Pet"), SimpleNamespace(whatsapp="85999991234", nome="Tutor"))
    with patch.object(laudos, "render_laudo_pdf", return_value=SimpleNamespace(content=b"%PDF-test", filename="laudo.pdf")), \
         patch.object(laudos, "send_report_pdf_in_customer_window", return_value={"message_id": "wamid.1", "idempotent": idempotent}), \
         patch.object(laudos, "registrar_auditoria"):
        result = _send(db)
    assert laudo.whatsapp_envios == result["whatsapp_envios"]
    assert laudo.whatsapp_envios["clinica"] == anterior
    assert (laudo.whatsapp_envios["tutor"]["em"] == anterior["em"]) == idempotent


@pytest.mark.parametrize("template_fallback", [False, True])
def test_envio_persiste_no_banco_e_reaparece_apos_recarregar(template_fallback):
    engine = create_engine("sqlite://")
    Laudo.__table__.create(engine)
    db = sessionmaker(bind=engine)()
    try:
        laudo = Laudo(id=7, status="Finalizado", agendamento_id=3, paciente_id=2,
            veterinario_id=4, tipo="eletrocardiograma", titulo="Teste")
        db.add(laudo)
        db.commit()
        with patch.object(laudos, "_exigir_laudo_apto_para_emissao"), \
             patch.object(laudos, "render_laudo_pdf", return_value=SimpleNamespace(content=b"%PDF-test", filename="laudo.pdf")), \
             patch.object(laudos, "send_report_pdf_in_customer_window", return_value={"message_id": "wamid.1"},
                side_effect=laudos.WhatsAppCustomerWindowClosed("fechada") if template_fallback else None), \
             patch.object(laudos, "send_approved_document_template", return_value={"message_id": "wamid.template"}), \
             patch.object(laudos, "registrar_auditoria"), \
             patch.object(db, "query") as query:
            query.return_value.filter.return_value.first.side_effect = [laudo,
                SimpleNamespace(origem_atendimento="domiciliar", tutor_id=5),
                SimpleNamespace(tutor_id=5, nome="Pet"), SimpleNamespace(whatsapp="85999991234", nome="Tutor")]
            _send(db)
        db.expunge_all()
        reloaded = db.get(Laudo, 7)
        assert laudos._load_envios_whatsapp_tutor(db, [reloaded])[7]["status"] == "enviado"
        assert reloaded.whatsapp_envios["tutor"]["em"]
    finally:
        db.close()
        engine.dispose()


def test_recupera_historico_em_lote_sem_inventar_envio_nem_modificar_banco():
    engine = create_engine("sqlite://")
    AuditoriaEvento.__table__.create(engine)
    db = sessionmaker(bind=engine)()
    try:
        def audit(laudo_id, em, **extra):
            return AuditoriaEvento(modulo="laudos", entidade="laudo", entidade_id=str(laudo_id),
                acao=extra.get("acao", "LAUDO_DOMICILIAR_PDF_WHATSAPP_ENVIADO"), created_at=em)
        db.add_all([
            audit(7, datetime(2026, 12, 16, 10)), audit(7, datetime(2026, 12, 16, 12)),
            audit(8, datetime(2026, 12, 16, 13), acao="LAUDO_PORTAL_WHATSAPP_ENVIADO"),
            audit(9, datetime(2026, 12, 16, 14)),
        ])
        db.commit()
        atual = {"status": "enviado", "em": "2026-12-17T10:00:00", "erro": None}
        registros = [SimpleNamespace(id=7, whatsapp_envios=None),
            SimpleNamespace(id=8, whatsapp_envios=None),
            SimpleNamespace(id=9, whatsapp_envios={"tutor": atual})]
        with patch.object(db, "query", wraps=db.query) as query:
            envios = laudos._load_envios_whatsapp_tutor(db, registros)
            query.assert_called_once()
        assert envios == {7: {"status": "enviado", "em": "2026-12-16T12:00:00", "erro": None}, 9: atual}
        assert registros[0].whatsapp_envios is None
        assert not db.dirty
    finally:
        db.close()
        engine.dispose()
