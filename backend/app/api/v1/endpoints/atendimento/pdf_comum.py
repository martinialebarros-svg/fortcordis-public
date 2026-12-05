"""Autenticação de downloads, identidade visual, cabeçalho e formatação dos PDFs."""

import re
from typing import Any, Dict, Optional
from xml.sax.saxutils import escape as xml_escape

from fastapi import HTTPException, Request, status
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, Spacer
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.models.atendimento_clinico import AtendimentoClinico
from app.models.clinica import Clinica
from app.models.configuracao import Configuracao, ConfiguracaoUsuario
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.models.user import User
from app.utils.paciente_helpers import normalizar_sexo_paciente
from app.utils.paciente_idade import idade_do_paciente

from . import datas
from . import prescricoes as regras_prescricao


def _nome_arquivo_limpo(raw: str, fallback: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", (raw or "").strip()).strip("_")
    return cleaned or fallback


def _headers_download_pdf(filename: str) -> Dict[str, str]:
    return {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "Pragma": "no-cache",
        "Expires": "0",
    }


def _pdf_escape(value: Any) -> str:
    if value is None:
        return ""
    return xml_escape(str(value))


def _texto_pdf_html(value: Any, fallback: str = "-") -> str:
    texto = str(value or "").strip()
    if not texto:
        return fallback
    return _pdf_escape(texto).replace("\r\n", "\n").replace("\n", "<br/>")


def _formatar_moeda_brl(value: Any) -> str:
    if value in (None, ""):
        return "-"
    try:
        numero = float(value)
    except Exception:
        return str(value)
    formatado = f"{numero:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {formatado}"


def _obter_branding_pdf_documento(
    db: Session,
    current_user: User,
) -> Dict[str, Any]:
    config_sistema = None
    config_usuario = None
    try:
        config_sistema = db.query(Configuracao).first()
    except Exception:
        db.rollback()
    try:
        config_usuario = db.query(ConfiguracaoUsuario).filter(
            ConfiguracaoUsuario.user_id == current_user.id
        ).first()
    except Exception:
        db.rollback()

    logomarca_bytes = None
    assinatura_bytes = None
    texto_rodape = None
    crmv = ""

    if config_sistema:
        if config_sistema.mostrar_logomarca and config_sistema.logomarca_dados:
            logomarca_bytes = config_sistema.logomarca_dados
        texto_rodape = config_sistema.texto_rodape_laudo

    if config_usuario and config_usuario.assinatura_dados:
        assinatura_bytes = config_usuario.assinatura_dados
    elif config_sistema and config_sistema.mostrar_assinatura and config_sistema.assinatura_dados:
        assinatura_bytes = config_sistema.assinatura_dados

    if config_usuario and config_usuario.crmv:
        crmv = config_usuario.crmv

    return {
        "nome_veterinario": current_user.nome or "",
        "crmv": crmv,
        "logomarca_bytes": logomarca_bytes,
        "assinatura_bytes": assinatura_bytes,
        "texto_rodape": texto_rodape,
    }


def _montar_dados_pdf_documento(
    atendimento: AtendimentoClinico,
    paciente: Optional[Paciente],
    tutor: Optional[Tutor],
    clinica: Optional[Clinica],
    nome_veterinario: str,
) -> Dict[str, Any]:
    peso = regras_prescricao._resolver_peso_referencia(atendimento, paciente)
    return {
        "paciente": {
            "nome": paciente.nome if paciente else "N/A",
            "especie": paciente.especie if paciente else (atendimento.especie or ""),
            "raca": paciente.raca if paciente else "",
            "sexo": normalizar_sexo_paciente(paciente.sexo if paciente else ""),
            "idade": idade_do_paciente(paciente, data_referencia=atendimento.data_atendimento),
            "peso": f"{peso:.1f}" if peso is not None else "",
            "tutor": tutor.nome if tutor else "",
            "solicitante": atendimento.criado_por_nome or nome_veterinario or "",
            "data_exame": datas._formatar_data_curta(atendimento.data_atendimento),
        },
        "clinica": clinica.nome if clinica else "",
    }


def _autenticar_usuario_pdf(
    request: Request,
    db: Session,
) -> User:
    if "access_token" in request.query_params:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nao use access_token na URL. Use Authorization: Bearer <token>.",
        )

    # PDFs must validate the same provider/session and local permissions as the
    # rest of Atendimento. Pass token explicitly: this is a direct call, so
    # FastAPI does not resolve the Depends default for us.
    return get_current_user(request=request, token=None, db=db)


def _montar_story_cabecalho_atendimento(
    atendimento: AtendimentoClinico,
    paciente: Optional[Paciente],
    tutor: Optional[Tutor],
    clinica: Optional[Clinica],
    titulo: str,
) -> list:
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "AtendimentoPdfTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=16,
        spaceAfter=8,
    )
    normal = ParagraphStyle(
        "AtendimentoPdfNormal",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=10,
        leading=13,
    )

    story: list = []
    story.append(Paragraph(titulo, title_style))
    story.append(Paragraph(f"<b>Atendimento:</b> #{atendimento.id}", normal))
    story.append(Paragraph(f"<b>Data:</b> {datas._formatar_data_hora(atendimento.data_atendimento)}", normal))
    story.append(Paragraph(f"<b>Status:</b> {atendimento.status or '-'}", normal))
    story.append(Paragraph(f"<b>Paciente:</b> {(paciente.nome if paciente else '-')}", normal))
    story.append(Paragraph(f"<b>Tutor:</b> {(tutor.nome if tutor else '-')}", normal))
    story.append(Paragraph(f"<b>Clinica:</b> {(clinica.nome if clinica else '-')}", normal))
    story.append(Paragraph(f"<b>Veterinario:</b> {atendimento.criado_por_nome or '-'}", normal))
    story.append(Spacer(1, 4 * mm))
    return story
