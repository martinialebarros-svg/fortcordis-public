"""Templates e documentos do atendimento, persistência e restauração."""

from typing import List, Optional

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import AtendimentoClinico, DocumentoAtendimento
from app.models.user import User
from app.schemas.atendimento import (
    DocumentoAtendimentoCreatePayload,
    DocumentoAtendimentoUpdatePayload,
    DocumentoTemplatePayload,
)
from app.services.atendimento.document_context_service import (
    carregar_contexto_entidades_documento as carregar_contexto_entidades_documento_service,
)
from app.services.atendimento.document_context_service import (
    identificar_variaveis_vazias as identificar_variaveis_vazias_service,
)
from app.services.atendimento.document_context_service import (
    montar_contexto_template_documento as montar_contexto_template_documento_service,
)
from app.services.atendimento.document_context_service import (
    renderizar_template_documento as renderizar_template_documento_service,
)
from app.services.atendimento.document_crud_service import (
    agora_documento,
    auditar_documento,
)
from app.services.atendimento.document_crud_service import (
    atualizar_documento_atendimento as atualizar_documento_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    excluir_documento_atendimento as excluir_documento_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    listar_documentos_atendimento as listar_documentos_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    restaurar_documento_atendimento as restaurar_documento_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    serializar_documento_atendimento as serializar_documento_atendimento_service,
)
from app.services.atendimento.document_template_crud_service import (
    atualizar_template_documento,
    criar_template_documento,
    desativar_template_documento,
    listar_templates_documento,
    obter_template_documento_ou_404,
    restaurar_template_documento,
)



def listar_templates_documentos_atendimento(
    include_inactive: int = 0,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return listar_templates_documento(
        db,
        include_inactive=include_inactive,
        search=search,
    )


def criar_template_documento_atendimento(
    payload: DocumentoTemplatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return criar_template_documento(
        db,
        payload,
        criado_por_id=current_user.id,
        criado_por_nome=current_user.nome,
    )


def atualizar_template_documento_atendimento(
    template_id: int,
    payload: DocumentoTemplatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return atualizar_template_documento(db, template_id, payload)


def desativar_template_documento_atendimento(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return desativar_template_documento(db, template_id)


def restaurar_template_documento_atendimento(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return restaurar_template_documento(db, template_id)


def listar_documentos_atendimento(
    atendimento_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")
    return listar_documentos_atendimento_service(db, atendimento_id)


def criar_documento_atendimento(
    atendimento_id: int,
    payload: DocumentoAtendimentoCreatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).with_for_update().first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    paciente, tutor, clinica = carregar_contexto_entidades_documento_service(db, atendimento)
    branding = atendimento_api._obter_branding_pdf_documento(db, current_user)
    contexto = montar_contexto_template_documento_service(atendimento, paciente, tutor, clinica, branding)

    template = None
    titulo_base = ""
    corpo_base = ""
    if payload.template_id:
        template = obter_template_documento_ou_404(db, payload.template_id)
        if template.ativo != 1:
            raise HTTPException(status_code=422, detail="Template inativo nao pode gerar novo documento.")
        titulo_base = renderizar_template_documento_service(template.titulo_padrao or "", contexto)
        corpo_base = renderizar_template_documento_service(template.corpo_template or "", contexto)

    titulo = (payload.titulo or "").strip() or titulo_base
    corpo = (payload.corpo or "").strip() or corpo_base
    if not titulo or not corpo:
        raise HTTPException(status_code=422, detail="Informe um template ativo ou preencha titulo e corpo do documento.")

    variaveis_vazias: List[str] = []
    if template and titulo == titulo_base and corpo == corpo_base:
        # So reporta "vazias" quando o documento salvo e realmente o texto
        # renderizado do template sem sobrescrita pelo chamador - senao a
        # analise descreveria placeholders que nem estao no texto final.
        variaveis_vazias = sorted(
            set(
                identificar_variaveis_vazias_service(template.titulo_padrao or "", contexto)
                + identificar_variaveis_vazias_service(template.corpo_template or "", contexto)
            )
        )

    documento = DocumentoAtendimento(
        atendimento_id=atendimento.id,
        template_id=template.id if template else None,
        titulo=titulo,
        corpo=corpo,
        status="rascunho",
        criado_por_id=current_user.id,
        criado_por_nome=current_user.nome,
        created_at=agora_documento(),
        updated_at=agora_documento(),
    )
    db.add(documento)
    atendimento.updated_at = agora_documento()
    auditar_documento(db, documento, "DOCUMENTO_ATENDIMENTO_CRIADO", current_user=current_user,
                      request=request, detalhes={"titulo": titulo, "corpo": corpo})
    db.commit()
    db.refresh(documento)
    resultado = serializar_documento_atendimento_service(documento)
    if variaveis_vazias:
        resultado["variaveis_vazias"] = variaveis_vazias
    return resultado


def atualizar_documento_atendimento(
    atendimento_id: int,
    documento_id: int,
    payload: DocumentoAtendimentoUpdatePayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")
    return atualizar_documento_atendimento_service(
        db,
        atendimento,
        atendimento_id,
        documento_id,
        payload,
        current_user=current_user,
        request=request,
    )


def excluir_documento_atendimento(
    atendimento_id: int,
    documento_id: int,
    request: Request,
    versao: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return excluir_documento_atendimento_service(
        db, atendimento_id, documento_id, current_user=current_user, request=request, versao=versao
    )


def restaurar_documento_atendimento(
    atendimento_id: int, documento_id: int, payload: DocumentoAtendimentoUpdatePayload,
    request: Request, db: Session = Depends(get_db), current_user: User = Depends(get_current_user),
):
    return restaurar_documento_atendimento_service(
        db, atendimento_id, documento_id, current_user=current_user, versao=payload.versao, request=request
    )
