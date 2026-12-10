"""Supplement 1 LAD uses its own long-axis/end-systolic acquisition gate."""
import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.utils.echo_feline_pediatric_reference import feline_pediatric_reference, PEDIATRIC_PROTOCOL

METHODS = {"Pediatria_protocolo": PEDIATRIC_PROTOCOL, "AE_diametro_metodo": "2d_eixo_longo_fim_sistole"}


def reference(age="3 meses", weight=1.3, methods=None):
    return feline_pediatric_reference(age, weight, METHODS if methods is None else methods)["ranges"]


class FelinePediatricLadTest(unittest.TestCase):
    def test_lad_published_reference_limits_not_observed_or_confidence_limits(self):
        ranges = reference()
        lad = ranges["AE_diametro_max"]
        self.assertAlmostEqual(lad["lower"], .65 * 10)
        self.assertAlmostEqual(lad["upper"], 1.14 * 10)
        self.assertEqual(lad["unit"], "mm")
        self.assertEqual(lad["status"], "descriptive")
        self.assertEqual(lad["statistic"], "published_cohort_reference_interval")
        self.assertEqual(lad["text"], "6,50–11,40 mm (coorte pediátrica)")
        self.assertNotIn("AE_diametro_min", ranges)
        self.assertIsNone(ranges["Atrio_esquerdo"]["lower"])

    def test_atrial_view_and_phase_gate_independent_of_lv_technique(self):
        for method in ("", "outro", "2d_eixo_curto_diastole_inicial"):
            lad = reference(methods={**METHODS, "AE_diametro_metodo": method})["AE_diametro_max"]
            self.assertEqual(lad["status"], "requires_method")
            self.assertIsNone(lad["lower"])
        self.assertIsNone(reference(methods={**METHODS, "Pediatria_protocolo": "outro"})["AE_diametro_max"]["lower"])
        for method in ("modo_m", "2d", ""):
            self.assertEqual(reference(methods={**METHODS, "VE_tecnica_relatorio": method})["AE_diametro_max"]["lower"], 6.5)

    def test_age_weight_and_protocol_remain_required(self):
        for age in ("6 semanas", "16 semanas"):
            self.assertEqual(reference(age)["AE_diametro_max"]["lower"], 6.5)
        for age in ("5 semanas", "17 semanas", "1–2 meses", "filhote", "2 anos"):
            # After 16 weeks the adult-approximation carrier has no LAD range.
            self.assertIsNone(reference(age).get("AE_diametro_max", {}).get("lower"))
        for weight in (0, -1, math.nan, math.inf, True):
            self.assertIsNone(reference(weight=weight)["AE_diametro_max"]["lower"])


if __name__ == "__main__":
    unittest.main()
