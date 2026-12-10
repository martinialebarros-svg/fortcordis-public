"""Approximate adult (Häggström 2016) limits for 4–11-month cats; synthetic data."""
import math
import os
import re
import sys
import unittest
from copy import deepcopy
from io import BytesIO
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "juvenile-approx-echo-synthetic-tests-1234567890")

from pypdf import PdfReader
from app.services.echo_reference_resolver import RANGE_PREFIXES, resolve_echo_reference, select_echo_reference
from app.utils.echo_feline_pediatric_reference import (
    APPROX_KIND, APPROX_STATISTIC, feline_pediatric_reference, is_juvenile_approximation_age,
)
from app.utils.pdf_laudo import aplicar_referencia_eco, gerar_pdf_laudo_eco

METHODS = {"VE_tecnica_relatorio": "modo_m", "AE_Ao_metodo": "2d_eixo_curto_diastole_inicial"}
# Independent transcription of Häggström et al. 2016, corrected Table 3 (mm).
TABLE_3 = {
    2.0: {"SIVd": (2.5, 4.3), "DIVEd": (10.2, 16.0), "PLVEd": (2.4, 4.1), "SIVs": (3.7, 7.2),
          "DIVES": (4.6, 10.5), "PLVES": (3.9, 7.1), "DeltaD_FS": (28, 62),
          "Atrio_esquerdo": (6.3, 11.2), "Aorta": (6.0, 9.5), "AE_Ao": (.85, 1.40)},
    3.5: {"SIVd": (2.8, 4.9), "DIVEd": (11.9, 18.5), "PLVEd": (2.7, 4.7), "SIVs": (4.2, 8.2),
          "DIVES": (5.3, 12.2), "PLVES": (4.5, 8.2), "DeltaD_FS": (28, 62),
          "Atrio_esquerdo": (7.6, 13.4), "Aorta": (7.0, 11.1), "AE_Ao": (.87, 1.42)},
}


def resolved(age="7 meses", weight=3.0, methods=None):
    raw = {"especie": "Felina", "peso_kg": 3}
    for prefix in RANGE_PREFIXES:
        raw.update({f"{prefix}_min": 1, f"{prefix}_max": 90})
    return resolve_echo_reference(raw, peso_kg=weight, idade=age, medidas=METHODS if methods is None else methods)


def report(age="7 meses", weight=3.0, methods=None):
    measurements = {"DIVEd": "14", "DIVES": "7", "SIVd": "3.5", "SIVs": "6", "PLVEd": "3.5", "PLVES": "6",
                    "DeltaD_FS": "50", "Aorta": "8", "Atrio_esquerdo": "10", "AE_Ao": "1.25"}
    measurements.update(METHODS if methods is None else methods)
    return {"paciente": {"nome": "QA JUVENIL SINTETICO", "tutor": "QA", "especie": "Felina",
                         "peso": str(weight), "idade": age, "sexo": "Fêmea", "raca": "SRD", "data_exame": "2026-12-10"},
            "medidas": measurements, "conclusao": "TESTE SINTETICO. Sem finalidade clínica.", "clinica": "QA"}


def render(payload):
    original = deepcopy(payload)
    content = gerar_pdf_laudo_eco(payload)
    assert original == payload
    return re.sub(r"\s+", " ", " ".join(page.extract_text() for page in PdfReader(BytesIO(content)).pages))


class FelineJuvenileApproximationTest(unittest.TestCase):
    def test_tabulated_weights_match_the_source_table(self):
        for weight, table in TABLE_3.items():
            ranges = resolved(weight=weight)["pediatric_reference"]["ranges"]
            self.assertEqual(set(ranges), set(table))
            for key, bounds in table.items():
                self.assertEqual((ranges[key]["lower"], ranges[key]["upper"]), bounds, key)
                self.assertEqual(ranges[key]["status"], "descriptive")
                self.assertEqual(ranges[key]["statistic"], APPROX_STATISTIC)
                self.assertEqual(ranges[key]["doi"], "10.1111/jvim.14569")
        self.assertEqual(resolved(weight=3.5)["pediatric_reference"]["ranges"]["DIVEd"]["text"],
                         "11,90–18,50 mm (aproximação por adultos)")

    def test_intermediate_weight_interpolates_between_table_rows(self):
        ranges = resolved(weight=2.75)["pediatric_reference"]["ranges"]
        self.assertEqual((ranges["DIVEd"]["lower"], ranges["DIVEd"]["upper"]), (11.15, 17.4))
        self.assertEqual((ranges["AE_Ao"]["lower"], ranges["AE_Ao"]["upper"]), (.86, 1.42))

    def test_age_window_is_after_16_weeks_and_before_12_months(self):
        for age in ("17 semanas", "4 meses", "7 meses", "11 meses", "11 meses e 3 semanas", "300 dias"):
            self.assertEqual(resolved(age)["pediatric_reference"].get("kind"), APPROX_KIND, age)
        for age in ("16 semanas", "3 meses"):
            self.assertNotEqual(resolved(age)["pediatric_reference"].get("kind"), APPROX_KIND, age)
        for age in ("12 meses", "1 ano", "2 anos"):
            self.assertNotIn("pediatric_reference", resolved(age))
        for age in ("filhote", "0–11 meses (estimada pelo ano)", "4–8 meses", ""):
            reference = resolved(age).get("pediatric_reference") or {"ranges": {}}
            self.assertTrue(all(r["lower"] is None for r in reference["ranges"].values()), age)
        self.assertFalse(is_juvenile_approximation_age(None))
        self.assertFalse(is_juvenile_approximation_age(math.nan))

    def test_weight_outside_2_to_3_5_kg_or_invalid_gives_no_range(self):
        for weight in (1.99, 3.51, 5, 0, -1, None, math.nan, math.inf, "x", True):
            ranges = feline_pediatric_reference("7 meses", weight, METHODS)["ranges"]
            self.assertTrue(all(r["status"] == "unavailable" and r["lower"] is None and not r["text"]
                                for r in ranges.values()), weight)

    def test_method_must_match_and_pediatric_protocol_is_not_required(self):
        ranges = resolved(methods={"VE_tecnica_relatorio": "2d"})["pediatric_reference"]["ranges"]
        self.assertTrue(all(r["status"] == "requires_method" and r["lower"] is None for r in ranges.values()))
        ranges = resolved(methods={"VE_tecnica_relatorio": "modo_m"})["pediatric_reference"]["ranges"]
        self.assertEqual(ranges["DIVEd"]["status"], "descriptive")
        self.assertEqual(ranges["AE_Ao"]["status"], "requires_method")

    def test_approximation_never_enters_generic_comparison_bounds(self):
        result = resolved()
        for prefix in RANGE_PREFIXES:
            self.assertIsNone(result[f"{prefix}_min"])
            self.assertIsNone(result[f"{prefix}_max"])
        self.assertEqual(resolve_echo_reference(result), result)
        no_catalog = select_echo_reference([], species="Felina", peso_kg=3, idade="7 meses", medidas=METHODS)
        self.assertEqual(no_catalog["pediatric_reference"]["kind"], APPROX_KIND)
        params = aplicar_referencia_eco([{"chave": "DIVEd", "valor": 14}, {"chave": "AE_Ao", "valor": 1.25}], result)
        for param in params:
            self.assertIsNone(param["ref_min"])
            self.assertIsNone(param["ref_max"])
        self.assertEqual(params[0]["ref_text"], "Aprox. 11,40–17,80 mm*")

    def test_pdf_shows_marked_ranges_purebred_note_and_citation(self):
        text = render(report())
        self.assertIn("Aprox. 11,40–17,80 mm*", text)
        self.assertIn("Aprox. 0,86–1,42*", text)
        self.assertIn("adultos de raça pura", text)
        self.assertIn("apenas como aproximação", text)
        self.assertIn("10.1111/jvim.14569", text)
        self.assertNotIn("Gunther-Harrington", text)
        self.assertNotIn("não aplicada a paciente em crescimento", text)

    def test_pdf_without_eligible_weight_keeps_the_previous_behaviour(self):
        text = render(report(weight=1.8))
        self.assertNotIn("Aprox.", text)
        self.assertNotIn("apenas como aproximação", text)


if __name__ == "__main__":
    unittest.main()
