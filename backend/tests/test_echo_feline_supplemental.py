"""Source-transcribed healthy-control descriptions and patient/method gates."""
import math
import sys
import unittest
from copy import deepcopy
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.utils.echo_feline_supplemental_reference import feline_supplemental_references

MEASURED = {"TAPSE": "9", "MAPSE": "5", "Fracao_encurtamento_AE": "29",
            "TAPSE_metodo": "felino_modo_m_anatomico_apical",
            "MAPSE_metodo": "felino_modo_m_anatomico_apical_lateral",
            "AE_funcao_metodo": "felino_modo_m_eixo_curto"}


def references(measurements=None, species="Felina", age="5 anos", weight=4.3):
    return feline_supplemental_references(MEASURED if measurements is None else measurements,
                                         species, age=age, weight_kg=weight)


class FelineSupplementalReferenceTest(unittest.TestCase):
    def test_source_means_and_sd_are_never_reference_limits(self):
        result = references()
        expected = {"TAPSE": ("9,02 ± 2,18 mm", "10.1111/jvim.14697"),
                    "MAPSE": ("5,89 ± 0,65 mm", "10.1111/jvim.14697"),
                    "Fracao_encurtamento_AE": ("29,4 ± 4,5 %", "10.1016/j.jvc.2024.08.002")}
        for key, (text, doi) in expected.items():
            with self.subTest(key=key):
                self.assertEqual((result[key]["text"], result[key]["doi"]), (text, doi))
                self.assertEqual(result[key]["kind"], "descriptive")
                self.assertEqual(result[key]["statistic"], "mean_sd")
                self.assertNotIn("min", result[key])
                self.assertNotIn("max", result[key])
                self.assertIn("não é intervalo individual", result[key]["note"])
                self.assertIn("Sedação não especificada", result[key]["note"])

    def test_anatomic_site_and_atrial_method_are_independent(self):
        result = references({**MEASURED, "MAPSE_metodo": "felino_modo_m_anatomico_apical_septal",
                             "AE_funcao_metodo": "felino_2d_eixo_longo"})
        self.assertEqual(result["MAPSE"]["text"], "5,22 ± 0,59 mm")
        self.assertEqual(result["Fracao_encurtamento_AE"]["text"], "29,4 ± 5,5 %")
        for key, method in (("TAPSE", "TAPSE_metodo"), ("MAPSE", "MAPSE_metodo"),
                            ("Fracao_encurtamento_AE", "AE_funcao_metodo")):
            for value in (None, "", "outro"):
                ref = references({**MEASURED, method: value})[key]
                self.assertEqual((ref["kind"], ref["text"], ref["doi"], ref["bibliography"]),
                                 ("unconfirmed", "—", "", ""))

    def test_juvenile_or_unconfirmed_age_does_not_unlock_adult_data(self):
        for age in ("3 meses", "11 meses", "filhote", "adulto", "1–2 anos", "−5 anos", "5", None):
            with self.subTest(age=age):
                for ref in references(age=age).values():
                    self.assertEqual((ref["kind"], ref["text"], ref["source"]), ("unconfirmed", "—", ""))
        for age in ("12 meses", "16 anos"):
            self.assertEqual(references(age=age)["TAPSE"]["kind"], "descriptive")

    def test_spalla_author_weight_recommendation_not_machado_iqr(self):
        for weight in (3.7, 5.2):
            self.assertEqual(references(weight=weight)["TAPSE"]["kind"], "descriptive")
        for weight in (3.69, 5.21, 8):
            result = references(weight=weight)
            self.assertEqual(result["TAPSE"]["kind"], "unconfirmed")
            self.assertEqual(result["MAPSE"]["kind"], "unconfirmed")
            self.assertEqual(result["Fracao_encurtamento_AE"]["kind"], "descriptive")
        for weight in (0, -1, math.nan, math.inf, None, "4kg", "0x4", True):
            with self.subTest(weight=weight):
                self.assertTrue(all(ref["kind"] == "unconfirmed" for ref in references(weight=weight).values()))

    def test_invalid_values_never_become_numbers_and_input_is_preserved(self):
        original = deepcopy(MEASURED)
        self.assertEqual(references(species="Canina"), {})
        for value in ("", " ", "9mm", "9.0.1", "0x9", "NaN", "Infinity", "-1", "1e2", True, None):
            self.assertEqual(references({"TAPSE": value}), {}, value)
        self.assertEqual(references({**MEASURED, "TAPSE": "0"})["TAPSE"]["kind"], "descriptive")
        self.assertEqual(MEASURED, original)

    def test_adult_lad_median_iqr_does_not_overwrite_the_pediatric_interval(self):
        measurements = {"AE_diametro_max": "15", "AE_diametro_metodo": "2d_eixo_longo_fim_sistole"}
        ref = references(measurements)["AE_diametro_max"]
        self.assertEqual(ref["text"], "Mediana 14,8 mm (IIQ 13,6–15,6 mm)")
        self.assertEqual(ref["statistic"], "median_iqr")
        self.assertEqual(ref["kind"], "descriptive")
        self.assertNotIn("min", ref)
        self.assertNotIn("max", ref)
        self.assertIn("Mediana e intervalo interquartil", ref["note"])
        self.assertEqual(references({**measurements, "AE_diametro_metodo": "outro"})["AE_diametro_max"]["kind"], "unconfirmed")
        for age in ("3 meses", "8 meses", "1–2 meses", "filhote"):
            self.assertNotIn("AE_diametro_max", references(measurements, age=age))
        self.assertNotIn("AE_diametro_min", references({**measurements, "AE_diametro_min": "10"}))

    def test_conflicting_confirmations_do_not_compare_fsae_from_the_same_diameters(self):
        measurements = {**MEASURED, "AE_diametro_max": "18", "AE_diametro_min": "13.5",
                        "AE_diametro_metodo": "2d_eixo_longo_fim_sistole"}
        refs = references(measurements)
        self.assertEqual(refs["Fracao_encurtamento_AE"]["kind"], "unconfirmed")
        self.assertIn("em conflito", refs["Fracao_encurtamento_AE"]["note"])
        self.assertEqual(refs["AE_diametro_max"]["kind"], "descriptive")
        self.assertEqual(references({**measurements, "AE_funcao_metodo": "felino_2d_eixo_longo"})["Fracao_encurtamento_AE"]["text"], "29,4 ± 5,5 %")
        self.assertEqual(references({**measurements, "AE_diametro_min": ""})["Fracao_encurtamento_AE"]["text"], "29,4 ± 4,5 %")


if __name__ == "__main__":
    unittest.main()
