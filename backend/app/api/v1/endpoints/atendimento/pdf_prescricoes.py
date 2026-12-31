"""Composição, prévia e download de receitas em PDF."""

import os
import tempfile
from datetime import datetime
from io import BytesIO
from typing import Any, List, Optional, Union

from fastapi import Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.services.atendimento.preset_clinico_emissao import exigir_revisao_atual
from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import AtendimentoClinico, PrescricaoClinica, PrescricaoItem
from app.models.clinica import Clinica
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.models.user import User
from app.schemas.atendimento import PrescricaoPreviewPayload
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


# Helpers compartilhados para prescricao (usados por PDF final e preview)
def _prescricao_criar_box_texto(titulo: str, corpo_html: str, bg: str, border: str) -> Table:
    """Cria box de texto com titulo e corpo HTML."""
    styles = create_pdf_styles()
    label_style = ParagraphStyle(
        "PrescricaoBoxLabel",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7,
        textColor=colors.HexColor("#6b7280"),
        leading=10,
    )
    texto_style = ParagraphStyle(
        "PrescricaoBoxTexto",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        textColor=colors.HexColor("#111827"),
        leading=13,
    )
    conteudo = [
        Paragraph(
            f"<font name='Helvetica-Bold' size='7' color='#6b7280'>{pdf_comum._pdf_escape(titulo.upper())}</font>",
            label_style,
        ),
        Spacer(1, 1.2 * mm),
        Paragraph(corpo_html, texto_style),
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


def _prescricao_criar_card_info(label: str, valor: str) -> Paragraph:
    """Cria card de informacao para item de prescricao."""
    styles = create_pdf_styles()
    obs_style = ParagraphStyle(
        "PrescricaoCardObs",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.2,
        textColor=colors.HexColor("#111827"),
        leading=12.5,
    )
    return Paragraph(
        f"<font name='Helvetica-Bold' size='7' color='#6b7280'>{pdf_comum._pdf_escape(label.upper())}</font><br/>{pdf_comum._texto_pdf_html(valor)}",
        obs_style,
    )


def _prescricao_criar_card_prescricao(
    idx: int,
    nome: str,
    dose: str,
    frequencia: str,
    duracao: str,
    via: str,
    apresentacao: str = "",
    instrucoes: str = "",
    *,
    posologia_texto: Optional[str] = None,
) -> Table:
    """Cria card de prescricao (item) - versao generica."""
    styles = create_pdf_styles()
    titulo_style = ParagraphStyle(
        "PrescricaoItemTitulo",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        textColor=colors.HexColor("#111827"),
        leading=14,
        spaceAfter=1,
    )
    obs_style = ParagraphStyle(
        "PrescricaoItemObs",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.2,
        textColor=colors.HexColor("#111827"),
        leading=12.5,
    )

    nome_item = nome.strip() or "Medicamento sem nome"
    formula_manipulada = "formula manipulada" in nome_item.lower()
    apres = apresentacao.strip()
    if formula_manipulada and not apres:
        apres = "Formula manipulada"
    titulo_html = f"{idx}. {pdf_comum._pdf_escape(nome_item)}"
    if formula_manipulada:
        titulo_html += " <font name='Helvetica-Bold' size='7' color='#9a3412'>FORMULA MANIPULADA</font>"

    posologia: Union[Paragraph, Table]
    if posologia_texto is not None:
        posologia = _prescricao_criar_card_info("Posologia", posologia_texto)
    else:
        posologia = Table(
            [[
                _prescricao_criar_card_info("Dose", dose or "-"),
                _prescricao_criar_card_info("Frequencia", frequencia or "-"),
                _prescricao_criar_card_info("Duracao", duracao or "-"),
                _prescricao_criar_card_info("Via", via or "-"),
            ]],
            colWidths=[45 * mm, 45 * mm, 45 * mm, 45 * mm],
        )
        posologia.setStyle(TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#d1d5db")),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#e5e7eb")),
            ("BACKGROUND", (0, 0), (-1, -1), colors.white),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))

    conteudo: List[Any] = [Paragraph(titulo_html, titulo_style)]
    if apres:
        conteudo.extend([
            Spacer(1, 1.2 * mm),
            Paragraph(
                f"<font name='Helvetica-Bold' size='7' color='#6b7280'>APRESENTACAO</font><br/>{pdf_comum._texto_pdf_html(apres)}",
                obs_style,
            ),
        ])
    conteudo.extend([Spacer(1, 2 * mm), posologia])
    if instrucoes.strip():
        conteudo.extend([
            Spacer(1, 2.2 * mm),
            Paragraph(
                f"<font name='Helvetica-Bold' size='7' color='#6b7280'>INSTRUCOES ESPECIFICAS</font><br/>{pdf_comum._texto_pdf_html(instrucoes)}",
                obs_style,
            ),
        ])
    card_bg = "#fff7ed" if formula_manipulada else "#fafafa"
    card_border = "#fdba74" if formula_manipulada else "#e5e7eb"
    card = Table([[conteudo]], colWidths=[180 * mm], splitInRow=int(posologia_texto is not None))
    card.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(card_border)),
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(card_bg)),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return card


def _gerar_pdf_prescricao_bytes(
    atendimento: AtendimentoClinico,
    paciente: Optional[Paciente],
    tutor: Optional[Tutor],
    clinica: Optional[Clinica],
    prescricao: PrescricaoClinica,
    itens: List[PrescricaoItem],
    *,
    nome_veterinario: str = "",
    crmv: str = "",
    logomarca_bytes: Optional[bytes] = None,
    assinatura_bytes: Optional[bytes] = None,
    texto_rodape: Optional[str] = None,
) -> bytes:
    styles = create_pdf_styles()
    resumo_label_style = ParagraphStyle(
        "PrescricaoResumoLabel",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7,
        textColor=colors.HexColor("#6b7280"),
        leading=10,
    )
    card_texto_style = ParagraphStyle(
        "PrescricaoCardTexto",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        textColor=colors.HexColor("#111827"),
        leading=13,
    )
    item_titulo_style = ParagraphStyle(
        "PrescricaoItemTitulo",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        textColor=colors.HexColor("#111827"),
        leading=14,
        spaceAfter=1,
    )
    data_referencia = atendimento.data_atendimento if isinstance(atendimento.data_atendimento, datetime) else datetime.now()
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
            "data_exame": data_referencia.strftime("%d/%m/%Y"),
        },
        "clinica": clinica.nome if clinica else "",
    }

    orientacoes_bloco: List[str] = []
    if (prescricao.orientacoes_gerais or "").strip():
        orientacoes_bloco.append(pdf_comum._texto_pdf_html(prescricao.orientacoes_gerais, ""))
    if prescricao.retorno_dias:
        orientacoes_bloco.append(f"<b>Retorno sugerido:</b> {prescricao.retorno_dias} dia(s)")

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
            title=f"Receita - Atendimento {atendimento.id}",
        )

        story: List[Any] = []
        story.extend(
            criar_cabecalho(
                dados_pdf,
                temp_logo_path=temp_logo_path,
                titulo_principal="RECEITA VETERINARIA",
                mostrar_linha_ritmo=False,
                label_data_exame="Data",
            )
        )

        if orientacoes_bloco:
            story.append(
                _prescricao_criar_box_texto(
                    "Orientacoes gerais",
                    "<br/><br/>".join(orientacoes_bloco),
                    "#fafafa",
                    "#e5e7eb",
                )
            )
            story.append(Spacer(1, 4 * mm))

        story.append(criar_titulo_secao("ITENS PRESCRITOS"))
        if itens:
            for idx, item in enumerate(itens, start=1):
                story.append(_prescricao_criar_card_prescricao(
                    idx,
                    item.medicamento_nome or "",
                    item.dose or "",
                    item.frequencia or "",
                    item.duracao or "",
                    item.via or "",
                    item.apresentacao_selecionada or "",
                    item.instrucoes or "",
                    posologia_texto=item.posologia_texto,
                ))
                story.append(Spacer(1, 3 * mm))
        else:
            story.append(Paragraph("Nenhum item de medicacao foi registrado.", card_texto_style))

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


def _responder_pdf_prescricao(
    db: Session,
    *,
    atendimento: AtendimentoClinico,
    prescricao: PrescricaoClinica,
    current_user: User,
) -> StreamingResponse:
    paciente, tutor, clinica = carregar_contexto_entidades_documento_service(db, atendimento)

    itens = (
        db.query(PrescricaoItem)
        .filter(PrescricaoItem.prescricao_id == prescricao.id)
        .order_by(PrescricaoItem.ordem.asc(), PrescricaoItem.id.asc())
        .all()
    )
    if not itens:
        raise HTTPException(status_code=404, detail="Prescricao sem itens para gerar PDF.")
    if any(item.posologia_texto is not None and not item.posologia_texto.strip() for item in itens):
        raise HTTPException(status_code=422, detail="Preencha a posologia em texto corrido antes de gerar o PDF.")

    exigir_revisao_atual(db, atendimento, prescricao, itens)

    branding = atendimento_api._obter_branding_pdf_documento(db, current_user)
    pdf_bytes = atendimento_api._gerar_pdf_prescricao_bytes(
        atendimento,
        paciente,
        tutor,
        clinica,
        prescricao,
        itens,
        nome_veterinario=branding["nome_veterinario"],
        crmv=branding["crmv"],
        logomarca_bytes=branding["logomarca_bytes"],
        assinatura_bytes=branding["assinatura_bytes"],
        texto_rodape=branding["texto_rodape"],
    )

    # So depois do PDF existir de fato: uma falha de geracao nao pode deixar a
    # receita marcada como emitida.
    regras_prescricao._marcar_receita_emitida(db, prescricao)

    paciente_nome = pdf_comum._nome_arquivo_limpo(paciente.nome if paciente else "", f"paciente_{atendimento.paciente_id}")
    sequencia = regras_prescricao._sequencia_prescricao(prescricao)
    # Sequencia 1 mantem o nome historico do arquivo.
    sufixo = "" if sequencia <= 1 else f"_{sequencia}"
    filename = f"receita{sufixo}_atendimento_{atendimento.id}_{paciente_nome}.pdf"
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers=pdf_comum._headers_download_pdf(filename),
    )


def gerar_pdf_prescricao(
    atendimento_id: int,
    request: Request,
    db: Session = Depends(get_db),
):
    """Receita do dia da consulta. Contrato legado, preservado."""
    current_user = atendimento_api._autenticar_usuario_pdf(request, db)
    atendimento = (db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id)
                   .with_for_update().first())
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    prescricao = regras_prescricao._buscar_prescricao_principal(db, atendimento.id)
    if not prescricao:
        raise HTTPException(status_code=404, detail="Prescricao nao encontrada para este atendimento.")

    return _responder_pdf_prescricao(
        db,
        atendimento=atendimento,
        prescricao=prescricao,
        current_user=current_user,
    )


def gerar_pdf_prescricao_por_id(
    atendimento_id: int,
    prescricao_id: int,
    request: Request,
    db: Session = Depends(get_db),
):
    current_user = atendimento_api._autenticar_usuario_pdf(request, db)
    atendimento = (db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id)
                   .with_for_update().first())
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    prescricao = regras_prescricao._carregar_prescricao_do_atendimento(
        db,
        atendimento_id=atendimento.id,
        prescricao_id=prescricao_id,
    )
    return _responder_pdf_prescricao(
        db,
        atendimento=atendimento,
        prescricao=prescricao,
        current_user=current_user,
    )


def _gerar_pdf_prescricao_preview_bytes(
    dados: PrescricaoPreviewPayload,
    *,
    logomarca_bytes: Optional[bytes] = None,
) -> bytes:
    """Gera PDF da prescricao a partir de dados dict (sem modelo SQLAlchemy).
    Usa a mesma estrutura e helpers do PDF final para garantir visual consistente."""
    # Montar dados_pdf no mesmo formato usado pelo PDF final
    data_exame = dados.data_atendimento or ""
    peso_str = f"{dados.paciente_peso:.1f}" if dados.paciente_peso else ""

    dados_pdf = {
        "paciente": {
            "nome": dados.paciente_nome or "N/A",
            "especie": dados.paciente_especie or "",
            "raca": dados.paciente_raca or "",
            "sexo": dados.paciente_sexo or "",
            "idade": dados.paciente_idade or "",
            "peso": peso_str,
            "tutor": dados.tutor_nome or "",
            "solicitante": dados.veterinario_nome or "",
            "data_exame": data_exame,
        },
        "clinica": "",
    }

    # Orientacoes (mesmo formato do PDF final)
    orientacoes_bloco: List[str] = []
    if (dados.orientacoes_gerais or "").strip():
        orientacoes_bloco.append(pdf_comum._texto_pdf_html(dados.orientacoes_gerais, ""))
    if dados.retorno_dias:
        orientacoes_bloco.append(f"<b>Retorno sugerido:</b> {dados.retorno_dias} dia(s)")

    # Criar temp file para logo (mesmo padrao do PDF final)
    temp_files: List[str] = []
    temp_logo_path = None
    if logomarca_bytes:
        temp_logo = tempfile.NamedTemporaryFile(delete=False, suffix=".png")
        temp_logo.write(logomarca_bytes)
        temp_logo.close()
        temp_logo_path = temp_logo.name
        temp_files.append(temp_logo_path)

    try:
        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=15 * mm,
            rightMargin=15 * mm,
            topMargin=15 * mm,
            bottomMargin=15 * mm,
            title=f"Receita - {dados.paciente_nome or 'Preview'}",
        )

        story: List[Any] = []

        # Cabecalho padrao com logo (mesmo do PDF final)
        story.extend(
            criar_cabecalho(
                dados_pdf,
                temp_logo_path=temp_logo_path,
                titulo_principal="RECEITA VETERINARIA",
                mostrar_linha_ritmo=False,
                label_data_exame="Data",
            )
        )

        # Orientacoes antes dos itens (mesma posicao do PDF final)
        if orientacoes_bloco:
            story.append(
                _prescricao_criar_box_texto(
                    "Orientacoes gerais",
                    "<br/><br/>".join(orientacoes_bloco),
                    "#fafafa",
                    "#e5e7eb",
                )
            )
            story.append(Spacer(1, 4 * mm))

        # Titulo da secao de itens (fundo preto, mesma estrutura do PDF final)
        story.append(criar_titulo_secao("ITENS PRESCRITOS"))

        if dados.itens:
            for idx, item in enumerate(dados.itens, start=1):
                story.append(_prescricao_criar_card_prescricao(
                    idx,
                    item.medicamento_nome or "",
                    item.dose or "",
                    item.frequencia or "",
                    item.duracao or "",
                    item.via or "",
                    item.apresentacao_selecionada or "",
                    item.instrucoes or "",
                    posologia_texto=item.posologia_texto,
                ))
                story.append(Spacer(1, 3 * mm))
        else:
            styles = create_pdf_styles()
            story.append(Paragraph("Nenhum item de medicacao foi registrado.", styles["Normal"]))

        doc.build(story)
        return buffer.getvalue()
    finally:
        for temp_file in temp_files:
            try:
                os.unlink(temp_file)
            except OSError:
                pass


def preview_pdf_prescricao(
    payload: PrescricaoPreviewPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Gera preview da prescricao em PDF (nao salva no banco)."""
    if not payload.itens:
        raise HTTPException(status_code=400, detail="Adicione pelo menos um item para gerar o preview.")

    # Filter out empty items
    itens_validos = [i for i in payload.itens if (i.medicamento_nome or "").strip()]
    if not itens_validos:
        raise HTTPException(status_code=400, detail="Adicione pelo menos um medicamento para gerar o preview.")

    branding = atendimento_api._obter_branding_pdf_documento(db, current_user)
    import base64
    pdf_bytes = _gerar_pdf_prescricao_preview_bytes(
        payload,
        logomarca_bytes=branding.get("logomarca_bytes"),
    )
    return {"pdf_base64": base64.b64encode(pdf_bytes).decode()}
