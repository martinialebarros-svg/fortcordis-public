import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services import ai_echo_evidence as evidence


def publication(identifier="12345678", **overrides):
    return {
        "id": identifier,
        "source": "MED",
        "pmid": identifier,
        "title": "Echocardiographic assessment in dogs",
        "pubYear": "2026",
        "doi": "10.1111/example.1",
        "abstractText": "<h4>Methods</h4><p>Observational study in dogs.</p>",
        "pubTypeList": {"pubType": ["Journal Article", "Observational Study"]},
        **overrides,
    }


def api_response(records, status=200):
    return httpx.Response(status, request=httpx.Request("GET", evidence._EUROPE_PMC_SEARCH_URL), json={"resultList": {"result": records}})


class AIEchoEvidenceTest(unittest.TestCase):
    def setUp(self):
        with evidence._CACHE_LOCK:
            evidence._CACHE.clear()

    def test_curated_species_and_source_provenance(self):
        dogs = evidence.curated_sources(" cão ")
        cats = evidence.curated_sources("feline")
        self.assertEqual({source["source_id"] for source in dogs}, {"acvim-mmvd-2019", "acvim-canine-ph-2020", "epic-mmvd-2016"})
        self.assertEqual({source["source_id"] for source in cats}, {"acvim-feline-cardiomyopathy-2020", "feline-wall-methods-2026"})
        for species, sources in [("Canina", dogs), ("Felina", cats)]:
            for source in sources:
                self.assertEqual(source["species"], [species])
                self.assertEqual(source["origin"], "curated")
                self.assertTrue(source["limitations"])
                self.assertTrue(source["summary"])
                self.assertTrue(source["doi"])
                self.assertTrue(set(source["topics"]) <= set(evidence._TOPIC_TERMS))
        self.assertTrue(evidence.EVIDENCE_CATALOG_VERSION)
        self.assertEqual(evidence.curated_sources(None), [])
        self.assertEqual(evidence.curated_sources("equino"), [])
        self.assertEqual(evidence.curated_sources("canina OR humans"), [])
        dogs[0]["species"].append("Felina")
        self.assertEqual(evidence.curated_sources("Canina")[0]["species"], ["Canina"])

    @patch.object(evidence.httpx, "get")
    def test_only_fixed_terms_leave_backend(self, get):
        get.return_value = api_response([publication()])
        result = evidence.search_literature("Cão", ["mmvd", "echocardiography"])
        self.assertEqual(result["status"], "available")
        get.assert_called_once()
        self.assertEqual(get.call_args.args, (evidence._EUROPE_PMC_SEARCH_URL,))
        options = get.call_args.kwargs
        self.assertEqual(options["timeout"], 10.0)
        self.assertFalse(options["follow_redirects"])
        self.assertEqual(options["params"]["pageSize"], 20)
        self.assertEqual(options["params"]["resultType"], "core")
        self.assertIn("SRC:MED", options["params"]["query"])
        self.assertIn("TITLE_ABS:canine", options["params"]["query"])
        self.assertNotIn("Cão", options["params"]["query"])
        source = result["sources"][0]
        self.assertEqual(source["origin"], "external")
        self.assertEqual(source["url"], "https://pubmed.ncbi.nlm.nih.gov/12345678/")
        self.assertEqual(source["summary"], "Methods Observational study in dogs.")
        self.assertIn("não validados", source["limitations"])
        self.assertNotIn("força alta", source["study_type"])
        self.assertEqual(source["topics"], ["echocardiography"])

    @patch.object(evidence.httpx, "get")
    def test_unknown_species_or_free_text_never_reaches_network(self, get):
        for species, topics in [("Canina", ["patient Maria CPF 123"]), ("Canina", ["mmvd", "secret"]), ("Canina", []), ("Canina", "mmvd"), ("Canina", [None]), ("equino", ["echocardiography"]), ("Felina OR Human", ["cardiomyopathy"])]:
            with self.subTest(species=species, topics=topics):
                result = evidence.search_literature(species, topics)
                self.assertEqual(result["status"], "no_results")
                self.assertEqual(result["sources"], [])
        get.assert_not_called()

    @patch.object(evidence.httpx, "get")
    def test_rejects_wrong_source_species_missing_or_conflicting_ids(self, get):
        get.return_value = api_response([
            publication(source="PPR"),
            publication(identifier=""),
            publication(identifier="../../bad"),
            publication(pmid="999"),
            publication(title="Echocardiography in cats", abstractText="Feline measurements"),
        ])
        result = evidence.search_literature("Canina", ["echocardiography"])
        self.assertEqual(result["status"], "no_results")
        self.assertEqual(result["sources"], [])

    @patch.object(evidence.httpx, "get")
    def test_limits_records_abstracts_and_deduplicates(self, get):
        get.return_value = api_response([publication(str(100 + index), abstractText="Dogs. " + "a" * 3000) for index in range(10)])
        result = evidence.search_literature("Canina", ["echocardiography"])
        self.assertEqual(len(result["sources"]), 5)
        self.assertTrue(all(len(source["summary"]) <= 1500 for source in result["sources"]))
        get.return_value = api_response([publication(), publication()])
        deduplicated = evidence.search_literature("Canina", ["mmvd"])
        self.assertEqual(len(deduplicated["sources"]), 1)

    @patch.object(evidence.httpx, "get")
    def test_prioritizes_publication_types_within_one_page_without_certainty_grade(self, get):
        records = [publication(str(100 + index), pubTypeList={"pubType": ["Case Reports", "Journal Article"]}) for index in range(15)]
        records.extend([
            publication("201", pubTypeList={"pubType": ["Journal Article", "Randomized Controlled Trial"]}),
            publication("202", pubTypeList={"pubType": ["Systematic Review"]}),
            publication("203", pubTypeList={"pubType": ["Practice Guideline"]}),
            publication("204", pubTypeList={"pubType": ["Consensus Development Conference, NIH"]}),
            publication("205", pubTypeList={"pubType": ["Meta-Analysis"]}),
            publication("206", pubTypeList={"pubType": ["Guideline"]}),
        ])
        get.return_value = api_response(records)
        result = evidence.search_literature("Canina", ["echocardiography"])
        self.assertEqual([source["pmid"] for source in result["sources"]], ["203", "204", "202", "205", "201"])
        self.assertNotIn("206", [source["pmid"] for source in result["sources"]])
        self.assertIn("não mede certeza", result["message"])
        self.assertIn("revisão exaustiva", result["message"])
        self.assertTrue(all("evidence_level" not in source for source in result["sources"]))
        get.assert_called_once()

    @patch.object(evidence.httpx, "get")
    def test_other_controlled_studies_precede_cases_without_hiding_available_fallback(self, get):
        get.return_value = api_response([
            publication("1", pubTypeList={"pubType": ["Case Reports"]}),
            publication("2", pubTypeList={"pubType": ["Journal Article"]}),
            publication("3", pubTypeList={"pubType": ["Controlled Clinical Trial"]}),
            publication("4", pubTypeList={"pubType": ["Guideline", "Retracted Publication"]}),
        ])
        result = evidence.search_literature("Canina", ["mmvd"])
        self.assertEqual([source["pmid"] for source in result["sources"]], ["3", "2", "1"])
        get.assert_called_once()

    @patch.object(evidence.httpx, "get")
    def test_external_topics_follow_content_and_can_be_unknown(self, get):
        get.return_value = api_response([
            publication("1", title="Pulmonary hypertension in dogs", abstractText="Echocardiographic findings in dogs."),
            publication("2", title="Cardiomyopathies in dogs", abstractText="Study of canine ventricular function."),
            publication("3", title="Myxomatous mitral valve disease in dogs", abstractText="Study of dogs with MMVD."),
            publication("4", title="Cardiac findings in dogs", abstractText="Description in dogs."),
        ])
        result = evidence.search_literature("Canina", list(evidence._TOPIC_TERMS))
        by_id = {source["pmid"]: source["topics"] for source in result["sources"]}
        self.assertEqual(by_id["1"], ["pulmonary_hypertension", "echocardiography"])
        self.assertEqual(by_id["2"], ["cardiomyopathy"])
        self.assertEqual(by_id["3"], ["mmvd"])
        self.assertEqual(by_id["4"], [])

    @patch.object(evidence.httpx, "get")
    def test_feline_query_and_species_do_not_reuse_canine_cache(self, get):
        get.return_value = api_response([publication()])
        self.assertEqual(evidence.search_literature("Canina", ["echocardiography"])["status"], "available")
        get.return_value = api_response([publication("222", title="Echocardiography in cats", abstractText="Study in cats.")])
        feline = evidence.search_literature("Felina", ["echocardiography"])
        self.assertEqual(get.call_count, 2)
        self.assertIn("TITLE_ABS:feline", get.call_args.kwargs["params"]["query"])
        self.assertNotIn("TITLE_ABS:canine", get.call_args.kwargs["params"]["query"])
        self.assertEqual(feline["sources"][0]["species"], ["Felina"])

    @patch.object(evidence.httpx, "get")
    def test_failure_is_explicit_preserves_curated_and_does_not_cache(self, get):
        curated_before = evidence.curated_sources("Canina")
        for failure in [httpx.TimeoutException("private detail"), httpx.ConnectError("private detail")]:
            get.side_effect = failure
            result = evidence.search_literature("Canina", ["mmvd"])
            self.assertEqual(result["status"], "unavailable")
            self.assertEqual(result["sources"], [])
            self.assertNotIn("private detail", result["message"])
        get.side_effect = None
        get.return_value = api_response([publication()])
        self.assertEqual(evidence.search_literature("Canina", ["mmvd"])["status"], "available")
        self.assertEqual(get.call_count, 3)
        self.assertEqual(curated_before, evidence.curated_sources("Canina"))

    @patch.object(evidence.httpx, "get")
    def test_http_and_invalid_payload_fail_without_exception(self, get):
        for response in [api_response([], status=503), api_response([], status=302), httpx.Response(200, request=httpx.Request("GET", evidence._EUROPE_PMC_SEARCH_URL), json={"resultList": {}}), httpx.Response(200, request=httpx.Request("GET", evidence._EUROPE_PMC_SEARCH_URL), text="not json")]:
            get.return_value = response
            result = evidence.search_literature("Canina", ["mmvd"])
            self.assertEqual(result["status"], "unavailable")

    @patch.object(evidence.httpx, "get")
    def test_cache_canonicalizes_topics_isolates_copies_and_expires(self, get):
        get.return_value = api_response([publication()])
        with patch.object(evidence, "monotonic", return_value=100):
            first = evidence.search_literature("dog", ["mmvd", "echocardiography"])
            first["sources"][0]["title"] = "Changed by caller"
            cached = evidence.search_literature("Canina", ["echocardiography", "mmvd", "mmvd"])
            self.assertNotEqual(cached["sources"][0]["title"], "Changed by caller")
            self.assertEqual(get.call_count, 1)
        with patch.object(evidence, "monotonic", return_value=100 + evidence._CACHE_TTL_SECONDS):
            evidence.search_literature("Canina", ["mmvd", "echocardiography"])
            self.assertEqual(get.call_count, 2)

    @patch.object(evidence.httpx, "get")
    def test_cache_bound_and_no_results_cache(self, get):
        get.return_value = api_response([])
        with patch.object(evidence, "_CACHE_MAX_ENTRIES", 2):
            for topic in ["mmvd", "cardiomyopathy", "echocardiography"]:
                evidence.search_literature("Canina", [topic])
            self.assertEqual(len(evidence._CACHE), 2)
            self.assertNotIn(("Canina", ("mmvd",)), evidence._CACHE)
            evidence.search_literature("Canina", ["echocardiography"])
            self.assertEqual(get.call_count, 3)

    @patch.object(evidence.httpx, "get")
    def test_missing_metadata_retracted_records_and_arbitrary_urls(self, get):
        get.return_value = api_response([
            publication("1", title=""),
            publication("2", pubTypeList={"pubType": ["Retracted Publication"]}),
            publication("3", doi="javascript:alert(1)", fullTextUrlList={"fullTextUrl": [{"url": "http://localhost/secrets"}]}, pubYear="invalid", abstractText="", pubTypeList=None),
        ])
        result = evidence.search_literature("Canina", ["echocardiography"])
        self.assertEqual(len(result["sources"]), 1)
        source = result["sources"][0]
        self.assertEqual(source["url"], "https://pubmed.ncbi.nlm.nih.gov/3/")
        self.assertIsNone(source["doi"])
        self.assertIsNone(source["year"])
        self.assertIn("Resumo não disponibilizado", source["summary"])
        self.assertNotIn("localhost", str(source))
        get.assert_called_once()


if __name__ == "__main__":
    unittest.main()
