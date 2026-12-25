"""Advisory, evidence-linked review. Never persists or finalizes a report."""

from __future__ import annotations

import hashlib
import hmac
import json
import math
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException
from openai import OpenAI
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.auditoria_evento import AuditoriaEvento
from app.models.user import User
from app.schemas.ai_echo_review import EchoClinicalReviewOutput, EchoClinicalReviewRequest
from app.services.ai_echo_context import (
    ECHO_MEASUREMENT_UNITS,
    load_echo_reference_context,
    safe_measurement_context,
    safe_reference_context,
)
from app.services.ai_echo_evidence import EVIDENCE_CATALOG_VERSION, curated_sources, search_literature
from app.services.ai_echo_providers import AIEchoProviderError, _safe_provider_error
from app.services.ai_echo_review_prompt import REVIEW_INSTRUCTIONS, REVIEW_PROMPT_VERSION
from app.services.ai_echo_service import redact_personal_data
from app.utils.echo_unit_provenance import ambiguous_echo_length_keys, clinically_safe_echo_measurements
from app.utils.referencia_eco_defaults import normalizar_especie_referencia

REVIEW_ACTION = "AI_ECHO_REVISAO_CLINICA"

# These sets constrain origin, not diagnosis or completeness of a clinical claim.
FIELD_MEASUREMENT_SUPPORT = {
    "valva_mitral": {"IM_Vmax", "IM_Grad"},
    "valva_tricuspide": {"IT_Vmax", "IT_Grad"},
    "valva_aortica": {"IA_Vmax", "IA_Grad", "Vmax_aorta", "Grad_aorta"},
    "valva_pulmonar": {"IP_Vmax", "IP_Grad", "Vmax_pulmonar", "Grad_pulmonar"},
    "atrio_esquerdo": {"Atrio_esquerdo", "AE_diametro_max", "AE_diametro_min", "AE_Ao", "Fracao_encurtamento_AE", "Fluxo_auricular"},
    "ventriculo_esquerdo": {"DIVEd", "DIVES", "SIVd", "SIVs", "PLVEd", "PLVES", "DIVEd_normalizado",
                            "DIVEd_2D", "DIVES_2D", "SIVd_2D", "SIVs_2D", "PLVEd_2D", "PLVES_2D", "DIVEd_normalizado_2D"},
    "funcao_sistolica_ve": {"FE_Teicholz", "DeltaD_FS", "FE_Teicholz_2D", "DeltaD_FS_2D", "MAPSE", "MR_dp_dt"},
    "funcao_diastolica": {"Onda_E", "Onda_A", "E_A", "TD", "TRIV", "E_TRIV", "e_doppler", "a_doppler", "E_E_linha"},
    "atrio_direito": {"Remodelamento_AD"},
    "ventriculo_direito": {"TAPSE"},
    "aorta": {"Aorta"},
    "arteria_pulmonar": {"AP", "AP_Ao", "Ao_nivel_AP"},
}


def review_config(user: User) -> dict[str, Any]:
    configured = bool(
        str(settings.AI_PROVIDER or "").strip().lower() == "openai"
        and str(settings.OPENAI_API_KEY or "").strip()
        and str(settings.AI_STRUCTURING_MODEL or "").strip()
    )
    return {
        "enabled": bool(user.tem_papel("admin") and settings.AI_ECHO_COPILOT_ENABLED and configured),
        "observation_interval_seconds": max(45, settings.AI_ECHO_COPILOT_MIN_INTERVAL_SECONDS),
    }


def require_review_available(user: User) -> None:
    if not user.tem_papel("admin"):
        raise HTTPException(403, "Copiloto clínico disponível apenas ao administrador neste piloto.")
    if not settings.AI_ECHO_COPILOT_ENABLED:
        raise HTTPException(404, "Copiloto clínico desativado neste ambiente.")
    if not review_config(user)["enabled"]:
        raise HTTPException(503, "Copiloto clínico ainda não configurado neste ambiente.")


def _minimize(value: Any) -> Any:
    if isinstance(value, str):
        return redact_personal_data(value)
    if isinstance(value, dict):
        return {key: _minimize(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_minimize(item) for item in value]
    return value


def prepare_snapshot(payload: EchoClinicalReviewRequest, reference: dict | None) -> dict:
    context = payload.exam_context.model_dump()
    context["species"] = normalizar_especie_referencia(context["species"])
    fields = payload.current_fields
    if not payload.report_context.structured_active:
        fields = {key: value for key, value in fields.items() if key == "conclusao"}
    measurements = payload.current_measurements
    # Same domain rules as the voice assistant: species, method, age and fused waves.
    safe = safe_measurement_context(
        measurements, species=context["species"], reference_context=reference,
    )
    ambiguous = ambiguous_echo_length_keys(measurements)
    unconfirmed = sorted(
        key for key, value in measurements.items()
        if key in ECHO_MEASUREMENT_UNITS and str(value or "").strip()
        and key not in safe and key not in ambiguous
    )
    return _minimize({
        "exam_context": context,
        "exam_date": payload.exam_date.isoformat() if payload.exam_date else None,
        "current_fields": fields,
        "current_measurements": safe,
        "report_context": payload.report_context.model_dump(),
        "reference_context": safe_reference_context(
            reference, current_measurements=measurements, species=context["species"],
        ),
        # Keep the acquisition view, without treating it as a numeric measure.
        "acquisition_view": payload.current_measurements.get("VE_vista_2D", ""),
        "excluded_ambiguous_measurements": sorted(ambiguous),
        # Present in the draft but not usable as evidence (method, waves, validity).
        "excluded_unconfirmed_measurements": unconfirmed,
    })


def _snapshot_hash(snapshot: dict) -> str:
    serialized = json.dumps(snapshot, sort_keys=True, ensure_ascii=False, default=str)
    return hmac.new(str(settings.SECRET_KEY).encode(), serialized.encode(), hashlib.sha256).hexdigest()


def reserve_review(db: Session, user_id: int, snapshot_hash: str, request_id: str) -> AuditoriaEvento:
    """Reserve budget before I/O; user-row lock serializes workers on PostgreSQL."""
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    try:
        user_row = db.execute(
            select(User.__table__.c.id).where(User.__table__.c.id == user_id).with_for_update()
        ).first()
        if user_row is None:
            raise HTTPException(403, "Usuário indisponível para revisão.")
        history = db.query(AuditoriaEvento).filter(
            AuditoriaEvento.usuario_id == user_id,
            AuditoriaEvento.acao == REVIEW_ACTION,
        )
        query = history.filter(
            AuditoriaEvento.created_at >= now.replace(hour=0, minute=0, second=0, microsecond=0),
        )
        if query.count() >= max(1, settings.AI_ECHO_COPILOT_DAILY_LIMIT):
            raise HTTPException(429, "Limite diário de revisões atingido. O editor continua disponível.")
        last = history.order_by(AuditoriaEvento.created_at.desc(), AuditoriaEvento.id.desc()).first()
        if last:
            elapsed = (now - last.created_at.replace(tzinfo=None)).total_seconds()
            details = json.loads(last.detalhes_json or "{}")
            interval = max(45, settings.AI_ECHO_COPILOT_MIN_INTERVAL_SECONDS)
            if details.get("status") == "pending":
                interval = max(interval, settings.AI_ECHO_PROVIDER_TIMEOUT_SECONDS + 20)
            if elapsed < interval:
                raise HTTPException(
                    429, "Aguarde antes de solicitar outra revisão; a edição permanece disponível.",
                    headers={"Retry-After": str(max(1, math.ceil(interval - elapsed)))},
                )
        event = AuditoriaEvento(
            usuario_id=user_id, modulo="ai_echo", entidade="revisao_clinica",
            entidade_id=str(uuid.uuid4()), acao=REVIEW_ACTION,
            descricao="Revisão consultiva do rascunho, sem alteração do laudo.",
            detalhes_json=json.dumps({
                "status": "pending", "snapshot_hash": snapshot_hash, "request_id": request_id,
                "prompt_version": REVIEW_PROMPT_VERSION, "catalog_version": EVIDENCE_CATALOG_VERSION,
            }), created_at=now,
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event
    except Exception:
        db.rollback()
        raise


def _finish_review(db: Session, event: AuditoriaEvento, **metadata: Any) -> None:
    # Store only technical provenance, never the clinical snapshot or generated text.
    details = json.loads(event.detalhes_json or "{}")
    details.update(metadata)
    event.detalhes_json = json.dumps(details, ensure_ascii=False)
    db.commit()


def generate_review(snapshot: dict, sources: list[dict], user_id: int) -> tuple[EchoClinicalReviewOutput, dict]:
    client = OpenAI(
        api_key=settings.OPENAI_API_KEY,
        timeout=settings.AI_ECHO_PROVIDER_TIMEOUT_SECONDS,
        max_retries=0,
    )
    try:
        result = client.responses.parse(
            model=settings.AI_STRUCTURING_MODEL,
            instructions=REVIEW_INSTRUCTIONS,
            input=json.dumps({"snapshot": snapshot, "sources": sources}, ensure_ascii=False),
            text_format=EchoClinicalReviewOutput,
            reasoning={"effort": "medium"},
            max_output_tokens=min(8000, max(2000, settings.AI_ECHO_MAX_OUTPUT_TOKENS)),
            safety_identifier=hashlib.sha256(f"fortcordis-echo-review:{user_id}".encode()).hexdigest(),
            store=False,
        )
        output = result.output_parsed
        if output is None:
            raise AIEchoProviderError("Revisão não concluída. Nenhum campo foi alterado.", code="invalid_review")
        if not isinstance(output, EchoClinicalReviewOutput):
            output = EchoClinicalReviewOutput.model_validate(output)
        usage = getattr(result, "usage", None)
        return output, {
            "model": settings.AI_STRUCTURING_MODEL,
            "input_tokens": getattr(usage, "input_tokens", None),
            "output_tokens": getattr(usage, "output_tokens", None),
        }
    except AIEchoProviderError:
        raise
    except Exception as exc:
        raise _safe_provider_error(exc) from None
    finally:
        client.close()


def _fact_values(snapshot: dict) -> dict[str, str]:
    facts = {}
    for section in ("current_fields", "report_context", "exam_context"):
        for key, value in snapshot[section].items():
            if value is not None and not isinstance(value, bool) and str(value).strip():
                facts[f"{section}.{key}"] = str(value)
    for key, item in snapshot["current_measurements"].items():
        facts[f"current_measurements.{key}"] = str(item["value"])
    if snapshot["acquisition_view"]:
        facts["acquisition_view"] = snapshot["acquisition_view"]
    return facts


def _has_valid_basis(basis: list, facts: dict) -> bool:
    if not basis:
        return False
    for item in basis:
        actual = facts.get(item.field)
        if actual is None:
            return False
        # A substring can erase 'sem', 'suspeita' or 'não foi possível avaliar'.
        if item.value != actual:
            return False
    # Species/age alone do not demonstrate a patient-specific finding.
    return any(not item.field.startswith("exam_context.") for item in basis)


def _basis_supports_target(item: Any, snapshot: dict) -> bool:
    fields = {basis.field for basis in item.basis}
    if item.field_key == "conclusao":
        return any(
            field.startswith("current_fields.")
            or field in {"report_context.descriptive_text", "report_context.clinical_history", "report_context.observations"}
            or (field.startswith("current_measurements.")
                and snapshot["current_measurements"].get(field.split(".", 1)[1], {}).get("unit") != "qualitativo")
            for field in fields
        )
    if f"current_fields.{item.field_key}" in fields:
        return True
    return bool(fields.intersection({
        f"current_measurements.{key}" for key in FIELD_MEASUREMENT_SUPPORT.get(item.field_key, set())
    }))


def validate_review(output: EchoClinicalReviewOutput, snapshot: dict, sources: list[dict]) -> tuple[list[dict], list[str]]:
    source_map = {source["source_id"]: source for source in sources}
    facts = _fact_values(snapshot)
    findings, limitations = [], []
    for item in output.findings:
        if not _has_valid_basis(item.basis, facts):
            limitations.append("Uma sugestão foi descartada por não corresponder aos dados do rascunho.")
            continue
        cited = [source_map[source_id] for source_id in item.source_ids if source_id in source_map]
        if len(cited) != len(item.source_ids) or any(
            snapshot["exam_context"]["species"] not in source.get("species", [])
            or item.topic not in source.get("topics", []) for source in cited
        ):
            limitations.append("Uma sugestão foi descartada por referência inexistente ou não aplicável.")
            continue
        if item.kind != "alert" and not cited:
            limitations.append("Uma proposta clínica sem referência científica foi descartada.")
            continue
        supported = any(source.get("origin") == "curated" for source in cited)
        compatible_field = snapshot["report_context"]["structured_active"] or item.field_key == "conclusao"
        clinical_origin = _basis_supports_target(item, snapshot)
        finding = item.model_dump()
        finding.update({
            "id": str(uuid.uuid4()),
            "original_text": snapshot["current_fields"].get(item.field_key, ""),
            "apply_allowed": bool(
                item.suggested_text and item.field_key and item.kind != "alert"
                and supported and compatible_field and clinical_origin
            ),
        })
        if item.suggested_text and not supported:
            finding["suggested_text"] = None
            finding["evidence_note"] += " Sem fonte curada aplicável: proposta de texto indisponível."
        if item.suggested_text and not clinical_origin:
            # Do not retain an unsupported diagnostic assertion even as a passive card.
            limitations.append("Uma proposta foi descartada por não ter achado ou medida pertinente ao campo-alvo.")
            continue
        findings.append(finding)
    return findings, list(dict.fromkeys(limitations))


def deterministic_findings(snapshot: dict) -> list[dict]:
    findings = []

    def add(title: str, message: str, basis: list[dict], severity: str = "warning") -> None:
        findings.append({
            "id": str(uuid.uuid4()), "kind": "alert", "severity": severity,
            "field_key": None, "title": title, "message": message,
            "suggested_text": None, "original_text": "", "basis": basis,
            "source_ids": [], "evidence_note": "Verificação de integridade dos dados; não é diagnóstico.",
            "apply_allowed": False,
        })

    ambiguous = snapshot["excluded_ambiguous_measurements"]
    if ambiguous:
        add("Confirme as unidades", "Medidas excluídas da interpretação até confirmação de cm/mm: " + ", ".join(ambiguous), [], "critical")
    measures = snapshot["current_measurements"]
    mmode = {"DIVEd", "DIVES", "SIVd", "PLVEd", "FE_Teicholz", "DeltaD_FS"}
    if any(key in measures for key in mmode) and any(f"{key}_2D" in measures for key in mmode) and "VE_tecnica_relatorio" not in measures:
        add("Escolha a técnica ventricular", "Há séries Modo M e 2D sem seleção da técnica do laudo. Defina a série para evitar interpretação cruzada.", [], "critical")
    for key, item in snapshot["current_measurements"].items():
        try:
            value = float(item["value"].replace(",", "."))
        except (ValueError, AttributeError):
            continue
        basis = [{"field": f"current_measurements.{key}", "value": item["value"]}]
        if value < 0 or (item.get("unit") == "%" and value > 100):
            add("Medida fora do domínio esperado", f"Revise {key}: {item['value']} {item.get('unit', '')}. O valor não foi corrigido.", basis, "critical")
    return findings


def review_report(db: Session, *, user: User, payload: EchoClinicalReviewRequest) -> dict:
    require_review_available(user)
    species = normalizar_especie_referencia(payload.exam_context.species)
    if species not in {"Canina", "Felina"}:
        raise HTTPException(422, "Informe a espécie canina ou felina antes da revisão clínica.")
    if not (any(payload.current_fields.values()) or any(payload.current_measurements.values())
            or payload.report_context.descriptive_text or payload.report_context.clinical_history):
        raise HTTPException(422, "Preencha medidas ou achados do exame antes de solicitar a revisão.")
    reference = load_echo_reference_context(
        db, species=species, weight_kg=payload.exam_context.weight_kg,
        current_measurements=clinically_safe_echo_measurements(payload.current_measurements),
        age=payload.exam_context.age,
    )
    snapshot = prepare_snapshot(payload, reference)
    digest = _snapshot_hash(snapshot)
    event = reserve_review(db, user.id, digest, payload.request_id)
    try:
        sources = curated_sources(species)
        literature = {"status": "not_requested", "message": "Catálogo científico curado; busca externa não solicitada.", "searched_at": None}
        if payload.search_literature:
            topics = ["mmvd", "pulmonary_hypertension", "echocardiography"] if species == "Canina" else ["cardiomyopathy", "echocardiography"]
            search_result = search_literature(species, topics)
            sources.extend(search_result["sources"])
            literature = {key: value for key, value in search_result.items() if key != "sources"}
        output, metadata = generate_review(snapshot, sources, user.id)
        findings, limitations = validate_review(output, snapshot, sources)
        checks = deterministic_findings(snapshot)
        if any(item["severity"] == "critical" for item in checks):
            for finding in findings:
                finding["apply_allowed"] = False
            limitations.append("Corrija a integridade das medidas antes de aplicar propostas de texto.")
        findings = sorted([*checks, *findings], key=lambda item: {"critical": 0, "warning": 1, "info": 2}[item["severity"]])
        limitations.extend([
            "Revisão consultiva de textos e medidas: não analisa imagens/cines e não substitui a avaliação do médico-veterinário.",
            "Referências vinculadas não comprovam o achado no paciente. Confirme contexto, aplicabilidade e conteúdo antes de usar.",
            "Catálogo e busca direcionada não constituem revisão sistemática nem garantia da melhor evidência para todas as doenças.",
        ])
        if not snapshot["reference_context"].get("ranges"):
            limitations.append("Nenhuma faixa publicada compatível com espécie, peso, idade e método informados; não substituída por faixas inventadas.")
        if snapshot["excluded_unconfirmed_measurements"]:
            limitations.append(
                "Medidas presentes no rascunho e não usadas nesta revisão, por método, protocolo ou valor não confirmado: "
                + ", ".join(snapshot["excluded_unconfirmed_measurements"]) + "."
            )
        _finish_review(db, event, status="completed", source_ids=[source["source_id"] for source in sources],
                       findings_count=len(findings), literature_status=literature["status"], **metadata)
        return {
            "request_id": payload.request_id, "review_id": event.entidade_id,
            "snapshot_hash": digest, "generated_at": datetime.now(timezone.utc).isoformat(),
            # A model summary could reintroduce a diagnosis rejected by card validation.
            "summary": (
                f"Revisão concluída: {len(findings)} ponto(s) para conferência do médico-veterinário. "
                "A ausência de alertas não confirma normalidade nem valida o laudo."
            ), "findings": findings, "missing_information": output.missing_information,
            "sources": sources, "literature": literature, "limitations": limitations,
            "prompt_version": REVIEW_PROMPT_VERSION, "catalog_version": EVIDENCE_CATALOG_VERSION,
        }
    except Exception as exc:
        safe_error = exc if isinstance(exc, AIEchoProviderError) else _safe_provider_error(exc)
        db.rollback()
        _finish_review(db, event, status="failed", error_code=safe_error.code)
        raise HTTPException(503, f"{safe_error} O laudo não foi alterado.") from None
