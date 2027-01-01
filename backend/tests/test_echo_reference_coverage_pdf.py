"""Synthetic end-to-end PDF coverage for source, population and unit gates.

Expected numbers are independently transcribed from the approved primary
tables and also asserted by frontend supplemental/pediatric tests.
"""
import os
import re
import sys
import unittest
from copy import deepcopy
from io import BytesIO
from pathlib import Path

from pypdf import PdfReader

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "reference-coverage-synthetic-tests-1234567890")

from app.utils.pdf_laudo import gerar_pdf_laudo_eco
from app.utils.echo_supplemental_reference import supplemental_references

ANNULAR = {"TAPSE": "9", "MAPSE": "5.8", "TAPSE_metodo": "felino_modo_m_anatomico_apical",
           "MAPSE_metodo": "felino_modo_m_anatomico_apical_lateral"}
ATRIAL = {"AE_diametro_max": "18", "AE_diametro_min": "13.5", "AE_funcao_metodo": "felino_2d_eixo_longo"}
PEDIATRIC = {"AE_diametro_max": "9", "Pediatria_protocolo": "gunther_harrington_2021_sem_sedacao",
             "AE_diametro_metodo": "2d_eixo_longo_fim_sistole"}


def report(measurements, species="Felina", age="5 anos", weight="4.3", breed="SRD"):
    return {"paciente": {"nome": "QA REFERENCIAS SINTETICAS", "tutor": "QA", "especie": species,
                         "idade": age, "peso": weight, "raca": breed, "sexo": "Fêmea", "data_exame": "2026-11-28"},
            "medidas": deepcopy(measurements), "qualitativa": {}, "clinica": "QA",
            "conclusao": "TESTE SINTETICO DE SOFTWARE. SEM FINALIDADE CLINICA."}


def pdf_text(payload):
    before = deepcopy(payload)
    content = gerar_pdf_laudo_eco(payload)
    assert payload == before, "PDF mutated the source report"
    return re.sub(r"\s+", " ", " ".join(page.extract_text() or "" for page in PdfReader(BytesIO(content)).pages))


class EchoReferenceCoveragePDFTest(unittest.TestCase):
    def test_annular_pdf_matches_the_source_descriptions_used_by_comparison(self):
        measurements = {**ANNULAR}
        for method, mean in (("felino_modo_m_anatomico_apical_lateral", "5,89 ± 0,65 mm"),
                             ("felino_modo_m_anatomico_apical_septal", "5,22 ± 0,59 mm")):
            measurements["MAPSE_metodo"] = method
            text = pdf_text(report(measurements))
            self.assertIn("9,02 ± 2,18 mm", text)
            self.assertIn(mean, text)
            self.assertIn("10.1111/jvim.14697", text)
            self.assertIn("não é intervalo individual", text)
            self.assertEqual(text.count("Spalla et al. (2017)"), 1)
            refs = supplemental_references(measurements, "Felina", age="5 anos", weight_kg=4.3)
            for ref in refs.values():
                self.assertIn(ref["text"], text)
                self.assertNotIn("min", ref)
                self.assertNotIn("max", ref)
            for wrong in ("8,27–9,77", "5,67–6,12", "5,02–5,43"):
                self.assertNotIn(wrong, text)

    def test_atrial_methods_keep_distinct_sd_and_do_not_cite_pimobendan(self):
        for method, expected in (("felino_modo_m_eixo_curto", "29,4 ± 4,5 %"),
                                 ("felino_2d_eixo_longo", "29,4 ± 5,5 %")):
            text = pdf_text(report({**ATRIAL, "AE_funcao_metodo": method}))
            self.assertIn("Fração de encurtamento do AE 25.00 % " + expected, text)
            self.assertIn("10.1016/j.jvc.2024.08.002", text)
            self.assertNotIn("Kochie", text)
            self.assertNotIn("28,2–30,6", text)
        for measurements in ({**ATRIAL, "AE_funcao_metodo": "outro"},
                             {**ATRIAL, "AE_diametro_min": "19"}):
            self.assertNotIn("Machado et al.", pdf_text(report(measurements)))

    def test_adult_feline_sources_require_current_patient_and_method(self):
        all_measured = {**ANNULAR, **ATRIAL}
        for age in (None, "", "3 meses", "filhote", "1–2 anos", "−5 anos"):
            with self.subTest(age=age):
                text = pdf_text(report(all_measured, age=age))
                self.assertNotIn("Spalla et al.", text)
                self.assertNotIn("Machado et al.", text)
        for weight in (None, "", "0", "-1", "NaN", "Infinity", "4_3", "4–5kg", "4abc", True):
            with self.subTest(weight=weight):
                text = pdf_text(report(all_measured, weight=weight))
                self.assertNotIn("Spalla et al.", text)
                self.assertNotIn("Machado et al.", text)
        for weight in ("3.69", "5.21"):
            text = pdf_text(report(all_measured, weight=weight))
            self.assertNotIn("Spalla et al.", text)
            self.assertIn("Machado et al.", text)
        for weight in ("4.3 kg", "4,3kg"):
            text = pdf_text(report(all_measured, weight=weight))
            self.assertIn("Spalla et al.", text)
            self.assertIn("Machado et al.", text)
        text = pdf_text(report({"TAPSE": "9", "MAPSE": "5", "Fracao_encurtamento_AE": "25"}))
        self.assertNotIn("Spalla et al.", text)
        self.assertNotIn("Machado et al.", text)

    def test_pediatric_lad_has_own_interval_and_no_adult_source(self):
        for technique in ("modo_m", "2d"):
            text = pdf_text(report({**PEDIATRIC, "VE_tecnica_relatorio": technique}, age="3 meses", weight="1.3"))
            self.assertIn("AE - diâmetro máximo 9.00 mm 6,50–11,40 mm*", text)
            self.assertIn("10.1177/1098612X20946461", text)
            self.assertNotIn("Spalla", text)
            self.assertNotIn("Machado", text)
            self.assertNotIn("Häggström", text)
        for age in ("5 semanas", "17 semanas", "1–2 meses"):
            text = pdf_text(report(PEDIATRIC, age=age, weight="1.3"))
            self.assertNotIn("6,50–11,40", text)
            self.assertNotIn("Gunther-Harrington", text)
        for method in ("", "outro", "2d_eixo_curto_diastole_inicial"):
            text = pdf_text(report({**PEDIATRIC, "AE_diametro_metodo": method}, age="3 meses", weight="1.3"))
            self.assertNotIn("6,50–11,40", text)
            self.assertNotIn("Gunther-Harrington", text)

    def test_ambiguous_atrial_units_neither_derive_nor_apply_a_source(self):
        # The existing legacy-unit detector requires three small dimensions.
        measurements = {**ATRIAL, "AE_diametro_max": "1.8", "AE_diametro_min": "1.35", "Aorta": "1.2"}
        text = pdf_text(report(measurements))
        self.assertIn("unidade a confirmar", text)
        self.assertNotIn("Fração de encurtamento do AE", text)
        self.assertNotIn("Machado", text)
        confirmed = {**measurements, "unidade_confirmada_AE_diametro_max": "cm", "unidade_confirmada_AE_diametro_min": "cm"}
        text = pdf_text(report(confirmed))
        self.assertIn("AE - diâmetro máximo 18.00 mm", text)
        self.assertIn("Fração de encurtamento do AE 25.00 % 29,4 ± 5,5 %", text)
        kitten = {**PEDIATRIC, "AE_diametro_max": "0.9", "Aorta": "0.6", "Atrio_esquerdo": "0.8"}
        self.assertNotIn("Gunther-Harrington", pdf_text(report(kitten, age="3 meses", weight="1.3")))
        kitten["unidade_confirmada_AE_diametro_max"] = "cm"
        self.assertIn("6,50–11,40 mm*", pdf_text(report(kitten, age="3 meses", weight="1.3")))

    def test_aortic_root_catalog_range_never_migrates_to_pulmonary_level(self):
        payload = report({"Aorta": "18", "Ao_nivel_AP": "18", "AP": "17"}, species="Canina", weight="10")
        payload["referencia_eco"] = {"especie": "Canina", "peso_kg": 10, "ao_min": 10, "ao_max": 22}
        text = pdf_text(payload)
        self.assertIn("Aorta 18.00 mm 10.00 - 22.00 mm", text)
        self.assertIn("Ao (Aorta - nível AP) 18.00 mm --", text)

    def test_adult_lad_displays_median_iqr_only_and_never_minimum_diameter_bounds(self):
        measurements = {"AE_diametro_max": "15", "AE_diametro_min": "10", "AE_diametro_metodo": "2d_eixo_longo_fim_sistole"}
        text = pdf_text(report(measurements))
        self.assertIn("AE - diâmetro máximo 15.00 mm Mediana 14,8 mm (IIQ 13,6–15,6 mm)", text)
        self.assertIn("AE - diâmetro mínimo 10.00 mm --", text)
        self.assertIn("Mediana e intervalo interquartil", text)
        self.assertNotIn("13.60 - 15.60 mm", text)
        for age in (None, "8 meses", "3 meses"):
            self.assertNotIn("Mediana 14,8", pdf_text(report(measurements, age=age)))
        self.assertNotIn("Machado", pdf_text(report({**measurements, "AE_diametro_metodo": "outro"})))

    def test_malformed_source_diameters_cannot_unlock_atrial_comparators(self):
        for value in ("1_8", "18abc", "0x12", "1.8.0"):
            for unit in (None, "cm"):
                with self.subTest(value=value, unit=unit):
                    measurements = {**ATRIAL, "AE_diametro_max": value,
                                    "AE_diametro_metodo": "2d_eixo_longo_fim_sistole"}
                    if unit:
                        measurements.update({"unidade_confirmada_AE_diametro_max": unit,
                                             "unidade_confirmada_AE_diametro_min": unit})
                    text = pdf_text(report(measurements))
                    self.assertNotIn("Machado", text)
                    self.assertNotIn("29,4 ±", text)
                    self.assertNotIn("Mediana 14,8", text)

    def test_conflicting_atrial_techniques_leave_derived_fsae_without_comparator(self):
        measurements = {**ATRIAL, "AE_funcao_metodo": "felino_modo_m_eixo_curto",
                        "AE_diametro_metodo": "2d_eixo_longo_fim_sistole"}
        text = pdf_text(report(measurements))
        self.assertIn("Fração de encurtamento do AE 25.00 % —", text)
        self.assertNotIn("29,4 ±", text)
        self.assertIn("Mediana 14,8 mm", text)

    def test_cornell_index_and_pulmonary_flow_are_source_and_population_bound(self):
        measurements = {"DIVEd": "30", "VE_tecnica_relatorio": "modo_m", "Vmax_pulmonar": "0.9",
                        "Pulmonar_fluxo_metodo": "petrus2010_pw_esquerda_cranial", "Vmax_aorta": "1.1"}
        text = pdf_text(report(measurements, species="Canina", weight="10"))
        self.assertIn("IP95%: 1,27–1,85", text)
        self.assertIn("0,95 ± 0,18 m/s", text)
        self.assertIn("10.1111/j.1939-1676.2004.tb02551.x", text)
        self.assertIn("10.1590/S0100-736X2010000700013", text)
        self.assertIn("Vmax aorta 1.10 m/s —", text)
        self.assertNotIn("1,26 ± 0,13", text)
        for age, weight in (("3 meses", "10"), ("5 anos", "2"), (None, "10")):
            text = pdf_text(report(measurements, species="Canina", age=age, weight=weight))
            self.assertNotIn("IP95%: 1,27–1,85", text)
            self.assertNotIn("0,95 ± 0,18", text)
            self.assertNotIn("Petrus", text)
        for method in ("", "outro"):
            text = pdf_text(report({**measurements, "Pulmonar_fluxo_metodo": method}, species="Canina", weight="10"))
            self.assertNotIn("Petrus", text)
            self.assertIn("IP95%: 1,27–1,85", text)

    def test_canine_short_axis_diameter_and_teichholz_evidence(self):
        measurements = {"Aorta": "17", "Atrio_esquerdo": "2,6", "unidade_confirmada_Atrio_esquerdo": "cm",
                        "AE_Ao_metodo": "2d_eixo_curto_diastole_inicial_sueco",
                        "AE_diametro_metodo": "canino_2d_eixo_curto_treibert",
                        "VDF": "23", "VSF": "8", "VE_tecnica_relatorio": "modo_m",
                        "VE_volumes_metodo": "canino_teichholz_modo_m_serres"}
        text = pdf_text(report(measurements, species="Canina", weight="10", breed="Cavalier King Charles Spaniel"))
        self.assertIn("Átrio esquerdo 26.00 mm IP95%: 17–26 mm", text)
        self.assertIn("18,4 ± 2,5 mm (Cavalier King Charles Spaniel)", text)
        self.assertIn("80,4 ± 18,6 mL/m² (VDF indexado)", text)
        self.assertIn("23,4 ± 7,3 mL/m² (VSF indexado)", text)
        for doi in ("10.1016/j.jvc.2024.02.005", "10.1111/j.1740-8261.2002.tb01051.x", "10.1111/j.1939-1676.2008.0097.x"):
            self.assertIn(doi, text)
        juvenile = pdf_text(report(measurements, species="Canina", age="8 meses", weight="10"))
        self.assertNotIn("Treibert", juvenile)
        self.assertNotIn("Serres", juvenile)
        two_dimensional = pdf_text(report({**measurements, "VE_tecnica_relatorio": "2d",
                                           "VDF_2D": "21", "VSF_2D": "7"}, species="Canina", weight="10"))
        self.assertNotIn("Serres", two_dimensional)
        ambiguous = {**measurements, "Aorta": "1,7", "Atrio_esquerdo": "2,6", "DIVEd": "3,2",
                     "unidade_confirmada_Atrio_esquerdo": ""}
        text = pdf_text(report(ambiguous, species="Canina", weight="10"))
        self.assertNotIn("Treibert", text)
        self.assertNotIn("Cavalier King Charles Spaniels saudáveis", text)

    def test_pug_only_sources_use_distinct_method_and_population_gates(self):
        measurements = {
            "Aorta": "1,52", "unidade_confirmada_Aorta": "cm", "Aorta_metodo": "pug_aorta_sueco_nao_sedado",
            "VDF": "23", "VSF": "8", "VE_tecnica_relatorio": "modo_m",
            "AE_Ao_metodo": "2d_eixo_curto_diastole_inicial_sueco", "VE_volumes_metodo": "pug_teichholz_modo_m_papilares",
        }
        text = pdf_text(report(measurements, species="Canina", weight="8", breed="Pug"))
        self.assertIn("Aorta 15.20 mm IP95%: 11–19,2 mm (Pug)", text)
        self.assertIn("12,5–31,9 mL (Pug · consulta)", text)
        self.assertIn("2,8–14,9 mL (Pug · consulta)", text)
        self.assertIn("10.1186/s12917-022-03348-8", text)
        self.assertIn("10.5455/OVJ.2023.v13.i8.2", text)
        breed_mismatch = pdf_text(report(measurements, species="Canina", weight="8", breed="Pug mestiço"))
        self.assertNotIn("Wiegel", breed_mismatch)
        self.assertNotIn("Romito", breed_mismatch)
        self.assertNotIn("18,4 ± 2,5 mm", breed_mismatch)
        cavalier = pdf_text(report(measurements, species="Canina", weight="8", breed="Cavalier King Charles Spaniel"))
        self.assertIn("18,4 ± 2,5 mm (Cavalier King Charles Spaniel)", cavalier)
        outside_cavalier_weight = pdf_text(report(measurements, species="Canina", weight="12", breed="Cavalier King Charles Spaniel"))
        self.assertNotIn("18,4 ± 2,5 mm", outside_cavalier_weight)
        missing_aorta_method = pdf_text(report({**measurements, "Aorta_metodo": ""}, species="Canina", weight="8", breed="Pug"))
        self.assertNotIn("11–19,2 mm", missing_aorta_method)
        self.assertIn("12,5–31,9 mL", missing_aorta_method)
        outside_weight = pdf_text(report(measurements, species="Canina", weight="5.9", breed="Pug"))
        self.assertNotIn("11–19,2 mm", outside_weight)
        self.assertIn("12,5–31,9 mL", outside_weight)
        only_2d = {**measurements, "VE_tecnica_relatorio": "2d", "VDF_2D": "20", "VSF_2D": "9"}
        self.assertNotIn("Romito", pdf_text(report(only_2d, species="Canina", weight="8", breed="Pug")))


if __name__ == "__main__":
    unittest.main()
