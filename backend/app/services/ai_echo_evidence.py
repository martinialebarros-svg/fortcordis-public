"""Versioned echo bibliography and optional, non-patient literature discovery.

Europe PMC's documented search endpoint returns abstracts with resultType=core:
https://europepmc.org/RestfulWebService
External records are discovery material, never promoted to curated evidence.
One request retrieves at most 20 relevance-ranked records. Five are selected
by declared publication type: consensus/guidelines, systematic reviews and
meta-analyses, randomized trials, other controlled trials, then other records
and case reports. This is a reading priority, not a certainty-of-evidence grade
or an exhaustive/systematic review. Publication type can be missing or wrong.
"""
from __future__ import annotations

from collections import OrderedDict
from copy import deepcopy
from datetime import datetime, timezone
from html import unescape
import re
from threading import Lock
from time import monotonic
from typing import Any

import httpx

from app.utils.referencia_eco_defaults import normalizar_especie_referencia


EVIDENCE_CATALOG_VERSION = "2026-10-02.1"
_VERIFIED_AT = "2026-10-02"
_EUROPE_PMC_SEARCH_URL = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
_CACHE_TTL_SECONDS = 24 * 60 * 60
_CACHE_MAX_ENTRIES = 256
_MAX_RESULTS = 5
_SEARCH_PAGE_SIZE = 20
_CACHE: OrderedDict[tuple[str, tuple[str, ...]], tuple[float, dict[str, Any]]] = OrderedDict()
_CACHE_LOCK = Lock()

_SPECIES_TERMS = {
    "Canina": '(TITLE_ABS:dog OR TITLE_ABS:dogs OR TITLE_ABS:canine)',
    "Felina": '(TITLE_ABS:cat OR TITLE_ABS:cats OR TITLE_ABS:feline)',
}
_SPECIES_PATTERNS = {
    "Canina": re.compile(r"\b(?:dog|dogs|canine)\b", re.IGNORECASE),
    "Felina": re.compile(r"\b(?:cat|cats|feline)\b", re.IGNORECASE),
}
_TOPIC_TERMS = {
    "mmvd": '(TITLE_ABS:"myxomatous mitral valve disease" OR TITLE_ABS:"degenerative mitral valve disease")',
    "pulmonary_hypertension": 'TITLE_ABS:"pulmonary hypertension"',
    "cardiomyopathy": '(TITLE_ABS:cardiomyopathy OR TITLE_ABS:cardiomyopathies)',
    "echocardiography": '(TITLE_ABS:echocardiography OR TITLE_ABS:echocardiographic)',
}
_TOPIC_PATTERNS = {
    "mmvd": re.compile(r"\b(?:(?:myxomatous|degenerative) mitral valve disease|mmvd|dmvd)\b", re.IGNORECASE),
    "pulmonary_hypertension": re.compile(r"\bpulmonary hypertension\b", re.IGNORECASE),
    "cardiomyopathy": re.compile(r"\bcardiomyopath(?:y|ies)\b", re.IGNORECASE),
    "echocardiography": re.compile(r"\bechocardiograph(?:y|ic|ically)\b", re.IGNORECASE),
}
_PUBLICATION_PRIORITIES = {
    "consensus": 0,
    "consensus development conference": 0,
    "consensus development conference nih": 0,
    "guideline": 0,
    "practice guideline": 0,
    "systematic review": 1,
    "meta analysis": 1,
    "randomized controlled trial": 2,
    "controlled clinical trial": 3,
    "case reports": 5,
}

_CURATED_SOURCES: tuple[dict[str, Any], ...] = (
    {
        "source_id": "acvim-mmvd-2019",
        "title": "ACVIM consensus guidelines for the diagnosis and treatment of myxomatous mitral valve disease in dogs",
        "year": 2019,
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6524084/",
        "doi": "10.1111/jvim.15488",
        "study_type": "Consenso de especialistas com recomendações baseadas em evidências",
        "species": ["Canina"],
        "topics": ["mmvd", "echocardiography"],
        "limitations": "Aplicável à doença valvar mixomatosa mitral canina. A força da evidência varia por recomendação; o documento inteiro não equivale a um ensaio clínico. O ecocardiograma isolado não comprova insuficiência cardíaca congestiva.",
        "verified_at": _VERIFIED_AT,
        "summary": "Propõe diagnóstico, estadiamento e manejo da doença valvar mixomatosa mitral em cães, integrando remodelamento cardíaco e contexto clínico. Distingue doença pré-clínica de insuficiência cardíaca atual ou prévia.",
        "origin": "curated",
    },
    {
        "source_id": "acvim-feline-cardiomyopathy-2020",
        "title": "ACVIM consensus statement guidelines for the classification, diagnosis, and management of cardiomyopathies in cats",
        "year": 2020,
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7255676/",
        "doi": "10.1111/jvim.15745",
        "study_type": "Consenso Delphi com nível de evidência por recomendação",
        "species": ["Felina"],
        "topics": ["cardiomyopathy", "echocardiography"],
        "limitations": "Aplicável a gatos. Classificação fenotípica não estabelece automaticamente etiologia. O nível de evidência varia entre recomendações; estudos de outras espécies não equivalem a evidência direta em felinos.",
        "verified_at": _VERIFIED_AT,
        "summary": "Classifica cardiomiopatias felinas pela estrutura e função cardíacas. Orienta investigar causas subjacentes antes de atribuir uma cardiomiopatia primária e integrar tamanho atrial e outros marcadores ao contexto clínico.",
        "origin": "curated",
    },
    {
        "source_id": "acvim-canine-ph-2020",
        "title": "ACVIM consensus statement guidelines for the diagnosis, classification, treatment, and monitoring of pulmonary hypertension in dogs",
        "year": 2020,
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7097566/",
        "doi": "10.1111/jvim.15725",
        "study_type": "Consenso multidisciplinar",
        "species": ["Canina"],
        "topics": ["pulmonary_hypertension", "echocardiography"],
        "limitations": "Matriz de probabilidade desenvolvida para cães, sem extrapolação automática para gatos. Probabilidade ecocardiográfica não é pressão invasiva medida nem identifica, sozinha, a causa da hipertensão pulmonar.",
        "verified_at": _VERIFIED_AT,
        "summary": "A avaliação de hipertensão pulmonar canina integra velocidade da regurgitação tricúspide, sinais ecocardiográficos adicionais, sinais clínicos e investigação de doenças associadas.",
        "origin": "curated",
    },
    {
        "source_id": "epic-mmvd-2016",
        "title": "Effect of Pimobendan in Dogs with Preclinical Myxomatous Mitral Valve Disease and Cardiomegaly: The EPIC Study—A Randomized Clinical Trial",
        "year": 2016,
        "url": "https://pubmed.ncbi.nlm.nih.gov/27678080/",
        "doi": "10.1111/jvim.14586",
        "study_type": "Ensaio clínico randomizado, cego, multicêntrico e controlado por placebo",
        "species": ["Canina"],
        "topics": ["mmvd"],
        "limitations": "População selecionada de cães com doença mitral pré-clínica e cardiomegalia. Resultados não se transferem automaticamente a gatos, cães sem remodelamento ou outros estágios; não fundamenta prescrição automática ou toda interpretação ecocardiográfica.",
        "verified_at": _VERIFIED_AT,
        "summary": "Estudou 360 cães com doença valvar mixomatosa mitral pré-clínica e cardiomegalia. Na população estudada, pimobendan prolongou o tempo até o desfecho composto de insuficiência cardíaca, morte cardíaca ou eutanásia cardíaca.",
        "origin": "curated",
    },
    {
        "source_id": "feline-wall-methods-2026",
        "title": "Effect of echocardiographic imaging view and methods on left ventricular wall-thickness measurements in normal cats and cats with hypertrophic cardiomyopathy",
        "year": 2026,
        "url": "https://academic.oup.com/jvim/article/40/2/aalag062/8644150",
        "doi": "10.1093/jvimsj/aalag062",
        "study_type": "Estudo retrospectivo, transversal, de centro único",
        "species": ["Felina"],
        "topics": ["cardiomyopathy", "echocardiography"],
        "limitations": "Estudo de centro único com 280 gatos. Comparações de medidas dependem de vista e método; este catálogo não altera intervalos ou limiares diagnósticos e não permite usar métodos diferentes como equivalentes.",
        "verified_at": _VERIFIED_AT,
        "summary": "Investigou a concordância entre vistas e métodos para medir a espessura das paredes ventriculares esquerdas em 140 gatos controles e 140 com cardiomiopatia hipertrófica subclínica.",
        "origin": "curated",
    },
)


def curated_sources(species: str | None) -> list[dict[str, Any]]:
    """Return independent copies of sources applicable to a known species only."""
    normalized = normalizar_especie_referencia(species)
    if normalized not in _SPECIES_TERMS:
        return []
    return deepcopy([item for item in _CURATED_SOURCES if normalized in item["species"]])


def _timestamp() -> str:
    return datetime.now(timezone.utc).isoformat()


def _result(status: str, message: str, sources: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    return {"sources": sources or [], "status": status, "message": message, "searched_at": _timestamp()}


def _plain_text(value: Any, maximum: int) -> str:
    if not isinstance(value, str):
        return ""
    # Abstracts may contain XML/HTML; return text, never publisher markup.
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", value)).split())[:maximum]


def _publication_types(item: dict[str, Any]) -> list[str]:
    pub_type_list = item.get("pubTypeList")
    values = pub_type_list.get("pubType", []) if isinstance(pub_type_list, dict) else []
    return [value for value in values if isinstance(value, str)] if isinstance(values, list) else []


def _publication_priority(item: dict[str, Any]) -> int:
    priorities = [
        _PUBLICATION_PRIORITIES[normalized]
        for value in _publication_types(item)
        if (normalized := re.sub(r"[^a-z]+", " ", value.casefold()).strip()) in _PUBLICATION_PRIORITIES
    ]
    return min(priorities, default=4)


def _external_source(item: Any, species: str, searched_at: str) -> dict[str, Any] | None:
    if not isinstance(item, dict) or item.get("source") != "MED":
        return None
    pmid = str(item.get("id") or "")
    if not re.fullmatch(r"[1-9]\d{0,9}", pmid):
        return None
    if item.get("pmid") and str(item["pmid"]) != pmid:
        return None
    title = _plain_text(item.get("title"), 600)
    if not title:
        return None
    abstract = _plain_text(item.get("abstractText"), 1500)
    # Query matching alone is insufficient to declare a source species-specific.
    searchable_text = title + " " + _plain_text(item.get("abstractText"), 15000)
    detected_species = [name for name, pattern in _SPECIES_PATTERNS.items() if pattern.search(searchable_text)]
    if species not in detected_species:
        return None
    year = str(item.get("pubYear") or "")
    doi = str(item.get("doi") or "").strip()
    if not re.fullmatch(r"10\.\d{4,9}/[^\s<>]{1,200}", doi, re.IGNORECASE):
        doi = None
    pub_types = _publication_types(item)
    if any(value.strip().casefold() in {"retracted publication", "retraction of publication"} for value in pub_types):
        return None
    study_types = [_plain_text(value, 100) for value in pub_types[:5] if isinstance(value, str)]
    return {
        "source_id": f"europepmc-med-{pmid}",
        "title": title,
        "year": int(year) if re.fullmatch(r"\d{4}", year) else None,
        "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
        "doi": doi,
        "pmid": pmid,
        "study_type": "; ".join(study_types) or "Tipo de publicação não informado pela fonte",
        "species": detected_species,
        "topics": [topic for topic, pattern in _TOPIC_PATTERNS.items() if pattern.search(searchable_text)],
        "limitations": "Busca externa: apenas metadados e resumo; texto integral e aplicabilidade clínica não validados. Espécies e temas identificados no título/resumo não comprovam população estudada nem apoio a uma afirmação clínica. A prioridade por tipo de publicação não estabelece força da evidência. Material para leitura e discussão, não para aplicação automática ao laudo.",
        "verified_at": searched_at,
        "summary": abstract or "Resumo não disponibilizado pela fonte; somente metadados recuperados.",
        "origin": "external",
    }


def search_literature(species: str | None, topics: list[str]) -> dict[str, Any]:
    """Discover literature using fixed species/topic enums; no free text is sent.

    Returns external sources only. Callers keep curated_sources independently,
    including when search is unavailable. There are no retries or URL inputs.
    A single page of 20 records is ranked by publication type, preserving API
    relevance order within each type group; at most five sources are returned.
    """
    normalized_species = normalizar_especie_referencia(species)
    if normalized_species not in _SPECIES_TERMS:
        return _result("no_results", "Informe uma espécie canina ou felina para pesquisar fontes aplicáveis.")
    if not isinstance(topics, list) or not topics or any(not isinstance(topic, str) or topic not in _TOPIC_TERMS for topic in topics):
        return _result("no_results", "Selecione apenas os temas clínicos disponíveis para a pesquisa.")
    normalized_topics = tuple(sorted(set(topics)))
    cache_key = (normalized_species, normalized_topics)
    now = monotonic()
    with _CACHE_LOCK:
        for key in [key for key, (expires, _) in _CACHE.items() if expires <= now]:
            del _CACHE[key]
        cached = _CACHE.get(cache_key)
        if cached:
            _CACHE.move_to_end(cache_key)
            return deepcopy(cached[1])

    topic_query = " OR ".join(_TOPIC_TERMS[topic] for topic in normalized_topics)
    query = f"SRC:MED AND {_SPECIES_TERMS[normalized_species]} AND ({topic_query})"
    try:
        response = httpx.get(
            _EUROPE_PMC_SEARCH_URL,
            params={"query": query, "format": "json", "resultType": "core", "pageSize": _SEARCH_PAGE_SIZE},
            timeout=10.0,
            follow_redirects=False,
        )
        response.raise_for_status()
        payload = response.json()
        result_list = payload.get("resultList") if isinstance(payload, dict) else None
        records = result_list.get("result") if isinstance(result_list, dict) else None
        if not isinstance(records, list):
            raise ValueError("Unexpected Europe PMC response")
    except (httpx.HTTPError, ValueError, TypeError):
        return _result("unavailable", "A pesquisa externa está indisponível. As referências curadas continuam disponíveis; nenhuma consulta externa foi validada.")

    searched_at = _timestamp()
    candidates: list[tuple[int, dict[str, Any]]] = []
    seen: set[str] = set()
    for item in records[:_SEARCH_PAGE_SIZE]:
        source = _external_source(item, normalized_species, searched_at)
        if source and source["source_id"] not in seen:
            candidates.append((_publication_priority(item), source))
            seen.add(source["source_id"])
    candidates.sort(key=lambda candidate: candidate[0])
    sources = [source for _, source in candidates[:_MAX_RESULTS]]
    result = {
        "sources": sources,
        "status": "available" if sources else "no_results",
        "message": "Até cinco fontes selecionadas entre os primeiros vinte resultados do Europe PMC/PubMed. Prioridade de leitura: consensos/diretrizes, revisões sistemáticas/meta-análises, ensaios randomizados e controlados, demais estudos e relatos de caso. A seleção não mede certeza da evidência nem constitui revisão exaustiva; fontes não incorporadas à base curada." if sources else "Nenhuma fonte com identificador e espécie verificáveis foi encontrada nesta consulta.",
        "searched_at": searched_at,
    }
    with _CACHE_LOCK:
        _CACHE[cache_key] = (monotonic() + _CACHE_TTL_SECONDS, deepcopy(result))
        _CACHE.move_to_end(cache_key)
        while len(_CACHE) > _CACHE_MAX_ENTRIES:
            _CACHE.popitem(last=False)
    return result
