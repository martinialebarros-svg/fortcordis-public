"""Estado de liberação dos laudos no portal de parceiros: quais veterinários
parceiros recebem o laudo, por indicação direta ou por vínculo com a clínica,
quais já foram liberados, os downloads registrados e a montagem do estado que a
tela mostra.

Antes ficavam em app/api/v1/endpoints/laudos.py, que continua reexportando
todos os nomes; o texto de cada função é o mesmo.
"""

import json
from datetime import datetime
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.portal_release import is_portal_released_status
from app.models.laudo import Exame, Laudo
from app.models.portal_partner import (
    PORTAL_PARTNER_TYPE_VETERINARIO,
    PortalPartnerClinicLink,
    PortalPartnerProfile,
    PortalPartnerReleaseTarget,
)


ORIGEM_PARCEIRO_NOMEADO = "nomeado"


ORIGEM_PARCEIRO_VINCULO = "vinculo_clinica"


def _veterinarios_destinatarios_do_laudo(
    db: Session,
    *,
    veterinario_nomeado: Any | None,
    clinic_id: Any,
) -> list[tuple[Any, str]]:
    """Veterinarios parceiros que recebem este laudo, na ordem em que sao tratados.

    Primeiro o nomeado no laudo, depois os que tem vinculo com difusao ligada na
    clinica de origem. Deduplicado por parceiro: quem e nomeado e tambem difunde
    entra uma vez so, pelo caminho do nomeado (RF-009).
    """
    destinatarios: list[tuple[Any, str]] = []
    ja_incluidos: set[int] = set()

    if veterinario_nomeado is not None:
        destinatarios.append((veterinario_nomeado, ORIGEM_PARCEIRO_NOMEADO))
        ja_incluidos.add(int(veterinario_nomeado.id))

    resolved_clinic_id = _to_optional_int(clinic_id)
    if resolved_clinic_id is None:
        return destinatarios

    por_vinculo = (
        db.query(PortalPartnerProfile)
        .join(PortalPartnerClinicLink, PortalPartnerClinicLink.partner_id == PortalPartnerProfile.id)
        .filter(
            PortalPartnerClinicLink.clinica_id == resolved_clinic_id,
            PortalPartnerClinicLink.receber_todos_laudos.is_(True),
            PortalPartnerProfile.tipo == PORTAL_PARTNER_TYPE_VETERINARIO,
            PortalPartnerProfile.ativo.is_(True),
        )
        .order_by(
            func.lower(PortalPartnerProfile.nome_exibicao).asc(),
            PortalPartnerProfile.id.asc(),
        )
        .all()
    )
    for partner in por_vinculo:
        if int(partner.id) in ja_incluidos:
            continue
        ja_incluidos.add(int(partner.id))
        destinatarios.append((partner, ORIGEM_PARCEIRO_VINCULO))
    return destinatarios


def _to_optional_int(value: Any) -> Optional[int]:
    if value in (None, ""):
        return None
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return None
    return parsed if parsed > 0 else None


def _load_veterinario_parceiro_or_422(
    db: Session,
    partner_id: Any,
) -> tuple[Optional[int], Optional[PortalPartnerProfile]]:
    resolved_partner_id = _to_optional_int(partner_id)
    if resolved_partner_id is None:
        return None, None

    partner = db.query(PortalPartnerProfile).filter(PortalPartnerProfile.id == resolved_partner_id).first()
    if partner is None or not bool(partner.ativo) or partner.tipo != PORTAL_PARTNER_TYPE_VETERINARIO:
        raise HTTPException(
            status_code=422,
            detail="Selecione um veterinario parceiro ativo para vincular o encaminhamento.",
        )
    return resolved_partner_id, partner


def _portal_veterinario_liberado(
    db: Session,
    *,
    laudo_id: int,
    veterinario_parceiro_id: Any,
    exame_id_by_laudo_id: dict[int, int] | None = None,
) -> bool:
    resolved_partner_id = _to_optional_int(veterinario_parceiro_id)
    if resolved_partner_id is None:
        return False

    exame_id = None
    if exame_id_by_laudo_id is not None:
        exame_id = exame_id_by_laudo_id.get(int(laudo_id))
    if exame_id is None:
        exame = (
            db.query(Exame)
            .filter(Exame.laudo_id == laudo_id)
            .order_by(Exame.id.desc())
            .first()
        )
        exame_id = getattr(exame, "id", None)
    if exame_id is None:
        return False

    target = (
        db.query(PortalPartnerReleaseTarget.id)
        .filter(
            PortalPartnerReleaseTarget.partner_id == resolved_partner_id,
            PortalPartnerReleaseTarget.exame_id == exame_id,
            PortalPartnerReleaseTarget.revoked_at.is_(None),
        )
        .first()
    )
    return target is not None


def _load_exam_id_by_laudo_id_map(db: Session, laudo_ids: list[int]) -> dict[int, int]:
    unique_ids = sorted({int(item) for item in laudo_ids if item})
    if not unique_ids:
        return {}

    exams = (
        db.query(Exame.laudo_id, Exame.id)
        .filter(Exame.laudo_id.in_(unique_ids))
        .order_by(Exame.id.desc())
        .all()
    )
    exam_id_by_laudo_id: dict[int, int] = {}
    for laudo_id, exam_id in exams:
        if laudo_id is None or exam_id is None:
            continue
        exam_id_by_laudo_id.setdefault(int(laudo_id), int(exam_id))
    return exam_id_by_laudo_id


def _difusao_by_clinic_id(
    db: Session,
    clinic_ids: list[Any],
) -> dict[int, list[PortalPartnerProfile]]:
    """Veterinarios com difusao ligada, agrupados por clinica, em uma consulta so.

    Serve a listagem de laudos, que serializa muitos laudos de uma vez: sem o
    agrupamento seria uma consulta por laudo.
    """
    resolved_ids = sorted({int(item) for item in clinic_ids if _to_optional_int(item) is not None})
    if not resolved_ids:
        return {}

    rows = (
        db.query(PortalPartnerClinicLink.clinica_id, PortalPartnerProfile)
        .join(PortalPartnerProfile, PortalPartnerClinicLink.partner_id == PortalPartnerProfile.id)
        .filter(
            PortalPartnerClinicLink.clinica_id.in_(resolved_ids),
            PortalPartnerClinicLink.receber_todos_laudos.is_(True),
            PortalPartnerProfile.tipo == PORTAL_PARTNER_TYPE_VETERINARIO,
            PortalPartnerProfile.ativo.is_(True),
        )
        .order_by(
            func.lower(PortalPartnerProfile.nome_exibicao).asc(),
            PortalPartnerProfile.id.asc(),
        )
        .all()
    )
    agrupado: dict[int, list[PortalPartnerProfile]] = {}
    for clinica_id, partner in rows:
        agrupado.setdefault(int(clinica_id), []).append(partner)
    return agrupado


def _partners_liberados_by_exame_id(
    db: Session,
    exame_ids: list[Any],
) -> dict[int, set[int]]:
    """Parceiros com target ativo, por exame, em uma consulta so."""
    resolved_ids = sorted({int(item) for item in exame_ids if _to_optional_int(item) is not None})
    if not resolved_ids:
        return {}

    rows = (
        db.query(PortalPartnerReleaseTarget.exame_id, PortalPartnerReleaseTarget.partner_id)
        .filter(
            PortalPartnerReleaseTarget.exame_id.in_(resolved_ids),
            PortalPartnerReleaseTarget.revoked_at.is_(None),
        )
        .all()
    )
    agrupado: dict[int, set[int]] = {}
    for exame_id, partner_id in rows:
        agrupado.setdefault(int(exame_id), set()).add(int(partner_id))
    return agrupado


def _load_portal_downloads_by_laudo_id(
    db: Session,
    exame_id_by_laudo_id: dict[int, int],
    partner_laudo_ids: set[int],
) -> dict[int, dict[str, Any]]:
    if not exame_id_by_laudo_id:
        return {}

    laudo_id_by_exame_id = {
        exame_id: laudo_id for laudo_id, exame_id in exame_id_by_laudo_id.items()
    }
    states: dict[int, dict[str, Any]] = {
        laudo_id: {
            "portal_clinica_baixado_em": None,
            "portal_veterinario_baixado_em": None,
        }
        for laudo_id in exame_id_by_laudo_id
    }
    exams = (
        db.query(Exame.id, Exame.visualizado_portal_em)
        .filter(Exame.id.in_(list(laudo_id_by_exame_id)))
        .all()
    )
    for exame_id, downloaded_at in exams:
        laudo_id = laudo_id_by_exame_id.get(int(exame_id))
        if laudo_id is not None:
            states[laudo_id]["portal_clinica_baixado_em"] = downloaded_at

    partner_exam_ids = [
        exame_id
        for laudo_id, exame_id in exame_id_by_laudo_id.items()
        if laudo_id in partner_laudo_ids
    ]
    if not partner_exam_ids:
        return states

    partner_targets = (
        db.query(
            PortalPartnerReleaseTarget.exame_id,
            PortalPartnerReleaseTarget.downloaded_at,
        )
        .filter(
            PortalPartnerReleaseTarget.exame_id.in_(partner_exam_ids),
            PortalPartnerReleaseTarget.revoked_at.is_(None),
        )
        .all()
    )
    for exame_id, downloaded_at in partner_targets:
        laudo_id = laudo_id_by_exame_id.get(int(exame_id))
        if laudo_id is not None and downloaded_at is not None:
            current = states[laudo_id]["portal_veterinario_baixado_em"]
            if current is None or downloaded_at < current:
                states[laudo_id]["portal_veterinario_baixado_em"] = downloaded_at
    return states


def _serialize_portal_release_state(
    db: Session,
    *,
    laudo: Laudo,
    portal_veterinario_liberado: bool | None = None,
    exame_id_by_laudo_id: dict[int, int] | None = None,
    difusao_by_clinic_id: dict[int, list[PortalPartnerProfile]] | None = None,
    liberados_by_exame_id: dict[int, set[int]] | None = None,
    nome_parceiro_nomeado: str | None = None,
) -> dict[str, Any]:
    clinic_available = _to_optional_int(laudo.clinic_id) is not None
    clinic_released = clinic_available and is_portal_released_status(laudo.status, kind="laudo")

    # Quem recebe este laudo nao e so o veterinario nomeado: os vinculados a
    # clinica com difusao ligada recebem tambem, e precisam aparecer aqui —
    # e desta lista que a tela decide o que dizer no aviso por WhatsApp.
    named_partner_id = _to_optional_int(laudo.veterinario_parceiro_id)
    named_nome = nome_parceiro_nomeado
    if named_partner_id is not None and named_nome is None:
        # A listagem ja traz o nome pelo join; so as rotas de um laudo so consultam.
        named_nome = (
            db.query(PortalPartnerProfile.nome_exibicao)
            .filter(PortalPartnerProfile.id == named_partner_id)
            .scalar()
        )

    if difusao_by_clinic_id is None:
        difusao_by_clinic_id = _difusao_by_clinic_id(db, [laudo.clinic_id])

    destinatarios: list[tuple[int, str | None, str]] = []
    ja_incluidos: set[int] = set()
    if named_partner_id is not None:
        destinatarios.append((named_partner_id, named_nome, ORIGEM_PARCEIRO_NOMEADO))
        ja_incluidos.add(named_partner_id)
    for partner in difusao_by_clinic_id.get(_to_optional_int(laudo.clinic_id) or -1, []):
        if int(partner.id) in ja_incluidos:
            continue
        ja_incluidos.add(int(partner.id))
        destinatarios.append((int(partner.id), partner.nome_exibicao, ORIGEM_PARCEIRO_VINCULO))

    exame_id = (exame_id_by_laudo_id or {}).get(int(laudo.id)) if exame_id_by_laudo_id else None
    if exame_id is None and destinatarios:
        exame = (
            db.query(Exame)
            .filter(Exame.laudo_id == laudo.id)
            .order_by(Exame.id.desc())
            .first()
        )
        exame_id = getattr(exame, "id", None)

    if liberados_by_exame_id is None:
        liberados_by_exame_id = _partners_liberados_by_exame_id(db, [exame_id] if exame_id else [])
    liberados = liberados_by_exame_id.get(int(exame_id), set()) if exame_id else set()

    destinos_veterinarios = [
        {
            "partner_id": partner_id,
            "nome": str(nome or "").strip() or None,
            "origem": origem,
            "liberado": partner_id in liberados,
        }
        for partner_id, nome, origem in destinatarios
    ]

    vet_available = bool(destinos_veterinarios)
    if portal_veterinario_liberado is None:
        portal_veterinario_liberado = any(item["liberado"] for item in destinos_veterinarios)

    pending_destinations: list[str] = []
    if clinic_available and not clinic_released:
        pending_destinations.append("clinica")
    if vet_available and not all(item["liberado"] for item in destinos_veterinarios):
        pending_destinations.append("veterinario_parceiro")
    return {
        "portal_clinica_disponivel": clinic_available,
        "portal_clinica_liberado": clinic_released,
        "portal_download_suspenso": laudo.portal_download_suspenso,
        "portal_veterinario_disponivel": vet_available,
        "portal_veterinario_liberado": bool(portal_veterinario_liberado),
        "portal_veterinarios_destinos": destinos_veterinarios,
        "portal_destinos_pendentes": pending_destinations,
        "portal_pode_liberar": bool(pending_destinations),
    }


def _upsert_portal_partner_release_target(
    db: Session,
    *,
    partner_id: int,
    exame_id: int,
    laudo_id: int,
    created_by_user_id: int | None,
    released_at: datetime,
    contexto: dict[str, Any],
) -> tuple[PortalPartnerReleaseTarget, bool]:
    target = (
        db.query(PortalPartnerReleaseTarget)
        .filter(
            PortalPartnerReleaseTarget.partner_id == partner_id,
            PortalPartnerReleaseTarget.exame_id == exame_id,
        )
        .first()
    )
    contexto_json = json.dumps(contexto or {}, ensure_ascii=False, default=str)
    if target is None:
        target = PortalPartnerReleaseTarget(
            partner_id=partner_id,
            exame_id=exame_id,
            laudo_id=laudo_id,
            permitir_download=True,
            released_at=released_at,
            created_by_user_id=created_by_user_id,
            contexto_json=contexto_json,
        )
        db.add(target)
        db.flush()
        return target, True

    was_inactive = target.revoked_at is not None
    target.laudo_id = laudo_id
    target.permitir_download = True
    target.contexto_json = contexto_json
    if target.created_by_user_id is None:
        target.created_by_user_id = created_by_user_id
    if was_inactive:
        target.revoked_at = None
        target.released_at = released_at
        target.downloaded_at = None
    return target, was_inactive


def _build_portal_release_success_message(
    *,
    clinic_released_now: bool,
    partner_released_now: bool,
    clinic_notification_destination: str | None,
    partner_notification_destination: str | None,
) -> str:
    if clinic_released_now and partner_released_now:
        if clinic_notification_destination and partner_notification_destination:
            return (
                "Laudo liberado no portal da clinica parceira e do veterinario parceiro. "
                f"Emails enviados para {clinic_notification_destination} e {partner_notification_destination}."
            )
        return "Laudo liberado no portal da clinica parceira e do veterinario parceiro."
    if clinic_released_now:
        if clinic_notification_destination:
            return f"Laudo liberado no portal da clinica parceira. Email enviado para {clinic_notification_destination}."
        return "Laudo liberado no portal da clinica parceira."
    if partner_released_now:
        if partner_notification_destination:
            return f"Laudo liberado no portal do veterinario parceiro. Email enviado para {partner_notification_destination}."
        return "Laudo liberado no portal do veterinario parceiro."
    return "Portal atualizado para os destinatarios ja vinculados."
