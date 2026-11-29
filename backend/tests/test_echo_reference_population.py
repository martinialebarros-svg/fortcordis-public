"""Study-specific age/weight guard parity and safe transitions."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.utils.echo_reference_population import parse_echo_age_months, reference_population_issue
from app.utils.echo_diastolic import diastolic_references
from app.services.echo_reference_resolver import resolve_echo_reference

MEASURED = {"Onda_E": ".7", "Onda_A": ".5", "E_A": "1.4", "TD": "65", "TRIV": "45", "e_doppler": ".1", "a_doppler": ".08", "E_E_linha": "7", "doppler_tecidual_relacao": "1.25"}
FELINE = {**MEASURED, "Diastolica_metodo": "felino_adulto_nao_sedado_pw_apical_clique_aortico", "Diastolica_ondas": "separadas", "TDI_metodo": "felino_pw_anel_lateral", "TDI_ondas": "separadas"}
CANINE = {**MEASURED, "Diastolica_metodo": "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo", "Diastolica_ondas": "separadas", "TDI_metodo": "canino_pw_anel_septal_choi", "TDI_ondas": "separadas"}


class ReferencePopulationTest(unittest.TestCase):
    def test_explicit_durations_only(self):
        for age, months in (("3 meses", 3), ("3m (estimada)", 3), ("1 ano e 2 meses", 14), ("6 semanas", 42 / 30.4375), ("30 dias", 30 / 30.4375)):
            self.assertAlmostEqual(parse_echo_age_months(age), months, places=12)
        for age in (None, "", "12", "filhote", "1–2 semanas", "1-2 anos", "−3 meses", "-3 meses", "1 mes 1 mes", "0–11 meses (estimada pelo ano)", "٣ meses"):
            with self.subTest(age=age):
                self.assertIsNone(parse_echo_age_months(age))
                self.assertIn("idade precisa", reference_population_issue(age=age, min_age_months=12))

    def test_strict_weights_and_boundaries(self):
        for weight in (None, True, 0, -1, float("inf"), "NaN", "0x4", "0b100", "4_3", "٤"):
            self.assertIn("peso positivo", reference_population_issue(weight_kg=weight, require_positive_weight=True))
        domain = dict(min_age_months=12, min_age_exclusive=True, min_weight_kg=2, max_weight_kg=6)
        self.assertIn("Idade fora", reference_population_issue(age="1 ano", weight_kg=4, **domain))
        for weight in (2, 6, "2,0", "6e0"):
            self.assertIsNone(reference_population_issue(age="1 ano 1 dia", weight_kg=weight, **domain))
        for weight in (1.99, 6.01):
            self.assertIn("Peso fora", reference_population_issue(age="2 anos", weight_kg=weight, **domain))

    def test_disatian_includes_kittens_but_adult_sources_do_not(self):
        refs = diastolic_references(FELINE, "Felina", age="3 meses", weight_kg=1.5)
        for key in ("Onda_E", "Onda_A", "E_A", "TRIV"):
            self.assertEqual(refs[key]["kind"], "descriptive")
        for key in ("TD", "e_doppler", "a_doppler", "E_E_linha"):
            self.assertEqual(refs[key]["kind"], "unconfirmed")
            self.assertEqual(refs[key]["doi"], "")
        for age in ("2 meses", "20 anos"):
            self.assertEqual(diastolic_references(FELINE, "Felina", age=age, weight_kg=4)["Onda_E"]["kind"], "unconfirmed")
        self.assertEqual(diastolic_references(FELINE, "Felina", age="19 anos", weight_kg=4)["Onda_E"]["kind"], "descriptive")

    def test_separate_lateral_and_septal_domains(self):
        for age, weight in (("1 ano", 4), ("2 anos", 1.9), ("2 anos", 6.1)):
            self.assertEqual(diastolic_references(FELINE, "Felina", age=age, weight_kg=weight)["e_doppler"]["kind"], "unconfirmed")
        self.assertEqual(diastolic_references(FELINE, "Felina", age="1 ano 1 dia", weight_kg=2)["e_doppler"]["kind"], "descriptive")
        septal = {**FELINE, "TDI_metodo": "felino_pw_anel_septal"}
        self.assertEqual(diastolic_references(septal, "Felina", age="3 anos", weight_kg=4)["e_doppler"]["kind"], "descriptive")
        self.assertEqual(diastolic_references(septal, "Felina", age="3 anos 1 dia", weight_kg=4)["e_doppler"]["kind"], "unconfirmed")

    def test_missing_and_outside_population_does_not_follow_saved_protocol(self):
        self.assertEqual(diastolic_references(FELINE, "Felina")["Onda_E"]["kind"], "unconfirmed")
        for age, weight in ((None, None), ("3 meses", 10), ("3 anos", 4.1), ("7 anos", 10)):
            refs = diastolic_references(CANINE, "Canina", age=age, weight_kg=weight)
            self.assertEqual(refs["TD"]["kind"], "unconfirmed")
            self.assertEqual(refs["Onda_E"]["kind"], "descriptive")
            self.assertEqual(refs["Onda_E"]["statistic"], "reference_interval_95")
            self.assertIn("Domínio etário dos controles não reconciliado", refs["Onda_E"]["note"])
            self.assertNotIn("min", refs["Onda_E"])
            self.assertNotIn("max", refs["Onda_E"])
        for age, weight in (("2 anos", 4.2), ("6 anos", 37.4)):
            self.assertEqual(diastolic_references(CANINE, "Canina", age=age, weight_kg=weight)["TD"]["kind"], "descriptive")

    def test_canine_catalog_blocks_unknown_or_juvenile_age_and_recomputes_fresh_adult(self):
        raw = {"especie": "Canina", "peso_kg": 10, "lvid_d_min": 20, "lvid_d_max": 40, "fs_min": 25, "fs_max": 45}
        for age in (None, "3 meses", "11 meses", "1–2 anos", "filhote"):
            result = resolve_echo_reference(raw, idade=age)
            self.assertIsNone(result["lvid_d_min"])
            self.assertIsNone(result["fs_min"])
            self.assertEqual(result["catalog_ranges"]["fs"], {"min": 25, "max": 45})
            self.assertEqual(result["range_metadata"]["fs"]["status"], "unavailable")
            self.assertNotIn("fs_source", result)
        self.assertEqual(raw["fs_min"], 25)
        adult = resolve_echo_reference(raw, idade="1 ano")
        self.assertEqual(adult["lvid_d_min"], 20)
        self.assertEqual(adult["range_metadata"]["fs"]["status"], "published")
        unknown = resolve_echo_reference(adult, idade=None)
        self.assertIsNone(unknown["fs_min"])
        restored = resolve_echo_reference(unknown, idade="3 anos")
        self.assertEqual(restored["fs_min"], adult["fs_min"])
        self.assertEqual(restored["catalog_ranges"], adult["catalog_ranges"])

    def test_choi_and_wess_endpoints_remain_separate(self):
        for age, weight in (("1 ano", 1.3), ("9,6 anos", 14)):
            self.assertEqual(diastolic_references(CANINE, "Canina", age=age, weight_kg=weight)["e_doppler"]["kind"], "descriptive")
        for age, weight in (("11 meses", 10), ("9,6 anos 1 dia", 10), ("3 anos", 14.1)):
            self.assertEqual(diastolic_references(CANINE, "Canina", age=age, weight_kg=weight)["e_doppler"]["kind"], "unconfirmed")
        basal = {**CANINE, "TDI_metodo": "canino_pw_basal_lateral_wess"}
        for age, weight in (("1 ano", 3), ("14 anos", 55)):
            self.assertEqual(diastolic_references(basal, "Canina", age=age, weight_kg=weight)["e_doppler"]["kind"], "descriptive")
        for age, weight in (("14 anos 1 dia", 10), ("3 anos", 2.9), ("3 anos", 55.1)):
            self.assertEqual(diastolic_references(basal, "Canina", age=age, weight_kg=weight)["e_doppler"]["kind"], "unconfirmed")

    def test_custom_doppler_and_feline_adult_ranges_are_withheld_without_age(self):
        for species in ("Canina", "Felina"):
            raw = {"especie": species, "peso_kg": 4, "mv_e_min": .7, "mv_e_max": 1.2,
                   "fs_min": 25, "fs_max": 45, "la_ao_min": .88, "la_ao_max": 1.5}
            result = resolve_echo_reference(raw, medidas={"AE_Ao_metodo": "2d_eixo_curto_diastole_inicial"})
            for prefix in ("mv_e", "fs", "la_ao"):
                self.assertIsNone(result[f"{prefix}_min"])
            self.assertEqual(result["catalog_ranges"]["mv_e"], {"min": .7, "max": 1.2})
            self.assertNotIn("clinical_threshold", result["range_metadata"]["la_ao"])

    def test_low_weight_fallback_cannot_restore_bounds_from_legacy_age_parser(self):
        for species in ("Canina", "Felina"):
            for age in ("adulto", "1–2 anos", "1–2 meses", "−3 anos"):
                with self.subTest(species=species, age=age):
                    result = resolve_echo_reference({"especie": species, "peso_kg": 2}, peso_kg=2, idade=age)
                    self.assertIsNone(result["lvid_d_min"])
                    self.assertIsNone(result["lvid_d_max"])
                    self.assertNotEqual(result["range_metadata"]["lvid_d"]["status"], "published")


if __name__ == "__main__":
    unittest.main()
