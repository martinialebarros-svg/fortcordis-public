"""Clinical copilot contracts; all providers mocked and all writes in a temporary DB."""

import copy
import json
import os
import sys
import tempfile
import unittest
from contextlib import ExitStack
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "clinical-review-offline-test-secret")

from app.api.v1.endpoints import ai_echo
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.auditoria_evento import AuditoriaEvento
from app.models.laudo import Laudo
from app.models.referencia_eco import ReferenciaEco
from app.models.user import User
from app.schemas.ai_echo_review import EchoClinicalReviewOutput, EchoClinicalReviewRequest
from app.services import ai_echo_review as review
from app.services.ai_echo_evidence import curated_sources
from app.services.ai_echo_providers import AIEchoProviderError


REVIEW_URL = "/api/v1/ai/echo-sessions/clinical-review"


def request_data(**overrides):
    data = {
        "request_id": "request_001",
        "exam_context": {"species": "Canina", "breed": "Poodle", "age": "8 anos", "weight_kg": 8.0},
        "exam_date": "2026-10-02",
        "current_measurements": {"AE_Ao": "1.8"},
        "current_fields": {"atrio_esquerdo": "Átrio esquerdo aumentado.", "conclusao": "Revisar integração clínica."},
        "report_context": {"structured_active": True, "clinical_history": "Sopro sistólico; sem relato de dispneia."},
        "search_literature": False,
    }
    data.update(overrides)
    return data


def finding_data(**overrides):
    finding = {
        "kind": "phrase", "severity": "info", "topic": "mmvd",
        "field_key": "atrio_esquerdo", "title": "Contextualizar achado atrial",
        "message": "O rascunho registra aumento atrial; correlacionar com os demais achados.",
        "suggested_text": "Átrio esquerdo aumentado, a correlacionar com o conjunto do exame.",
        "basis": [{"field": "current_fields.atrio_esquerdo", "value": "Átrio esquerdo aumentado."}],
        "source_ids": ["acvim-mmvd-2019"],
        "evidence_note": "Referência contextual; não confirma etiologia ou estágio neste paciente.",
    }
    finding.update(overrides)
    return finding


def output_with(*findings, **overrides):
    data = {"summary": "Revisão consultiva do rascunho.", "findings": list(findings), "missing_information": []}
    data.update(overrides)
    return EchoClinicalReviewOutput.model_validate(data)


def make_user(identifier=7, admin=True):
    return SimpleNamespace(id=identifier, tem_papel=lambda name: admin and name == "admin")


class ClinicalReviewContractsTest(unittest.TestCase):
    def setUp(self):
        self.payload = EchoClinicalReviewRequest.model_validate(request_data())
        self.snapshot = review.prepare_snapshot(self.payload, None)
        self.sources = curated_sources("Canina")

    def test_request_forbids_identity_fields_and_arbitrary_measurements(self):
        for key in ("laudo_id", "paciente_id", "clinic_id", "nome", "tutor", "confirmed"):
            with self.subTest(key=key), self.assertRaises(ValidationError):
                EchoClinicalReviewRequest.model_validate(request_data(**{key: "private-value"}))
        for section, key in [("exam_context", "patient_name"), ("report_context", "clinic_name"), ("current_fields", "diagnostico"), ("current_measurements", "patient_id")]:
            data = request_data()
            data[section][key] = "private-value"
            with self.subTest(section=section, key=key), self.assertRaises(ValidationError):
                EchoClinicalReviewRequest.model_validate(data)

    def test_request_bounds_context_and_literal_paths(self):
        bad_requests = [
            request_data(request_id="../../report"),
            request_data(request_id=""),
            request_data(exam_context={"species": "Canina", "breed": "x" * 201, "weight_kg": 8}),
            request_data(exam_context={"species": "Canina", "weight_kg": float("inf")}),
            request_data(current_fields={"conclusao": "x" * 5001}),
            request_data(current_measurements={"unidade_confirmada_DIVEd": "metros"}),
            request_data(current_measurements={"VE_vista_2D": "unknown"}),
        ]
        for data in bad_requests:
            with self.subTest(data=str(data)[:120]), self.assertRaises(ValidationError):
                EchoClinicalReviewRequest.model_validate(data)

    def test_output_forbids_unrecognized_keys_and_write_actions(self):
        for finding in [finding_data(field_key="diagnostico"), finding_data(kind="prescription"), finding_data(save_report=True)]:
            with self.subTest(finding=finding), self.assertRaises(ValidationError):
                output_with(finding)
        with self.assertRaises(ValidationError):
            output_with(*[finding_data() for _ in range(13)])

    def test_legacy_snapshot_excludes_inactive_structured_fields(self):
        data = request_data(report_context={"structured_active": False, "descriptive_text": "Descrição legada atual."})
        payload = EchoClinicalReviewRequest.model_validate(data)
        snapshot = review.prepare_snapshot(payload, None)
        self.assertEqual(snapshot["current_fields"], {"conclusao": "Revisar integração clínica."})
        self.assertEqual(snapshot["report_context"]["descriptive_text"], "Descrição legada atual.")
        self.assertIn("atrio_esquerdo", payload.current_fields)

    def test_units_are_canonicalized_without_using_ambiguous_legacy_lengths(self):
        values = {
            "DIVEd": "2,5", "SIVd": "3", "DIVES": "1,5", "Atrio_esquerdo": "2,0",
            "DIVEd_normalizado": "0,2", "unidade_confirmada_DIVEd": "cm",
            "unidade_confirmada_SIVd": "mm", "VE_vista_2D": "eixo_curto",
        }
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(current_measurements=values)), None)
        self.assertEqual(snapshot["current_measurements"]["DIVEd"]["value"], "25.0")
        self.assertEqual(snapshot["current_measurements"]["DIVEd"]["unit"], "mm")
        self.assertEqual(snapshot["current_measurements"]["SIVd"]["value"], "3")
        self.assertEqual(set(snapshot["excluded_ambiguous_measurements"]), {"DIVES", "Atrio_esquerdo"})
        self.assertNotIn("DIVES", snapshot["current_measurements"])
        self.assertNotIn("DIVEd_normalizado", snapshot["current_measurements"])
        self.assertNotIn("unidade_confirmada_DIVEd", snapshot["current_measurements"])
        self.assertEqual(snapshot["acquisition_view"], "eixo_curto")

    def test_unconfirmed_measurements_are_declared_instead_of_looking_missing(self):
        values = {"Diastolica_metodo": "canino_nao_sedado_pw_apical", "Diastolica_ondas": "fundidas",
                  "Onda_E": "0.9", "E_A": "1.2", "DIVEd_normalizado_2D": "1.7", "TAPSE": ""}
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(current_measurements=values)), None)
        self.assertNotIn("E_A", snapshot["current_measurements"])
        self.assertNotIn("DIVEd_normalizado_2D", snapshot["current_measurements"])
        self.assertIn("E_A", snapshot["excluded_unconfirmed_measurements"])
        self.assertIn("DIVEd_normalizado_2D", snapshot["excluded_unconfirmed_measurements"])
        self.assertNotIn("TAPSE", snapshot["excluded_unconfirmed_measurements"])

    def test_unpublished_reference_ranges_never_reach_the_prompt(self):
        reference = {"species": "Canina", "patient_weight_kg": 8.0, "patient_age": "8 anos",
                     "ranges": {"AE_Ao": {"min": 0.8, "max": 1.6, "unit": "adimensional"}}}
        snapshot = review.prepare_snapshot(self.payload, reference)
        self.assertEqual(snapshot["reference_context"]["ranges"], {})
        self.assertNotIn("reference", snapshot["current_measurements"]["AE_Ao"])

    def test_reviewed_pulmonary_assessment_without_unit_does_not_break_checks(self):
        snapshot = copy.deepcopy(self.snapshot)
        snapshot["current_measurements"]["HP_avaliacao_revisada"] = {"value": "Probabilidade alta", "status": "classified"}
        self.assertEqual(review.deterministic_findings(snapshot), [])
        basis = [{"field": "current_measurements.HP_avaliacao_revisada", "value": "Probabilidade alta"}]
        findings, _ = review.validate_review(output_with(finding_data(kind="conclusion", field_key="conclusao", basis=basis)), snapshot, self.sources)
        self.assertEqual(len(findings), 1)

    def test_every_measurement_key_of_the_editor_fits_the_request(self):
        from app.schemas.ai_echo import EchoMeasurementFieldKey
        from app.utils.echo_pulmonary_probability import HP_MEASUREMENT_KEYS
        from app.utils.echo_reference_methods import ECHO_REFERENCE_METHOD_VALUES
        from app.utils.echo_unit_provenance import CONFIRMED_UNIT_PREFIX, ECHO_LENGTH_KEYS
        keys = {*EchoMeasurementFieldKey.__args__, *HP_MEASUREMENT_KEYS, *ECHO_REFERENCE_METHOD_VALUES,
                *(f"{CONFIRMED_UNIT_PREFIX}{key}" for key in ECHO_LENGTH_KEYS), "VE_vista_2D",
                *(f"{prefix}_{site}_{suffix}" for prefix in ("Vmax", "Grad")
                  for site in ("VSVE", "aorta", "VSVD", "pulmonar") for suffix in ("origem", "rotulo_origem"))}
        payload = EchoClinicalReviewRequest.model_validate(request_data(current_measurements={
            key: "mm" if key.startswith(CONFIRMED_UNIT_PREFIX) else "" for key in keys}))
        self.assertEqual(len(payload.current_measurements), len(keys))

    def test_snapshot_redacts_labeled_identity_contacts_and_documents(self):
        data = request_data(report_context={
            "structured_active": True,
            "clinical_history": "Tutor: Maria Teste; paciente: Animal Teste; contato maria@example.test; CPF 123.456.789-01. Sopro sistólico.",
        })
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(data), None)
        encoded = json.dumps(snapshot, ensure_ascii=False)
        for secret in ("Maria Teste", "Animal Teste", "maria@example.test", "123.456.789-01"):
            self.assertNotIn(secret, encoded)
        self.assertIn("Sopro sistólico", encoded)

    def test_basis_must_match_real_snapshot_and_not_only_demographics(self):
        bases = [
            [], [{"field": "current_measurements.AE_Ao", "value": "2.9"}],
            [{"field": "current_measurements.AE_Ao", "value": "1.8 mm"}],
            [{"field": "current_measurements.AE_Ao.reference.max", "value": "1.8"}],
            [{"field": "current_fields.atrio_esquerdo", "value": "vazio"}],
            [{"field": "current_fields.valva_mitral", "value": "vazio"}],
            [{"field": "current_measurements.unknown", "value": "1.8"}],
            [{"field": "current_fields.atrio_esquerdo", "value": "dilatado"}],
            [{"field": "current_fields.atrio_esquerdo", "value": "Á"}],
            [{"field": "exam_context.species", "value": "Canina"}],
        ]
        for basis in bases:
            with self.subTest(basis=basis):
                findings, limitations = review.validate_review(output_with(finding_data(basis=basis)), self.snapshot, self.sources)
                self.assertEqual(findings, [])
                self.assertTrue(limitations)

    def test_unknown_wrong_topic_and_cross_species_sources_are_rejected(self):
        sources = [*self.sources, *curated_sources("Felina")]
        for overrides in [
            {"source_ids": ["invented-paper"]},
            {"source_ids": ["acvim-mmvd-2019"], "topic": "cardiomyopathy"},
            {"source_ids": ["acvim-feline-cardiomyopathy-2020"], "topic": "cardiomyopathy"},
            {"source_ids": ["acvim-mmvd-2019", "invented-paper"]},
        ]:
            with self.subTest(overrides=overrides):
                findings, limitations = review.validate_review(output_with(finding_data(**overrides)), self.snapshot, sources)
                self.assertEqual(findings, [])
                self.assertTrue(limitations)

    def test_external_source_alone_cannot_offer_applicable_text(self):
        source = {"source_id": "external-123", "species": ["Canina"], "topics": ["mmvd"], "origin": "external"}
        findings, _ = review.validate_review(output_with(finding_data(source_ids=["external-123"])), self.snapshot, [source])
        self.assertEqual(len(findings), 1)
        self.assertFalse(findings[0]["apply_allowed"])
        self.assertIsNone(findings[0]["suggested_text"])
        self.assertIn("Sem fonte curada", findings[0]["evidence_note"])

    def test_curated_grounded_phrase_is_only_a_proposal(self):
        before = copy.deepcopy(self.snapshot)
        findings, limitations = review.validate_review(output_with(finding_data()), self.snapshot, self.sources)
        self.assertEqual(limitations, [])
        self.assertEqual(len(findings), 1)
        self.assertTrue(findings[0]["apply_allowed"])
        self.assertEqual(findings[0]["original_text"], "Átrio esquerdo aumentado.")
        self.assertTrue(findings[0]["id"])
        self.assertEqual(self.snapshot, before)

    def test_numeric_and_text_basis_match_complete_current_values(self):
        for basis in [[{"field": "current_measurements.AE_Ao", "value": "1.8"}], [{"field": "current_fields.atrio_esquerdo", "value": "Átrio esquerdo aumentado."}]]:
            with self.subTest(basis=basis):
                findings, _ = review.validate_review(output_with(finding_data(basis=basis)), self.snapshot, self.sources)
                self.assertTrue(findings[0]["apply_allowed"])

    def test_literal_excerpt_cannot_drop_negation_or_uncertainty(self):
        for original, excerpt in [("Sem regurgitação mitral.", "regurgitação mitral"), ("Suspeita de regurgitação mitral.", "regurgitação mitral")]:
            with self.subTest(original=original):
                snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(current_fields={"valva_mitral": original})), None)
                output = output_with(finding_data(field_key="valva_mitral", basis=[{"field": "current_fields.valva_mitral", "value": excerpt}]))
                findings, limitations = review.validate_review(output, snapshot, self.sources)
                self.assertEqual(findings, [])
                self.assertTrue(limitations)

    def test_rhythm_alone_cannot_fill_an_empty_ventricular_field(self):
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(current_fields={}, report_context={"structured_active": True, "rhythm": "sinusal"})), None)
        output = output_with(finding_data(field_key="ventriculo_esquerdo", basis=[{"field": "report_context.rhythm", "value": "sinusal"}], suggested_text="Ventrículo esquerdo sem alterações."))
        findings, limitations = review.validate_review(output, snapshot, self.sources)
        self.assertEqual(findings, [])
        self.assertTrue(any("campo-alvo" in item for item in limitations))

    def test_basis_accepts_formatting_differences_and_returns_the_draft_value(self):
        for field, value, expected in [
            ("current_measurements.AE_Ao", "1,8", "1.8"),
            ("current_measurements.AE_Ao.value", "1.80", "1.8"),
            ("snapshot.current_measurements.AE_Ao", "1.8 adimensional", "1.8"),
            ("current_fields.atrio_esquerdo", " átrio esquerdo  aumentado", "Átrio esquerdo aumentado."),
        ]:
            with self.subTest(field=field, value=value):
                findings, _ = review.validate_review(output_with(finding_data(basis=[{"field": field, "value": value}])), self.snapshot, self.sources)
                self.assertEqual(findings[0]["basis"][0]["value"], expected)

    def pulmonary_snapshot(self, conclusion, reviewed=True):
        from app.utils.echo_pulmonary_probability import make_pulmonary_review_stamp
        values = {"HP_ativa": "sim", "HP_TRV": "adequado", "IT_Vmax": "3.8", "HP_VSVD": "sem_obstrucao",
                  "HP_ventriculos": "com_sinais", "HP_arteria_pulmonar": "com_sinais", "HP_atrio_cava": "sem_sinais", "AP_Ao": "1.2"}
        if reviewed:
            values["HP_revisao"] = make_pulmonary_review_stamp(values, "Canina")
        return review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(
            current_measurements=values, current_fields={"conclusao": conclusion})), None)

    def test_nested_pulmonary_assessment_can_be_cited_only_with_its_real_content(self):
        snapshot = self.pulmonary_snapshot("Sem sinais de hipertensão pulmonar.")
        path = "current_measurements.HP_avaliacao_revisada"
        for field, value, accepted in [
            (f"{path}.probability", "alta", True), (f"{path}.evidence[0]", "TRV: 3.8 m/s", True),
            (f"{path}.metrics.trv", "3,8", True), (f"{path}.probability", "baixa", False),
        ]:
            with self.subTest(field=field, value=value):
                findings, _ = review.validate_review(output_with(finding_data(kind="alert", topic="pulmonary_hypertension", field_key="conclusao",
                    source_ids=["acvim-canine-ph-2020"], suggested_text=None, basis=[{"field": field, "value": value}])), snapshot, self.sources)
                self.assertEqual(len(findings), int(accepted))
                if accepted:
                    self.assertEqual(findings[0]["basis"][0]["field"], path)

    def test_reviewed_high_probability_contradicted_by_text_is_always_flagged(self):
        for conclusion, flagged in [
            ("Sem sinais ecocardiográficos de hipertensão pulmonar.", True),
            ("Ausência de achados sugestivos de hipertensão pulmonar.", True),
            ("Baixa probabilidade ecocardiográfica de hipertensão pulmonar.", True),
            ("Hipertensão pulmonar descartada.", True),
            ("Alta probabilidade de hipertensão pulmonar.", False),
            ("Não é possível excluir hipertensão pulmonar.", False),
            ("Sem sinais de congestão. Hipertensão pulmonar provável.", False),
            ("Sem derrame pericárdico, com hipertensão pulmonar.", False),
        ]:
            with self.subTest(conclusion=conclusion):
                checks = review.deterministic_findings(self.pulmonary_snapshot(conclusion))
                self.assertEqual(any("nega hipertensão" in item["title"] for item in checks), flagged)
        pending = self.pulmonary_snapshot("Sem sinais de hipertensão pulmonar.", reviewed=False)
        self.assertEqual(review.deterministic_findings(pending), [])

    def test_confirmed_methods_and_fused_waves_reach_the_model_and_can_be_cited(self):
        values = {"AE_Ao": "1.3", "AE_Ao_metodo": "2d_eixo_curto_diastole_inicial", "Diastolica_metodo": "canino_nao_sedado_pw_apical",
                  "Diastolica_ondas": "fundidas", "Onda_E": "0.9", "Onda_A": "0.75", "E_A": "1.2", "TDI_metodo": ""}
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(
            current_measurements=values, current_fields={"funcao_diastolica": "Relação E/A de 1,2."})), None)
        self.assertEqual(snapshot["acquisition_methods"], {"AE_Ao_metodo": "2d_eixo_curto_diastole_inicial",
            "Diastolica_metodo": "canino_nao_sedado_pw_apical", "Diastolica_ondas": "fundidas"})
        basis = [{"field": "acquisition_methods.Diastolica_ondas", "value": "fundidas"},
                 {"field": "excluded_unconfirmed_measurements", "value": "E_A, Onda_A, Onda_E"},
                 {"field": "current_fields.funcao_diastolica", "value": "Relação E/A de 1,2."}]
        alert = finding_data(kind="alert", field_key="funcao_diastolica", source_ids=[], suggested_text=None, basis=basis)
        self.assertEqual(len(review.validate_review(output_with(alert), snapshot, self.sources)[0]), 1)
        basis[1]["value"] = "E_A, TAPSE"
        self.assertEqual(review.validate_review(output_with(alert), snapshot, self.sources)[0], [])

    def test_blank_field_can_be_cited_beside_a_real_fact_but_never_supports_text(self):
        blank = {"field": "current_fields.valva_mitral", "value": "vazio"}
        fact = {"field": "current_fields.conclusao", "value": "Revisar integração clínica."}
        findings, _ = review.validate_review(output_with(finding_data(kind="alert", field_key="conclusao", suggested_text=None, basis=[fact, blank])), self.snapshot, self.sources)
        self.assertEqual(findings[0]["basis"][1], {"field": "current_fields.valva_mitral", "value": "Não preenchido"})
        for section, value, accepted in [("acquisition_view", "vazio", 1), ("excluded_ambiguous_measurements", "[]", 1), ("acquisition_view", "eixo_curto", 0)]:
            with self.subTest(section=section, value=value):
                findings, _ = review.validate_review(output_with(finding_data(kind="alert", suggested_text=None, basis=[fact, {"field": section, "value": value}])), self.snapshot, self.sources)
                self.assertEqual(len(findings), accepted)
        findings, _ = review.validate_review(output_with(finding_data(field_key="valva_mitral", suggested_text="Valva mitral normal.", basis=[fact, blank])), self.snapshot, self.sources)
        self.assertEqual(findings, [])

    def test_discarded_suggestions_are_explained_without_repeating_the_claim(self):
        discarded = []
        review.validate_review(output_with(
            finding_data(title="Diagnóstico inventado", basis=[{"field": "current_measurements.AE_Ao", "value": "2.9"}, {"field": "Paciente Rex Teste", "value": "x"}]),
            finding_data(source_ids=["invented-paper"]),
        ), self.snapshot, self.sources, discarded)
        self.assertEqual([item["code"] for item in discarded], ["basis_mismatch", "source_mismatch"])
        self.assertEqual(discarded[0]["paths"], ["current_measurements.AE_Ao"])
        self.assertNotIn("inventado", json.dumps(discarded, ensure_ascii=False))
        self.assertNotIn("Rex", json.dumps(discarded, ensure_ascii=False))

    def test_unreferenced_clinical_proposal_becomes_an_alert_without_text(self):
        findings, _ = review.validate_review(output_with(finding_data(source_ids=[])), self.snapshot, self.sources)
        self.assertEqual((findings[0]["kind"], findings[0]["suggested_text"], findings[0]["apply_allowed"]), ("alert", None, False))
        findings, _ = review.validate_review(output_with(finding_data(kind="alert", source_ids=[], suggested_text=None)), self.snapshot, self.sources)
        self.assertEqual(len(findings), 1)
        self.assertFalse(findings[0]["apply_allowed"])

    def test_legacy_editor_allows_only_conclusion_proposal(self):
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(report_context={"structured_active": False})), None)
        basis = [{"field": "current_measurements.AE_Ao", "value": "1.8"}]
        findings, _ = review.validate_review(output_with(finding_data(basis=basis), finding_data(kind="conclusion", field_key="conclusao", basis=basis)), snapshot, self.sources)
        self.assertFalse(findings[0]["apply_allowed"])
        self.assertTrue(findings[1]["apply_allowed"])

    def test_deterministic_integrity_checks_never_modify_measurements(self):
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(request_data(current_measurements={"DeltaD_FS": "101", "IT_Vmax": "-1"})), None)
        before = copy.deepcopy(snapshot)
        findings = review.deterministic_findings(snapshot)
        self.assertEqual(len(findings), 2)
        self.assertTrue(all(item["severity"] == "critical" and not item["apply_allowed"] for item in findings))
        self.assertEqual(before, snapshot)

    def test_parallel_ventricular_series_require_explicit_technique(self):
        data = request_data(current_measurements={"DIVEd": "25", "DIVEd_2D": "26"})
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(data), None)
        checks = review.deterministic_findings(snapshot)
        self.assertTrue(any(item["severity"] == "critical" and "técnica" in item["title"] for item in checks))
        data["current_measurements"]["VE_tecnica_relatorio"] = "2d"
        snapshot = review.prepare_snapshot(EchoClinicalReviewRequest.model_validate(data), None)
        self.assertEqual(review.deterministic_findings(snapshot), [])

    def test_provider_receives_minimized_snapshot_with_no_storage_or_raw_user_id(self):
        snapshot = review.prepare_snapshot(self.payload, None)
        provider = Mock()
        provider.responses.parse.return_value = SimpleNamespace(output_parsed=output_with(), usage=SimpleNamespace(input_tokens=11, output_tokens=22))
        with patch.object(review, "OpenAI", return_value=provider):
            output, metadata = review.generate_review(snapshot, self.sources, user_id=73579)
        options = provider.responses.parse.call_args.kwargs
        self.assertIs(options["store"], False)
        self.assertEqual(options["text_format"], EchoClinicalReviewOutput)
        self.assertEqual(json.loads(options["input"])["snapshot"], snapshot)
        self.assertEqual(len(options["safety_identifier"]), 64)
        self.assertNotIn("73579", options["safety_identifier"])
        self.assertEqual(metadata["input_tokens"], 11)
        self.assertEqual(output.findings, [])
        provider.close.assert_called_once()

    def test_provider_failure_is_safe_and_client_is_closed(self):
        provider = Mock()
        provider.responses.parse.side_effect = RuntimeError("sk-private-key https://secret.example/record internal-record")
        with patch.object(review, "OpenAI", return_value=provider), self.assertRaises(AIEchoProviderError) as failed:
            review.generate_review(self.snapshot, self.sources, user_id=7)
        self.assertNotIn("sk-private", str(failed.exception))
        self.assertNotIn("secret.example", str(failed.exception))
        self.assertNotIn("internal-record", str(failed.exception))
        provider.close.assert_called_once()

    def test_provider_missing_or_invalid_structured_output_is_rejected(self):
        for parsed in (None, {"summary": "Incomplete without required arrays"}):
            with self.subTest(parsed=parsed):
                provider = Mock()
                provider.responses.parse.return_value = SimpleNamespace(output_parsed=parsed, usage=None)
                with patch.object(review, "OpenAI", return_value=provider), self.assertRaises(AIEchoProviderError):
                    review.generate_review(self.snapshot, self.sources, user_id=7)
                provider.close.assert_called_once()


class ClinicalReviewAPITest(unittest.TestCase):
    def setUp(self):
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        temporary = self.stack.enter_context(tempfile.TemporaryDirectory())
        self.engine = create_engine(f"sqlite:///{Path(temporary) / 'clinical-review.db'}", connect_args={"check_same_thread": False})
        self.stack.callback(self.engine.dispose)
        self.session_factory = sessionmaker(bind=self.engine, autocommit=False, autoflush=False)
        for model in (User, AuditoriaEvento, ReferenciaEco, Laudo):
            model.__table__.create(self.engine)
        with self.engine.begin() as connection:
            connection.execute(User.__table__.insert(), [{"id": 7, "nome": "Admin teste", "email": "admin@example.test"}, {"id": 8, "nome": "Outro teste", "email": "other@example.test"}])
            connection.execute(ReferenciaEco.__table__.insert(), {"id": 5, "especie": "Canina", "peso_kg": 8.0, "la_ao_min": 0.8, "la_ao_max": 1.6})
            connection.execute(Laudo.__table__.insert(), {"id": 91, "paciente_id": 99, "veterinario_id": 7, "tipo": "ecocardiograma", "titulo": "Documento preservado", "descricao": "Descrição persistida não deve mudar", "diagnostico": "Conclusão persistida", "status": "Rascunho"})
        self.saved_report = self.read_report()
        settings = {
            "AI_ECHO_COPILOT_ENABLED": True, "AI_PROVIDER": "openai",
            "OPENAI_API_KEY": "offline-mocked-credential", "AI_STRUCTURING_MODEL": "offline-model",
            "AI_ECHO_COPILOT_MIN_INTERVAL_SECONDS": 45, "AI_ECHO_COPILOT_DAILY_LIMIT": 100,
            "AI_ECHO_PROVIDER_TIMEOUT_SECONDS": 30,
        }
        for key, value in settings.items():
            self.stack.enter_context(patch.object(review.settings, key, value))
        self.generate = self.stack.enter_context(patch.object(review, "generate_review", return_value=(output_with(finding_data()), {"model": "offline-model", "input_tokens": 10, "output_tokens": 20})))
        self.search = self.stack.enter_context(patch.object(review, "search_literature"))
        self.user = make_user()
        self.now = datetime(2026, 10, 2, 12, 0, 0, tzinfo=timezone.utc)
        clock = self.stack.enter_context(patch.object(review, "datetime", wraps=datetime))
        clock.now.return_value = self.now
        app = FastAPI()
        app.include_router(ai_echo.router, prefix="/api/v1/ai/echo-sessions")

        def override_db():
            with self.session_factory() as db:
                yield db

        app.dependency_overrides[get_db] = override_db
        app.dependency_overrides[get_current_user] = lambda: self.user
        self.client = self.stack.enter_context(TestClient(app))

    def read_report(self):
        with self.engine.connect() as connection:
            return dict(connection.execute(select(Laudo.__table__)).mappings().one())

    def events(self):
        with self.engine.connect() as connection:
            return list(connection.execute(select(AuditoriaEvento.__table__)).mappings())

    def insert_event(self, *, minutes_ago=5, status="completed", user_id=7):
        with self.session_factory() as db:
            db.add(AuditoriaEvento(usuario_id=user_id, modulo="ai_echo", entidade="revisao_clinica", entidade_id="older-review", acao=review.REVIEW_ACTION, detalhes_json=json.dumps({"status": status}), created_at=self.now.replace(tzinfo=None) - timedelta(minutes=minutes_ago)))
            db.commit()

    def test_admin_snapshot_review_requires_no_existing_report_and_preserves_saved_report(self):
        response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result["request_id"], "request_001")
        self.assertEqual(len(result["snapshot_hash"]), 64)
        self.assertTrue(result["findings"][0]["apply_allowed"])
        self.assertEqual(self.read_report(), self.saved_report)
        self.generate.assert_called_once()
        self.search.assert_not_called()
        self.assertEqual(self.generate.call_args.args[0]["reference_context"]["reference_id"], 5)

    def test_reference_lookup_receives_age_and_method_and_reports_missing_ranges(self):
        with patch.object(review, "load_echo_reference_context", return_value=None) as lookup:
            response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(lookup.call_args.kwargs["age"], "8 anos")
        self.assertEqual(lookup.call_args.kwargs["current_measurements"]["AE_Ao"], "1.8")
        self.assertTrue(any("Nenhuma faixa publicada" in item for item in response.json()["limitations"]))

    def test_feature_is_disabled_by_default(self):
        from app.core.config import Settings
        self.assertIs(Settings.model_fields["AI_ECHO_COPILOT_ENABLED"].default, False)

    def test_config_is_admin_and_feature_gated(self):
        self.assertTrue(self.client.get(REVIEW_URL + "/config").json()["enabled"])
        self.user = make_user(admin=False)
        self.assertFalse(self.client.get(REVIEW_URL + "/config").json()["enabled"])
        self.user = make_user()
        with patch.object(review.settings, "AI_ECHO_COPILOT_ENABLED", False):
            self.assertFalse(self.client.get(REVIEW_URL + "/config").json()["enabled"])
        self.generate.assert_not_called()

    def test_non_admin_disabled_or_unconfigured_do_not_reserve_or_call_provider(self):
        self.user = make_user(admin=False)
        self.assertEqual(self.client.post(REVIEW_URL, json=request_data()).status_code, 403)
        self.user = make_user()
        for key, value, status in [("AI_ECHO_COPILOT_ENABLED", False, 404), ("OPENAI_API_KEY", "", 503), ("AI_PROVIDER", "unsupported", 503)]:
            with self.subTest(key=key), patch.object(review.settings, key, value):
                self.assertEqual(self.client.post(REVIEW_URL, json=request_data()).status_code, status)
        self.generate.assert_not_called()
        self.search.assert_not_called()
        self.assertEqual(self.events(), [])
        self.assertEqual(self.read_report(), self.saved_report)

    def test_invalid_species_empty_report_and_unknown_keys_never_call_provider(self):
        invalid = [
            request_data(exam_context={"species": "Equina", "weight_kg": 8}),
            request_data(exam_context={"species": None, "weight_kg": 8}),
            request_data(exam_context={"species": "Canina", "weight_kg": "Infinity"}),
            request_data(current_fields={}, current_measurements={}, report_context={}),
            request_data(paciente_id=99),
        ]
        for payload in invalid:
            with self.subTest(payload=payload):
                response = self.client.post(REVIEW_URL, json=payload)
                self.assertEqual(response.status_code, 422, response.text)
        self.generate.assert_not_called()
        self.search.assert_not_called()
        self.assertEqual(self.events(), [])

    def test_user_missing_in_database_cannot_reserve_budget(self):
        self.user = make_user(identifier=999)
        response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 403)
        self.generate.assert_not_called()
        self.assertEqual(self.events(), [])

    def test_interval_limit_is_persisted_and_reused_between_requests(self):
        first = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(first.status_code, 200)
        second = self.client.post(REVIEW_URL, json=request_data(request_id="request_002"))
        self.assertEqual(second.status_code, 429)
        self.assertGreater(int(second.headers["Retry-After"]), 0)
        self.assertEqual(len(self.events()), 1)
        self.generate.assert_called_once()

    def test_daily_quota_blocks_even_after_interval(self):
        self.insert_event(minutes_ago=5)
        with patch.object(review.settings, "AI_ECHO_COPILOT_DAILY_LIMIT", 1):
            response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 429)
        self.assertIn("diário", response.json()["detail"])
        self.generate.assert_not_called()
        self.assertEqual(len(self.events()), 1)

    def test_pending_request_extends_minimum_interval(self):
        self.insert_event(minutes_ago=1, status="pending")
        with patch.object(review.settings, "AI_ECHO_PROVIDER_TIMEOUT_SECONDS", 120):
            response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 429)
        self.assertGreater(int(response.headers["Retry-After"]), 45)
        self.generate.assert_not_called()

    def test_other_users_events_do_not_consume_current_users_budget(self):
        self.insert_event(minutes_ago=0, user_id=8)
        with patch.object(review.settings, "AI_ECHO_COPILOT_DAILY_LIMIT", 1):
            response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 200, response.text)
        self.generate.assert_called_once()

    def test_previous_days_events_do_not_consume_todays_quota(self):
        self.insert_event(minutes_ago=24 * 60)
        with patch.object(review.settings, "AI_ECHO_COPILOT_DAILY_LIMIT", 1):
            response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 200, response.text)
        self.generate.assert_called_once()

    def test_critical_integrity_findings_block_all_applicable_text(self):
        response = self.client.post(REVIEW_URL, json=request_data(current_measurements={"DeltaD_FS": "101"}))
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result["findings"][0]["severity"], "critical")
        self.assertTrue(any(item["kind"] == "phrase" for item in result["findings"]))
        self.assertTrue(all(not item["apply_allowed"] for item in result["findings"]))
        self.assertTrue(any("integridade" in item for item in result["limitations"]))
        self.assertEqual(self.read_report(), self.saved_report)

    def test_provider_error_is_safe_audited_and_does_not_change_report(self):
        self.generate.side_effect = RuntimeError("sk-private-key https://private.example/medical Maria Teste")
        response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 503)
        self.assertIn("laudo não foi alterado", response.json()["detail"])
        details = json.loads(self.events()[0]["detalhes_json"])
        self.assertEqual(details["status"], "failed")
        encoded = response.text + json.dumps(details)
        for sensitive in ("sk-private-key", "private.example", "Maria Teste"):
            self.assertNotIn(sensitive, encoded)
        self.assertEqual(self.read_report(), self.saved_report)
        retry = self.client.post(REVIEW_URL, json=request_data(request_id="retry_after_failure"))
        self.assertEqual(retry.status_code, 429)
        self.generate.assert_called_once()

    def test_model_summary_cannot_bypass_rejected_clinical_findings(self):
        self.generate.return_value = (output_with(finding_data(source_ids=["invented-paper"]), summary="Exame normal, ausência de cardiopatia."), {"model": "offline-model"})
        response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result["findings"], [])
        self.assertNotIn("Exame normal", response.text)
        self.assertNotIn("ausência de cardiopatia", response.text)
        self.assertTrue(result["limitations"])
        self.assertEqual(self.read_report(), self.saved_report)

    def test_audit_stores_only_technical_provenance(self):
        response = self.client.post(REVIEW_URL, json=request_data())
        self.assertEqual(response.status_code, 200)
        events = self.events()
        self.assertEqual(len(events), 1)
        event = events[0]
        self.assertIsNone(event["usuario_nome"])
        self.assertIsNone(event["usuario_email"])
        details = json.loads(event["detalhes_json"])
        self.assertEqual(details["status"], "completed")
        self.assertTrue(details["source_ids"])
        self.assertEqual(details["findings_count"], 1)
        self.assertEqual(details["input_tokens"], 10)
        for forbidden in ("snapshot", "current_fields", "measurements", "summary", "clinical_history", "output", "suggested_text"):
            self.assertNotIn(forbidden, details)
        encoded = json.dumps(details, ensure_ascii=False)
        for clinical_text in ("Átrio", "Sopro", "Poodle", "dispneia", "1.8"):
            self.assertNotIn(clinical_text, encoded)

    def test_external_search_is_opt_in_species_scoped_and_failure_keeps_review(self):
        self.search.return_value = {"status": "unavailable", "message": "Busca externa indisponível.", "searched_at": None, "sources": []}
        self.generate.return_value = (output_with(), {"model": "offline-model"})
        response = self.client.post(REVIEW_URL, json=request_data(exam_context={"species": "feline", "weight_kg": 4}, search_literature=True))
        self.assertEqual(response.status_code, 200, response.text)
        self.search.assert_called_once_with("Felina", ["cardiomyopathy", "echocardiography"])
        result = response.json()
        self.assertEqual(result["literature"]["status"], "unavailable")
        self.assertTrue(all(source["species"] == ["Felina"] for source in result["sources"]))
        self.assertTrue(any("Nenhuma faixa publicada" in limitation for limitation in result["limitations"]))
        self.assertEqual(self.read_report(), self.saved_report)


if __name__ == "__main__":
    unittest.main()
