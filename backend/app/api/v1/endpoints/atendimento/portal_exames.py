"""Liberação e revogação de exames no portal da clínica e sua auditoria."""

import unicodedata
from datetime import datetime
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.portal_release import PORTAL_RELEASED_STATUS, is_portal_released_status
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import AnexoAtendimento, AtendimentoClinico
from app.models.laudo import Exame
from app.models.user import User
from app.services.attachment_download_service import (
    attachment_has_download_source,
    attachment_is_verified_pdf,
)
from app.services.portal_clinic_device_trust_service import revoke_trusts_for_exam
from app.services.portal_clinic_exam_link_service import revoke_links_for_exam

from . import arquivos_anexos, datas
from . import exames as regras_exames

PORTAL_EXAME_RELEASE_MESSAGE = "Exame liberado no portal da clinica parceira."


def _normalizar_tipo_exame_portal_externo(value: Optional[str]) -> str:
    raw = (value or "").strip()
    if not raw:
        return "Exame"
    normalizado = unicodedata.normalize("NFKD", raw).encode("ascii", "ignore").decode("ascii")
    normalizado = " ".join(normalizado.lower().split())
    if normalizado in {"ecg", "eletro", "eletrocardiograma"} or "eletrocardio" in normalizado:
        return "Eletrocardiograma"
    return raw


def _auditar_transicao_exame_portal(
    *,
    current_user: User,
    exame: Exame,
    acao: str,
    descricao: str,
    status_anterior: str,
    request: Optional[Request] = None,
) -> None:
    """Auditoria best-effort da liberacao e da revogacao no portal."""
    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="exame",
        entidade_id=exame.id,
        acao=acao,
        descricao=descricao,
        detalhes={
            "atendimento_id": exame.atendimento_id,
            "paciente_id": exame.paciente_id,
            "status_anterior": status_anterior,
            "status_atual": exame.status,
        },
        request=request,
    )


def liberar_exame_no_portal(
    exame_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    exame = db.query(Exame).filter(Exame.id == exame_id).first()
    if not exame:
        raise HTTPException(status_code=404, detail="Exame nao encontrado.")
    if not exame.atendimento_id:
        raise HTTPException(status_code=422, detail="Exame sem atendimento vinculado.")

    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == exame.atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento do exame nao encontrado.")
    if not atendimento.clinica_id:
        raise HTTPException(status_code=422, detail="Vincule uma clinica ao atendimento antes de liberar no portal.")
    if not exame.paciente_id:
        raise HTTPException(status_code=422, detail="Exame sem paciente vinculado.")

    if is_portal_released_status(exame.status):
        # Idempotente: chamar liberar de novo enquanto ja liberado nao pode
        # reprocessar - reescreveria observacoes_pre_portal com a propria
        # mensagem fixa (ja ocorreu com duplo clique/retry de rede antes
        # desta guarda), perdendo o texto original para sempre no revogar.
        anexos_atuais = (
            db.query(AnexoAtendimento)
            .filter(AnexoAtendimento.exame_id == exame.id)
            .order_by(AnexoAtendimento.created_at.desc(), AnexoAtendimento.id.desc())
            .all()
        )
        return {
            "message": "Exame ja estava liberado no portal da clinica parceira.",
            "exame_id": exame.id,
            "paciente_id": exame.paciente_id,
            "atendimento_id": exame.atendimento_id,
            "clinic_id": atendimento.clinica_id,
            "status": exame.status,
            "released_at": datas._to_operational_iso(exame.data_resultado),
            "exame": {
                **regras_exames._map_exame(exame),
                "anexos_resultado": [arquivos_anexos._serialize_anexo(anexo) for anexo in anexos_atuais],
            },
        }

    anexos = (
        db.query(AnexoAtendimento)
        .filter(AnexoAtendimento.exame_id == exame.id)
        .order_by(AnexoAtendimento.created_at.desc(), AnexoAtendimento.id.desc())
        .all()
    )
    # _anexo_eh_pdf sozinho so confere mime_type/extensao - campos que o
    # cliente controla ao criar um anexo "externo" (POST /{id}/anexos, sem
    # upload real). attachment_has_download_source confirma que existe de
    # fato algo baixavel (arquivo local ou URL remota valida) antes de
    # liberar o exame como "resultado disponivel" para o portal externo.
    # attachment_is_verified_pdf vai alem: confirma os bytes magicos "%PDF-"
    # no CONTEUDO real (nao so que existe algo baixavel) - um arquivo
    # renomeado para .pdf sem ser um PDF de verdade nao passa por essa
    # checagem extra.
    if not any(
        arquivos_anexos._anexo_eh_pdf(anexo) and attachment_has_download_source(anexo) and attachment_is_verified_pdf(anexo)
        for anexo in anexos
    ):
        raise HTTPException(status_code=422, detail="Anexe o PDF do resultado antes de liberar no portal.")

    released_at = datetime.now()
    status_anterior = exame.status or ""
    exame.tipo_exame = _normalizar_tipo_exame_portal_externo(exame.tipo_exame)
    if exame.tipo_exame == "Eletrocardiograma" and not (exame.categoria_exame or "").strip():
        exame.categoria_exame = "Cardiologia"
    exame.status = PORTAL_RELEASED_STATUS
    exame.data_resultado = released_at
    exame.observacoes_pre_portal = exame.observacoes or ""
    exame.observacoes = PORTAL_EXAME_RELEASE_MESSAGE
    exame.visualizado_portal_em = None
    if not exame.criado_por_id:
        exame.criado_por_id = getattr(current_user, "id", None)
    if not exame.criado_por_nome:
        exame.criado_por_nome = getattr(current_user, "nome", None)

    db.commit()
    db.refresh(exame)
    anexos_atualizados = (
        db.query(AnexoAtendimento)
        .filter(AnexoAtendimento.exame_id == exame.id)
        .order_by(AnexoAtendimento.created_at.desc(), AnexoAtendimento.id.desc())
        .all()
    )
    exame_payload = {
        **regras_exames._map_exame(exame),
        "anexos_resultado": [arquivos_anexos._serialize_anexo(anexo) for anexo in anexos_atualizados],
    }
    atendimento_api._auditar_transicao_exame_portal(
        current_user=current_user,
        exame=exame,
        acao="LIBERAR_EXAME_PORTAL",
        descricao=f"Exame #{exame.id} liberado no portal da clinica parceira.",
        status_anterior=status_anterior,
        request=request,
    )
    return {
        "message": "Exame liberado no portal da clinica parceira.",
        "exame_id": exame.id,
        "paciente_id": exame.paciente_id,
        "atendimento_id": exame.atendimento_id,
        "clinic_id": atendimento.clinica_id,
        "status": exame.status,
        "released_at": datas._to_operational_iso(exame.data_resultado),
        "exame": exame_payload,
    }


def revogar_liberacao_exame_no_portal(
    exame_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    exame = db.query(Exame).filter(Exame.id == exame_id).first()
    if not exame:
        raise HTTPException(status_code=404, detail="Exame nao encontrado.")
    if not is_portal_released_status(exame.status):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este exame nao esta liberado no portal.",
        )

    status_anterior = exame.status or ""
    total_anexos = (
        db.query(AnexoAtendimento).filter(AnexoAtendimento.exame_id == exame.id).count()
    )
    exame.status = regras_exames._derivar_status_exame(
        status_atual=None,
        resultado=exame.resultado,
        total_anexos=total_anexos,
    )
    if (exame.observacoes or "").strip() == PORTAL_EXAME_RELEASE_MESSAGE:
        exame.observacoes = exame.observacoes_pre_portal or ""
    exame.observacoes_pre_portal = None
    exame.visualizado_portal_em = None

    # O link direto enviado no WhatsApp da clinica nao pode sobreviver a
    # despublicacao do exame. O endpoint publico ja reconfere o status a cada
    # abertura e falharia de qualquer forma; revogar aqui deixa o corte
    # explicito e auditavel, em vez de depender so daquela checagem.
    # A confianca do dispositivo e revogada ANTES dos links: ela e localizada
    # pelo `origin_exam_link_id`, entao precisa das linhas ainda identificaveis.
    dispositivos_revogados = revoke_trusts_for_exam(db, exame.id, motivo="liberacao_revogada")
    links_revogados = revoke_links_for_exam(db, exame.id, motivo="liberacao_revogada")

    db.commit()
    db.refresh(exame)

    anexos_atualizados = (
        db.query(AnexoAtendimento)
        .filter(AnexoAtendimento.exame_id == exame.id)
        .order_by(AnexoAtendimento.created_at.desc(), AnexoAtendimento.id.desc())
        .all()
    )
    atendimento_api._auditar_transicao_exame_portal(
        current_user=current_user,
        exame=exame,
        acao="REVOGAR_EXAME_PORTAL",
        descricao=f"Liberacao do exame #{exame.id} no portal foi revogada.",
        status_anterior=status_anterior,
        request=request,
    )
    return {
        "message": "Liberacao do exame no portal revogada.",
        "exame_id": exame.id,
        "paciente_id": exame.paciente_id,
        "atendimento_id": exame.atendimento_id,
        "status": exame.status,
        "status_anterior": status_anterior,
        "links_revogados": links_revogados,
        "dispositivos_revogados": dispositivos_revogados,
        "exame": {
            **regras_exames._map_exame(exame),
            "anexos_resultado": [arquivos_anexos._serialize_anexo(anexo) for anexo in anexos_atualizados],
        },
    }
