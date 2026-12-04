"""Composição e download da solicitação de exames em PDF."""

import os
import tempfile
from datetime import datetime
from io import BytesIO
from typing import Any, List, Optional

from fastapi import Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.db.database import get_db
from app.models.atendimento_clinico import AtendimentoClinico
from app.models.clinica import Clinica
from app.models.laudo import Exame
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.services.atendimento.document_context_service import (
    carregar_contexto_entidades_documento as carregar_contexto_entidades_documento_service,
)
from app.utils.paciente_helpers import normalizar_sexo_paciente
from app.utils.paciente_idade import idade_do_paciente
from app.utils.pdf_laudo import (
    create_pdf_styles,
    criar_cabecalho,
    criar_secao_assinatura,
    criar_titulo_secao,
    footer_todas_paginas,
)

from . import pdf_comum
from . import prescricoes as regras_prescricao


def _gerar_pdf_exames_bytes(
    atendimento: AtendimentoClinico,
    paciente: Optional[Paciente],
    tutor: Optional[Tutor],
    clinica: Optional[Clinica],
    exames: List[Exame],
    *,
    nome_veterinario: str = "",
    crmv: str = "",
    logomarca_bytes: Optional[bytes] = None,
    assinatura_bytes: Optional[bytes] = None,
    texto_rodape: Optional[str] = None,
) -> bytes:
    styles = create_pdf_styles()
    resumo_label_style = ParagraphStyle(
        "SolicitacaoResumoLabel",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7,
        textColor=colors.HexColor("#6b7280"),
        leading=10,
    )
    card_texto_style = ParagraphStyle(
        "SolicitacaoExameTexto",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        textColor=colors.HexColor("#111827"),
        leading=13,
    )
    exame_item_style = ParagraphStyle(
        "SolicitacaoExameItem",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=11,
        textColor=colors.HexColor("#111827"),
        leading=14,
        spaceAfter=2,
    )

    def _criar_box_texto(titulo: str, corpo_html: str, bg: str, border: str) -> Table:
        conteudo = [
            Paragraph(
                f"<font name='Helvetica-Bold' size='7' color='#6b7280'>{pdf_comum._pdf_escape(titulo.upper())}</font>",
                resumo_label_style,
            ),
            Spacer(1, 1.2 * mm),
            Paragraph(corpo_html, card_texto_style),
        ]
        tabela = Table([[conteudo]], colWidths=[180 * mm])
        tabela.setStyle(TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(border)),
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(bg)),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ]))
        return tabela

    datas_solicitacao_validas = [
        exame.data_solicitacao
        for exame in exames
        if isinstance(exame.data_solicitacao, datetime)
    ]
    if datas_solicitacao_validas:
        data_solicitacao_ref = min(datas_solicitacao_validas)
    elif isinstance(atendimento.data_atendimento, datetime):
        data_solicitacao_ref = atendimento.data_atendimento
    else:
        data_solicitacao_ref = datetime.now()

    peso_referencia = regras_prescricao._resolver_peso_referencia(atendimento, paciente)
    dados_pdf = {
        "paciente": {
            "nome": paciente.nome if paciente else "N/A",
            "especie": paciente.especie if paciente else "",
            "raca": paciente.raca if paciente else "",
            "sexo": normalizar_sexo_paciente(paciente.sexo if paciente else ""),
            "idade": idade_do_paciente(paciente, data_referencia=atendimento.data_atendimento),
            "peso": f"{peso_referencia:.1f}" if peso_referencia is not None else "",
            "tutor": tutor.nome if tutor else "",
            "solicitante": atendimento.criado_por_nome or nome_veterinario or "",
            "data_exame": data_solicitacao_ref.strftime("%d/%m/%Y"),
        },
        "clinica": clinica.nome if clinica else "",
    }

    contexto_clinico = []
    if atendimento.queixa_principal:
        contexto_clinico.append(f"<b>Queixa principal:</b> {pdf_comum._texto_pdf_html(atendimento.queixa_principal, '')}")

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
            title=f"Solicitacao de exames - Atendimento {atendimento.id}",
        )

        story: List[Any] = []
        story.extend(
            criar_cabecalho(
                dados_pdf,
                temp_logo_path=temp_logo_path,
                titulo_principal="SOLICITACAO DE EXAMES",
                mostrar_linha_ritmo=False,
                label_data_exame="Data",
            )
        )

        if contexto_clinico:
            story.append(
                _criar_box_texto(
                    "Contexto clinico",
                    "<br/><br/>".join(contexto_clinico),
                    "#fafafa",
                    "#e5e7eb",
                )
            )
            story.append(Spacer(1, 4 * mm))

        story.append(criar_titulo_secao("EXAMES SOLICITADOS"))
        if exames:
            for idx, exame in enumerate(exames, start=1):
                nome_exame = (exame.tipo_exame or "").strip() or "Exame sem descricao"
                story.append(Paragraph(f"{idx}. {pdf_comum._pdf_escape(nome_exame)}", exame_item_style))
        else:
            story.append(Paragraph("Nenhum exame solicitado para este atendimento.", card_texto_style))

        if nome_veterinario:
            story.extend(criar_secao_assinatura(nome_veterinario, crmv=crmv, temp_assinatura_path=temp_assinatura_path))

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


def gerar_pdf_solicitacao_exames(
    atendimento_id: int,
    request: Request,
    db: Session = Depends(get_db),
):
    current_user = atendimento_api._autenticar_usuario_pdf(request, db)
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    paciente, tutor, clinica = carregar_contexto_entidades_documento_service(db, atendimento)
    exames = (
        db.query(Exame)
        .filter(Exame.atendimento_id == atendimento.id)
        .order_by(Exame.id.asc())
        .all()
    )
    if not exames:
        raise HTTPException(status_code=404, detail="Nao ha exames para este atendimento.")

    branding = atendimento_api._obter_branding_pdf_documento(db, current_user)
    pdf_bytes = _gerar_pdf_exames_bytes(
        atendimento,
        paciente,
        tutor,
        clinica,
        exames,
        nome_veterinario=branding["nome_veterinario"],
        crmv=branding["crmv"],
        logomarca_bytes=branding["logomarca_bytes"],
        assinatura_bytes=branding["assinatura_bytes"],
        texto_rodape=branding["texto_rodape"],
    )
    paciente_nome = pdf_comum._nome_arquivo_limpo(paciente.nome if paciente else "", f"paciente_{atendimento.paciente_id}")
    filename = f"solicitacao_exames_atendimento_{atendimento.id}_{paciente_nome}.pdf"
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers=pdf_comum._headers_download_pdf(filename),
    )
