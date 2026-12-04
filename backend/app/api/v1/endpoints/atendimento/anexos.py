"""Listagem, upload, deduplicação, download e exclusão de anexos."""

import logging
from datetime import datetime
from typing import Optional

from fastapi import Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.portal_release import is_portal_released_status
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import AnexoAtendimento, AtendimentoClinico
from app.models.laudo import Exame
from app.models.user import User
from app.schemas.atendimento import AnexoPayload
from app.services.atendimento_upload_service import (
    AttachmentTooLargeError,
    AttachmentTypeError,
    build_upload_dedupe_key,
    calculate_attachment_sha256,
    remove_atendimento_attachment_file,
    store_atendimento_attachment_file,
)
from app.services.attachment_download_service import build_attachment_download_response

from . import adendos, arquivos_anexos
from . import exames as regras_exames
from .metricas_upload import (
    UPLOAD_DEDUPE_EVENT_COLLISION,
    UPLOAD_DEDUPE_EVENT_PRECHECK,
    UPLOAD_DEDUPE_EVENT_UPLOAD_NOVO,
)

logger = logging.getLogger(__package__)


def _find_existing_upload_anexo_by_dedupe_key(
    db: Session,
    *,
    atendimento_id: int,
    dedupe_key: str,
) -> Optional[AnexoAtendimento]:
    return (
        db.query(AnexoAtendimento)
        .filter(
            AnexoAtendimento.atendimento_id == atendimento_id,
            AnexoAtendimento.origem == "upload",
            AnexoAtendimento.dedupe_key == dedupe_key,
        )
        .order_by(AnexoAtendimento.id.desc())
        .first()
    )


def listar_anexos(
    atendimento_id: int,
    exame_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    query = db.query(AnexoAtendimento).filter(AnexoAtendimento.atendimento_id == atendimento_id)
    if exame_id is not None:
        query = query.filter(AnexoAtendimento.exame_id == exame_id)
    anexos = query.order_by(AnexoAtendimento.created_at.desc()).all()
    return {"items": [arquivos_anexos._serialize_anexo(a) for a in anexos]}


def criar_anexo(
    atendimento_id: int,
    payload: AnexoPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")
    if payload.exame_id:
        exame = (
            db.query(Exame)
            .filter(Exame.id == payload.exame_id, Exame.atendimento_id == atendimento_id)
            .first()
        )
        if not exame:
            raise HTTPException(status_code=404, detail="Exame nao encontrado para este atendimento.")
    adendo = adendos._carregar_adendo_do_atendimento(
        db,
        atendimento_id=atendimento_id,
        adendo_id=payload.evolucao_id,
    )

    anexo = AnexoAtendimento(
        atendimento_id=atendimento_id,
        exame_id=payload.exame_id,
        evolucao_id=adendo.id if adendo else None,
        tipo=payload.tipo,
        descricao=payload.descricao,
        url=payload.url,
        nome_original=payload.nome_original,
        tamanho=payload.tamanho,
        mime_type=payload.mime_type,
        origem="externo",
    )
    db.add(anexo)
    db.commit()
    db.refresh(anexo)

    return arquivos_anexos._serialize_anexo(anexo)


async def upload_anexo(
    atendimento_id: int,
    arquivo: UploadFile = File(...),
    tipo: str = Form(...),
    descricao: str = Form(""),
    exame_id: Optional[int] = Form(None),
    evolucao_id: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    exame = None
    if exame_id is not None:
        exame = db.query(Exame).filter(Exame.id == exame_id, Exame.atendimento_id == atendimento_id).first()
        if not exame:
            raise HTTPException(status_code=404, detail="Exame nao encontrado para este atendimento.")

    adendo = adendos._carregar_adendo_do_atendimento(
        db,
        atendimento_id=atendimento_id,
        adendo_id=evolucao_id,
    )

    content = await arquivo.read()
    if not content:
        logger.warning(
            "Upload de anexo rejeitado: arquivo vazio (atendimento_id=%s, user_id=%s, filename=%s)",
            atendimento_id,
            current_user.id,
            arquivo.filename,
        )
        raise HTTPException(status_code=400, detail="Arquivo vazio.")

    arquivo_hash = atendimento_api.calculate_attachment_sha256(content)
    dedupe_key = build_upload_dedupe_key(exame.id if exame else None, arquivo_hash)
    anexo_existente = _find_existing_upload_anexo_by_dedupe_key(
        db,
        atendimento_id=atendimento_id,
        dedupe_key=dedupe_key,
    )
    if anexo_existente:
        logger.info(
            "Upload de anexo deduplicado (atendimento_id=%s, exame_id=%s, user_id=%s, anexo_id=%s, dedupe_key=%s)",
            atendimento_id,
            exame.id if exame else None,
            current_user.id,
            anexo_existente.id,
            dedupe_key,
        )
        atendimento_api._registrar_upload_dedupe_metrica(
            db,
            atendimento=atendimento,
            evento=UPLOAD_DEDUPE_EVENT_PRECHECK,
            dedupe_key=dedupe_key,
        )
        # O dedupe e por (atendimento, exame, bytes). Quando o mesmo arquivo ja
        # existia solto e agora chega por um adendo, adota o anexo no adendo em
        # vez de devolver um adendo sem nada dentro.
        if adendo and not getattr(anexo_existente, "evolucao_id", None):
            anexo_existente.evolucao_id = adendo.id
            db.commit()
            db.refresh(anexo_existente)
        payload = arquivos_anexos._serialize_anexo(anexo_existente)
        payload["deduplicado"] = True
        return JSONResponse(status_code=status.HTTP_200_OK, content=payload)

    try:
        storage_path, normalized_name, normalized_mime_type = atendimento_api.store_atendimento_attachment_file(
            atendimento_id,
            arquivo.filename,
            content,
            arquivo.content_type,
        )
    except AttachmentTooLargeError as exc:
        logger.warning(
            "Upload de anexo rejeitado: arquivo acima do limite (atendimento_id=%s, user_id=%s, filename=%s, size_bytes=%s)",
            atendimento_id,
            current_user.id,
            arquivo.filename,
            len(content),
        )
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except AttachmentTypeError as exc:
        logger.warning(
            "Upload de anexo rejeitado: tipo invalido (atendimento_id=%s, user_id=%s, filename=%s, content_type=%s)",
            atendimento_id,
            current_user.id,
            arquivo.filename,
            arquivo.content_type,
        )
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        logger.exception(
            "Upload de anexo falhou por erro de storage (atendimento_id=%s, user_id=%s, filename=%s)",
            atendimento_id,
            current_user.id,
            arquivo.filename,
        )
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    anexo = AnexoAtendimento(
        atendimento_id=atendimento_id,
        exame_id=exame.id if exame else None,
        evolucao_id=adendo.id if adendo else None,
        tipo=(tipo or "documento").strip() or "documento",
        descricao=(descricao or "").strip() or None,
        url="",
        nome_original=normalized_name,
        tamanho=len(content),
        mime_type=normalized_mime_type,
        arquivo_hash=arquivo_hash,
        dedupe_key=dedupe_key,
        caminho_arquivo=storage_path,
        origem="upload",
    )
    db.add(anexo)
    try:
        db.flush()
        anexo.url = f"/api/v1/atendimentos/anexos/{anexo.id}/arquivo"

        if exame and not regras_exames._status_exame_regressao_bloqueada(exame.status):
            exame.status = "Em andamento"
        if exame and not exame.data_resultado:
            exame.data_resultado = datetime.now()

        db.commit()
        db.refresh(anexo)

        atendimento_api._registrar_upload_dedupe_metrica(
            db,
            atendimento=atendimento,
            evento=UPLOAD_DEDUPE_EVENT_UPLOAD_NOVO,
            dedupe_key=dedupe_key,
        )
        payload = arquivos_anexos._serialize_anexo(anexo)
        payload["deduplicado"] = False
        return payload
    except IntegrityError:
        db.rollback()
        atendimento_api.remove_atendimento_attachment_file(storage_path)
        anexo_concorrente = _find_existing_upload_anexo_by_dedupe_key(
            db,
            atendimento_id=atendimento_id,
            dedupe_key=dedupe_key,
        )
        if anexo_concorrente:
            logger.info(
                "Upload deduplicado por corrida de concorrencia (atendimento_id=%s, exame_id=%s, user_id=%s, anexo_id=%s, dedupe_key=%s)",
                atendimento_id,
                exame.id if exame else None,
                current_user.id,
                anexo_concorrente.id,
                dedupe_key,
            )
            atendimento_api._registrar_upload_dedupe_metrica(
                db,
                atendimento=atendimento,
                evento=UPLOAD_DEDUPE_EVENT_COLLISION,
                dedupe_key=dedupe_key,
            )
            payload = arquivos_anexos._serialize_anexo(anexo_concorrente)
            payload["deduplicado"] = True
            return JSONResponse(status_code=status.HTTP_200_OK, content=payload)

        logger.exception(
            "Falha ao resolver colisao de upload por dedupe_key (atendimento_id=%s, exame_id=%s, user_id=%s, dedupe_key=%s)",
            atendimento_id,
            exame.id if exame else None,
            current_user.id,
            dedupe_key,
        )
        raise HTTPException(status_code=409, detail="Conflito ao processar upload duplicado. Tente novamente.")


def baixar_arquivo_anexo(
    anexo_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    anexo = db.query(AnexoAtendimento).filter(AnexoAtendimento.id == anexo_id).first()
    if not anexo:
        raise HTTPException(status_code=404, detail="Anexo nao encontrado.")
    return build_attachment_download_response(
        anexo,
        missing_detail="Arquivo nao encontrado no armazenamento.",
    )


def excluir_anexo(
    anexo_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    anexo = db.query(AnexoAtendimento).filter(AnexoAtendimento.id == anexo_id).first()
    if not anexo:
        raise HTTPException(status_code=404, detail="Anexo nao encontrado.")

    if anexo.exame_id and arquivos_anexos._anexo_eh_pdf(anexo):
        exame = db.query(Exame).filter(Exame.id == anexo.exame_id).first()
        if exame and is_portal_released_status(exame.status):
            outros_pdfs = (
                db.query(AnexoAtendimento)
                .filter(AnexoAtendimento.exame_id == exame.id, AnexoAtendimento.id != anexo.id)
                .all()
            )
            if not any(arquivos_anexos._anexo_eh_pdf(outro) for outro in outros_pdfs):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"O exame #{exame.id} esta liberado no portal da clinica parceira e este "
                        "e o unico PDF vinculado. Revogue a liberacao antes de excluir este anexo."
                    ),
                )

    arquivos_anexos._excluir_anexo_registro(db, anexo)
    db.commit()
    return {"message": "Anexo removido com sucesso.", "id": anexo_id}
