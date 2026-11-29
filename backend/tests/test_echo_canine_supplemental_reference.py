import sys
import unittest
from copy import deepcopy
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.utils.echo_canine_supplemental_reference import CANINE_PULMONARY_FLOW_METHOD, canine_supplemental_references

MEASUREMENTS = {"DIVEd": "33", "DIVEd_normalizado": "1.68", "VE_tecnica_relatorio": "modo_m", "Vmax_pulmonar": "0.9", "Vmax_aorta": "1.2", "Pulmonar_fluxo_metodo": CANINE_PULMONARY_FLOW_METHOD}


def resolve(changes=None, age="4 anos", weight_kg=10, species="Canina"):
    return canine_supplemental_references({**MEASUREMENTS, **(changes or {})}, species, age=age, weight_kg=weight_kg)


class CanineSupplementalReferenceTest(unittest.TestCase):
    def test_statistical_types_and_no_mutation(self):
        before = deepcopy(MEASUREMENTS)
        refs = canine_supplemental_references(MEASUREMENTS, "Canina", age="4 anos", weight_kg=10)
        self.assertEqual(MEASUREMENTS, before)
        self.assertEqual((refs["DIVEd_normalizado"]["min"], refs["DIVEd_normalizado"]["max"]), (1.27, 1.85))
        self.assertEqual(refs["DIVEd_normalizado"]["statistic"], "prediction_interval_95")
        pulmonary = refs["Vmax_pulmonar"]
        self.assertEqual((pulmonary["text"], pulmonary["kind"], pulmonary["statistic"]), ("0,95 ± 0,18 m/s", "descriptive", "mean_sd"))
        self.assertNotIn("min", pulmonary)
        self.assertNotIn("max", pulmonary)
        self.assertEqual(refs["Vmax_aorta"]["kind"], "unconfirmed")
        self.assertEqual(refs["Vmax_aorta"]["bibliography"], "")
        self.assertIn("inconsistentes", refs["Vmax_aorta"]["note"])

    def test_population_and_species(self):
        for species in ("Felina", "Dogfish", "Caniformia", ""):
            self.assertEqual(resolve(species=species), {})
        for species in ("Dog", "cães", "canino"):
            self.assertEqual(resolve(species=species), resolve())
        for age in (None, "", "3 meses", "1–2 anos", "−4 anos", "4 anos 1 ano", "2022"):
            with self.subTest(age=age):
                refs = resolve(age=age)
                for key in ("DIVEd_normalizado", "Vmax_pulmonar"):
                    self.assertEqual(refs[key]["kind"], "unconfirmed")
                    self.assertEqual(refs[key]["bibliography"], "")
        for age in ("1.99 anos", "7.01 anos", "15 anos"):
            self.assertEqual(resolve(age=age)["Vmax_pulmonar"]["kind"], "unconfirmed")
        for age in ("2 anos", "7 anos"):
            self.assertEqual(resolve(age=age)["Vmax_pulmonar"]["kind"], "descriptive")
        for weight in (4.39, 33.31, 0, float("inf"), None, True, "0x10"):
            self.assertEqual(resolve(weight_kg=weight)["Vmax_pulmonar"]["kind"], "unconfirmed")
        for weight in (4.4, 33.3):
            self.assertEqual(resolve(weight_kg=weight)["Vmax_pulmonar"]["kind"], "descriptive")

    def test_methods_and_current_formula(self):
        for method in ("", "cw", "pw_direita", "outro"):
            self.assertEqual(resolve({"Pulmonar_fluxo_metodo": method})["Vmax_pulmonar"]["kind"], "unconfirmed")
        for change in ({"VE_tecnica_relatorio": "2d"}, {"DIVEd_normalizado": "1.85"}, {"DIVEd": "3.3"}, {"DIVEd": "0"}, {"DIVEd": ""}, {"DIVEd": "0x21"}):
            self.assertEqual(resolve(change)["DIVEd_normalizado"]["kind"], "unconfirmed")
        self.assertEqual(resolve({"unidade_confirmada_DIVEd": "cm"})["DIVEd_normalizado"]["kind"], "reference_interval")
        self.assertEqual(resolve({"DIVEd": "33,0", "DIVEd_normalizado": "1,68"})["DIVEd_normalizado"]["kind"], "reference_interval")
        self.assertEqual(canine_supplemental_references(MEASUREMENTS, "Canina")["DIVEd_normalizado"]["kind"], "unconfirmed")
        for weight in (2.2, 95):
            index = f"{33 / 10 / weight ** 0.294:.2f}"
            self.assertEqual(resolve({"DIVEd_normalizado": index}, weight_kg=weight)["DIVEd_normalizado"]["kind"], "reference_interval")
        for weight in (2.19, 95.01):
            self.assertEqual(resolve(weight_kg=weight)["DIVEd_normalizado"]["kind"], "unconfirmed")

    def test_invalid_numbers_and_missing_index(self):
        for value in ("0x10", "Infinity", "NaN", "-1", "1e2", "true", True, None):
            measured = {key: value for key in ("DIVEd_normalizado", "Vmax_pulmonar", "Vmax_aorta")}
            self.assertEqual(canine_supplemental_references(measured, "Canina", age="4 anos", weight_kg=10), {})
        self.assertEqual(canine_supplemental_references({"DIVEd": "33", "VE_tecnica_relatorio": "modo_m"}, "Canina", age="4 anos", weight_kg=10), {})


if __name__ == "__main__":
    unittest.main()
