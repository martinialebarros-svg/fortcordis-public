"""Marcação do texto clínico, composição e emissão de documentos em PDF."""

import os
import re
import tempfile
from io import BytesIO
from typing import Any, Dict, List, Optional

from fastapi import Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.db.database import get_db
from app.models.atendimento_clinico import AtendimentoClinico, DocumentoAtendimento
from app.models.clinica import Clinica
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.services.atendimento.document_context_service import (
    atualizar_documento_template_se_contexto_mudou as atualizar_documento_template_se_contexto_mudou_service,
)
from app.services.atendimento.document_crud_service import (
    agora_documento,
    auditar_documento,
    validar_documento_ativo,
    validar_versao_documento,
)
from app.services.atendimento.document_crud_service import (
    obter_documento_atendimento_ou_404 as obter_documento_atendimento_ou_404_service,
)
from app.utils.pdf_laudo import (
    create_pdf_styles,
    criar_cabecalho,
    criar_secao_assinatura,
    footer_todas_paginas,
)

from . import pdf_comum

_DOCUMENTO_PDF_NEGRITO_RE = re.compile(r"\*\*(.+?)\*\*")

_DOCUMENTO_PDF_ITALICO_RE = re.compile(r"\*(.+?)\*")


def _renderizar_linha_documento_pdf(linha: str) -> str:
    """Aplica a marcacao markdown-lite (**negrito**, *italico*, "- item") de
    um bloco de corpo de documento clinico, escapando o texto ANTES de
    inserir qualquer tag real do ReportLab (o `**`/`*`/`-` do usuario nao sao
    caracteres XML-especiais, entao a ordem escape-depois-marca e segura)."""
    escapada = pdf_comum._pdf_escape(linha)
    formatada = _DOCUMENTO_PDF_NEGRITO_RE.sub(r"<b>\1</b>", escapada)
    formatada = _DOCUMENTO_PDF_ITALICO_RE.sub(r"<i>\1</i>", formatada)
    sem_espacos_iniciais = formatada.lstrip()
    if sem_espacos_iniciais.startswith("- "):
        indentacao = formatada[: len(formatada) - len(sem_espacos_iniciais)]
        formatada = f"{indentacao}• {sem_espacos_iniciais[2:]}"
    return formatada


def _texto_pdf_html_documento(value: Any, fallback: str = "-") -> str:
    """Igual a `_texto_pdf_html`, mas so para o corpo de documentos/templates
    clinicos: tambem converte **negrito**, *italico* e linhas "- item" para
    as tags equivalentes do ReportLab. Uso restrito a esse contexto para nao
    mudar o comportamento dos outros ~7 lugares que chamam `_texto_pdf_html`
    (orientacoes de prescricao, contexto clinico, etc.) - la, um asterisco
    digitado a toa nao deveria virar negrito de surpresa."""
    texto = str(value or "").strip()
    if not texto:
        return fallback
    linhas = texto.replace("\r\n", "\n").split("\n")
    return "<br/>".join(_renderizar_linha_documento_pdf(linha) for linha in linhas)


def _atualizar_documento_template_se_contexto_mudou(
    db: Session,
    atendimento: AtendimentoClinico,
    documento: DocumentoAtendimento,
    branding: Dict[str, Any],
) -> tuple[Optional[Paciente], Optional[Tutor], Optional[Clinica]]:
    return atualizar_documento_template_se_contexto_mudou_service(
        db,
        atendimento,
        documento,
        branding,
    )


def _gerar_pdf_documento_atendimento_bytes(
    atendimento: AtendimentoClinico,
    paciente: Optional[Paciente],
    tutor: Optional[Tutor],
    clinica: Optional[Clinica],
    documento: DocumentoAtendimento,
    *,
    nome_veterinario: str = "",
    crmv: str = "",
    logomarca_bytes: Optional[bytes] = None,
    assinatura_bytes: Optional[bytes] = None,
    texto_rodape: Optional[str] = None,
) -> bytes:
    styles = create_pdf_styles()
    corpo_style = ParagraphStyle(
        "DocumentoAtendimentoCorpo",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10.8,
        leading=16,
        textColor=colors.HexColor("#111827"),
        spaceAfter=0,
    )
    dados_pdf = pdf_comum._montar_dados_pdf_documento(
        atendimento,
        paciente,
        tutor,
        clinica,
        nome_veterinario,
    )

    temp_files: List[str] = []
    try:
        temp_logo_path = None
        temp_assinatura_path = None
        if logomarca_bytes:
            temp_logo = tempfile.NamedTemporaryFile(delete=False, suffix=".png")
            temp_logo.write(logomarca_bytes)
            temp_logo.close()
            temp_logo_path = temp_logo.name
            temp_files.append(temp_logo_path)
        if assinatura_bytes:
            temp_assinatura = tempfile.NamedTemporaryFile(delete=False, suffix=".png")
            temp_assinatura.write(assinatura_bytes)
            temp_assinatura.close()
            temp_assinatura_path = temp_assinatura.name
            temp_files.append(temp_assinatura_path)

        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=15 * mm,
            rightMargin=15 * mm,
            topMargin=15 * mm,
            bottomMargin=15 * mm,
            title=documento.titulo or f"Documento - Atendimento {atendimento.id}",
        )

        story: List[Any] = []
        story.extend(
            criar_cabecalho(
                dados_pdf,
                temp_logo_path=temp_logo_path,
                titulo_principal=(documento.titulo or "Documento Clinico").upper(),
                mostrar_linha_ritmo=False,
                label_data_exame="Data",
            )
        )

        blocos = [bloco.strip() for bloco in re.split(r"\n\s*\n", documento.corpo or "") if bloco.strip()]
        if not blocos:
            blocos = ["Sem conteudo registrado."]
        for bloco in blocos:
            story.append(Paragraph(_texto_pdf_html_documento(bloco, ""), corpo_style))
            story.append(Spacer(1, 4 * mm))

        if nome_veterinario:
            story.extend(
                criar_secao_assinatura(
                    nome_veterinario,
                    crmv=crmv,
                    temp_assinatura_path=temp_assinatura_path,
                )
            )

        def add_footer(canvas_obj, pdf_doc):
            footer_todas_paginas(canvas_obj, pdf_doc, texto_rodape)

        doc.build(story, onFirstPage=add_footer, onLaterPages=add_footer)
        pdf = buffer.getvalue()
        buffer.close()
        return pdf
    finally:
        for temp_file in temp_files:
            try:
                os.unlink(temp_file)
            except OSError:
                pass


def gerar_pdf_documento_atendimento(
    atendimento_id: int,
    documento_id: int,
    request: Request,
    versao: Optional[str] = None,
    db: Session = Depends(get_db),
):
    current_user = atendimento_api._autenticar_usuario_pdf(request, db)
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    branding = atendimento_api._obter_branding_pdf_documento(db, current_user)
    documento = obter_documento_atendimento_ou_404_service(db, atendimento_id, documento_id, bloquear=True)
    validar_versao_documento(documento, versao)
    validar_documento_ativo(documento)
    paciente, tutor, clinica = atualizar_documento_template_se_contexto_mudou_service(
        db,
        atendimento,
        documento,
        branding,
    )
    pdf_bytes = _gerar_pdf_documento_atendimento_bytes(
        atendimento,
        paciente,
        tutor,
        clinica,
        documento,
        nome_veterinario=branding["nome_veterinario"],
        crmv=branding["crmv"],
        logomarca_bytes=branding["logomarca_bytes"],
        assinatura_bytes=branding["assinatura_bytes"],
        texto_rodape=branding["texto_rodape"],
    )

    documento.status = "emitido"
    documento.emitido_at = agora_documento()
    documento.updated_at = agora_documento()
    auditar_documento(db, documento, "DOCUMENTO_ATENDIMENTO_PDF_GERADO", current_user=current_user,
                      request=request, detalhes={"titulo": documento.titulo, "corpo": documento.corpo,
                                               "pdf_bytes": len(pdf_bytes), "emitido_at": documento.emitido_at})
    db.commit()

    paciente_nome = pdf_comum._nome_arquivo_limpo(paciente.nome if paciente else "", f"paciente_{atendimento.paciente_id}")
    titulo = pdf_comum._nome_arquivo_limpo(documento.titulo or "", f"documento_{documento.id}")
    filename = f"{titulo}_atendimento_{atendimento.id}_{paciente_nome}.pdf"
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers=pdf_comum._headers_download_pdf(filename),
    )
