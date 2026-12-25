"""Read-only review of an unsaved echo report; no patient identifiers or write patch."""

from datetime import date
import math
from typing import Annotated, Literal

from pydantic import Field, field_validator

from app.schemas.ai_echo import (
    EchoExamContext,
    EchoFieldKey,
    StrictSchema,
    _validate_measurement_context,
)

ReviewTopic = Literal["mmvd", "pulmonary_hypertension", "cardiomyopathy", "echocardiography"]
ReportText = Annotated[str, Field(max_length=5000)]


class EchoReportContext(StrictSchema):
    structured_active: bool = False
    descriptive_text: str = Field(default="", max_length=15000)
    clinical_history: str = Field(default="", max_length=5000)
    observations: str = Field(default="", max_length=5000)
    heart_rate: str = Field(default="", max_length=80)
    rhythm: str = Field(default="", max_length=200)
    exam_condition: str = Field(default="", max_length=200)


class EchoClinicalReviewRequest(StrictSchema):
    request_id: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    exam_context: EchoExamContext
    exam_date: date | None = None
    current_measurements: dict[str, str] = Field(default_factory=dict, max_length=200)
    current_fields: dict[EchoFieldKey, ReportText] = Field(default_factory=dict)
    report_context: EchoReportContext = Field(default_factory=EchoReportContext)
    search_literature: bool = False

    @field_validator("current_measurements")
    @classmethod
    def validate_measurements(cls, value: dict[str, str]) -> dict[str, str]:
        return _validate_measurement_context(value)

    @field_validator("exam_context")
    @classmethod
    def bound_context(cls, value: EchoExamContext) -> EchoExamContext:
        if any(len(str(item or "")) > 200 for item in (value.species, value.breed, value.age)):
            raise ValueError("Contexto do exame excede o limite de texto.")
        if value.weight_kg is not None and not math.isfinite(value.weight_kg):
            raise ValueError("Peso do paciente deve ser finito.")
        return value


class EchoReviewBasis(StrictSchema):
    field: str = Field(max_length=100)
    value: str = Field(min_length=1, max_length=15000)


class EchoReviewFinding(StrictSchema):
    kind: Literal["alert", "correction", "phrase", "conclusion"]
    severity: Literal["info", "warning", "critical"]
    topic: ReviewTopic
    field_key: EchoFieldKey | None
    title: str = Field(max_length=160)
    message: str = Field(max_length=1500)
    suggested_text: str | None = Field(max_length=5000)
    basis: list[EchoReviewBasis] = Field(max_length=12)
    source_ids: list[str] = Field(max_length=8)
    evidence_note: str = Field(max_length=1500)


class EchoClinicalReviewOutput(StrictSchema):
    summary: str = Field(max_length=1500)
    findings: list[EchoReviewFinding] = Field(max_length=12)
    missing_information: list[Annotated[str, Field(max_length=500)]] = Field(max_length=12)
