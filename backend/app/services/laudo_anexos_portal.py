"""Anexos do laudo no portal: a origem dos anexos que o portal publica, a busca
do anexo do laudo e do atendimento a que ele pertence, e o vínculo do PDF
externo do eletrocardiograma ao portal.

Antes ficavam em app/api/v1/endpoints/laudos.py, que continua reexportando
todos os nomes; o texto de cada função é o mesmo.
"""

from sqlalchemy.orm import Session

from app.models.atendimento_clinico import AnexoAtendimento, AtendimentoClinico
from app.models.laudo import Exame, Laudo
from app.services.atendimento_upload_service import build_upload_dedupe_key


PORTAL_LAUDO_ATTACHMENT_ORIGIN = "portal_laudo"


ELETROCARDIOGRAMA_UPLOAD_ATTACHMENT_DESCRIPTION = "PDF do eletrocardiograma."


def _resolver_atendimento_id_para_anexo_portal(
    db: Session,
    laudo: Laudo,
    exame: Exame,
) -> int:
    if exame.atendimento_id:
        return int(exame.atendimento_id)

    if laudo.agendamento_id:
        atendimento = (
            db.query(AtendimentoClinico)
            .filter(
                AtendimentoClinico.agendamento_id == laudo.agendamento_id,
                AtendimentoClinico.paciente_id == laudo.paciente_id,
            )
            .order_by(AtendimentoClinico.id.desc())
            .first()
        )
        if atendimento:
            exame.atendimento_id = atendimento.id
            return int(atendimento.id)

    return 0


def _buscar_anexo_portal_laudo_existente(
    db: Session,
    *,
    exame_id: int,
    dedupe_key: str,
) -> AnexoAtendimento | None:
    return (
        db.query(AnexoAtendimento)
        .filter(
            AnexoAtendimento.exame_id == exame_id,
            AnexoAtendimento.origem == PORTAL_LAUDO_ATTACHMENT_ORIGIN,
            AnexoAtendimento.dedupe_key == dedupe_key,
        )
        .order_by(AnexoAtendimento.id.desc())
        .first()
    )


def _buscar_anexo_portal_laudo_atual(
    db: Session,
    *,
    exame_id: int,
) -> AnexoAtendimento | None:
    return (
        db.query(AnexoAtendimento)
        .filter(
            AnexoAtendimento.exame_id == exame_id,
            AnexoAtendimento.origem == PORTAL_LAUDO_ATTACHMENT_ORIGIN,
        )
        .order_by(AnexoAtendimento.id.desc())
        .first()
    )


def _resolver_atendimento_id_para_anexo_laudo(
    db: Session,
    *,
    laudo: Laudo,
    anexo: AnexoAtendimento | None = None,
    exame: Exame | None = None,
) -> int:
    if anexo and anexo.atendimento_id is not None:
        return int(anexo.atendimento_id)

    if exame and exame.atendimento_id is not None:
        return int(exame.atendimento_id)

    if laudo.agendamento_id and laudo.paciente_id:
        atendimento = (
            db.query(AtendimentoClinico)
            .filter(
                AtendimentoClinico.agendamento_id == laudo.agendamento_id,
                AtendimentoClinico.paciente_id == laudo.paciente_id,
            )
            .order_by(AtendimentoClinico.id.desc())
            .first()
        )
        if atendimento:
            return int(atendimento.id)

    return 0


def _vincular_pdf_externo_ao_portal(
    db: Session,
    *,
    laudo: Laudo,
    exame: Exame,
    anexo: AnexoAtendimento,
) -> AnexoAtendimento:
    if not exame.id:
        db.flush()

    atendimento_id = _resolver_atendimento_id_para_anexo_portal(db, laudo, exame)
    anexo.atendimento_id = atendimento_id
    anexo.exame_id = exame.id
    anexo.tipo = "documento"
    anexo.descricao = ELETROCARDIOGRAMA_UPLOAD_ATTACHMENT_DESCRIPTION
    anexo.mime_type = anexo.mime_type or "application/pdf"
    anexo.origem = PORTAL_LAUDO_ATTACHMENT_ORIGIN
    if anexo.arquivo_hash:
        anexo.dedupe_key = build_upload_dedupe_key(exame.id, anexo.arquivo_hash)
    anexo.url = f"/api/v1/portal/anexos/{anexo.id}/arquivo"
    return anexo
