"""Geração do PDF de recibos das ordens de serviço e os formatadores de texto
do PDF (moeda, data, rodapé) que o relatório de pendências também usa.

O texto de cada função é o mesmo de ordens_servico.py, que reexporta todos os
nomes daqui: o portal e os testes continuam importando de lá.
_gerar_pdf_cobranca_pendencias fica em ordens_servico.py porque os testes o
substituem nesse módulo.
"""

from datetime import datetime
from html import escape
from io import BytesIO
from typing import Any, Dict, List, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


def _formatar_moeda_brl(valor: Any) -> str:
    try:
        numero = float(valor or 0)
    except (TypeError, ValueError):
        numero = 0.0
    inteiro, casas = f"{numero:,.2f}".split(".")
    return f"R$ {inteiro.replace(',', '.')},{casas}"


def _formatar_data_ddmmaa(valor: Any) -> str:
    if not valor:
        return "-"
    if isinstance(valor, datetime):
        return valor.strftime("%d/%m/%Y")
    texto = str(valor).strip()
    if not texto:
        return "-"
    if texto.endswith("Z"):
        texto = texto[:-1] + "+00:00"
    try:
        return datetime.fromisoformat(texto).strftime("%d/%m/%Y")
    except ValueError:
        return texto


def _texto_pdf(valor: Any, fallback: str = "-") -> str:
    texto = str(valor or "").strip()
    if not texto:
        texto = fallback
    return escape(texto)


def _desenhar_rodape_relatorio(canvas, doc, texto_rodape: str):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#D1D5DB"))
    canvas.setLineWidth(0.5)
    largura_pagina = doc.pagesize[0]
    canvas.line(doc.leftMargin, 12 * mm, largura_pagina - doc.rightMargin, 12 * mm)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#6B7280"))
    canvas.drawString(doc.leftMargin, 8 * mm, (texto_rodape or "")[:120])
    canvas.drawRightString(largura_pagina - doc.rightMargin, 8 * mm, f"Pagina {canvas.getPageNumber()}")
    canvas.restoreState()


def _resumir_formas_pagamento_recibo(
    pagamentos: List[Dict[str, Any]],
    valor_credito_utilizado: float,
    possui_detalhamento_legacy: bool = False,
) -> str:
    partes = []
    for pagamento in pagamentos:
        nome_forma = str(pagamento.get("forma_pagamento_nome") or "Pagamento").strip()
        partes.append(f"{nome_forma} ({_formatar_moeda_brl(pagamento.get('valor_bruto'))})")
    if valor_credito_utilizado > 0:
        partes.append(f"Credito do cliente ({_formatar_moeda_brl(valor_credito_utilizado)})")
    if not partes and possui_detalhamento_legacy:
        partes.append("Recebimento legado sem composicao detalhada")
    return ", ".join(partes) if partes else "-"


def _gerar_pdf_recibos_ordens(
    recibos: List[Dict[str, Any]],
    nome_empresa: str,
    contato_empresa: str,
    texto_rodape: str,
    agrupar: bool,
    nome_emitente: str,
    crmv_emitente: str,
    assinatura_emitente_dados: Optional[bytes] = None,
    logomarca_dados: Optional[bytes] = None,
) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4) if agrupar else A4,
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=14 * mm,
        bottomMargin=18 * mm,
        title="Recibo de Ordem de Servico",
    )

    styles = getSampleStyleSheet()
    style_titulo = ParagraphStyle(
        "ReciboTitulo",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=15,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=4,
    )
    style_subtitulo = ParagraphStyle(
        "ReciboSubtitulo",
        parent=styles["Heading3"],
        fontName="Helvetica-Bold",
        fontSize=10.5,
        textColor=colors.HexColor("#1F2937"),
        spaceAfter=3,
        spaceBefore=6,
    )
    style_normal = ParagraphStyle(
        "ReciboNormal",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#111827"),
    )
    style_tabela = ParagraphStyle(
        "ReciboTabela",
        parent=style_normal,
        fontName="Helvetica",
        fontSize=8.2,
        leading=10,
    )
    style_tabela_cabecalho = ParagraphStyle(
        "ReciboTabelaCabecalho",
        parent=style_tabela,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor("#0F172A"),
    )
    style_tabela_direita = ParagraphStyle(
        "ReciboTabelaDireita",
        parent=style_tabela,
        alignment=2,
    )

    def _celula_tabela(
        valor: Any,
        *,
        cabecalho: bool = False,
        alinhar_direita: bool = False,
        quebrar_linhas: bool = False,
    ) -> Paragraph:
        texto = _texto_pdf(valor, "-")
        if quebrar_linhas:
            texto = texto.replace(", ", "<br/>")
        estilo = (
            style_tabela_cabecalho
            if cabecalho
            else style_tabela_direita
            if alinhar_direita
            else style_tabela
        )
        return Paragraph(texto, estilo)

    story: List[Any] = []
    logo = None
    if logomarca_dados:
        try:
            logo_reader = ImageReader(BytesIO(logomarca_dados))
            largura, altura = logo_reader.getSize()
            max_largura = 34 * mm
            max_altura = 24 * mm
            escala = min(max_largura / largura, max_altura / altura)
            logo = Image(BytesIO(logomarca_dados), width=largura * escala, height=altura * escala)
            logo.hAlign = "LEFT"
        except Exception:
            logo = None

    assinatura = None
    if assinatura_emitente_dados:
        try:
            assinatura_reader = ImageReader(BytesIO(assinatura_emitente_dados))
            largura, altura = assinatura_reader.getSize()
            max_largura = 50 * mm
            max_altura = 25 * mm
            escala = min(max_largura / largura, max_altura / altura)
            assinatura = Image(
                BytesIO(assinatura_emitente_dados),
                width=largura * escala,
                height=altura * escala,
            )
            assinatura.hAlign = "LEFT"
        except Exception:
            assinatura = None

    def _adicionar_cabecalho(titulo: str, subtitulo: str):
        emissao = datetime.now().strftime("%d/%m/%Y %H:%M")
        linhas_info = [
            _texto_pdf(nome_empresa, "Fort Cordis"),
            f"Emissao: {emissao}",
        ]
        if contato_empresa:
            linhas_info.append(_texto_pdf(contato_empresa, ""))
        linhas_info.append(_texto_pdf(subtitulo, ""))

        cabecalho_info = [
            Paragraph(titulo, style_titulo),
            Paragraph("<br/>".join(linhas_info), style_normal),
        ]
        if logo:
            tabela_cabecalho = Table(
                [[logo, cabecalho_info]],
                colWidths=[38 * mm, doc.width - (38 * mm)],
            )
            tabela_cabecalho.setStyle(
                TableStyle(
                    [
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 0),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                        ("TOPPADDING", (0, 0), (-1, -1), 0),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                    ]
                )
            )
            story.append(tabela_cabecalho)
        else:
            story.extend(cabecalho_info)
        story.append(Spacer(1, 4 * mm))

    if agrupar:
        total_geral = sum(float(item["valor_final"] or 0) for item in recibos)
        total_credito = sum(float(item["valor_credito_utilizado"] or 0) for item in recibos)
        _adicionar_cabecalho(
            "Recibo consolidado de ordens de servico recebidas",
            f"{len(recibos)} OS quitada(s)",
        )
        story.append(
            Paragraph(
                (
                    "Declaramos o recebimento das ordens de servico abaixo, "
                    f"totalizando <b>{_formatar_moeda_brl(total_geral)}</b>."
                ),
                style_normal,
            )
        )
        if total_credito > 0:
            story.append(
                Paragraph(
                    f"Parte da quitacao utilizou credito do cliente no total de {_formatar_moeda_brl(total_credito)}.",
                    style_normal,
                )
            )

        linhas_tabela = [[
            _celula_tabela("OS", cabecalho=True),
            _celula_tabela("Data atend.", cabecalho=True),
            _celula_tabela("Servico", cabecalho=True),
            _celula_tabela("Tutor", cabecalho=True),
            _celula_tabela("Pet", cabecalho=True),
            _celula_tabela("Formas", cabecalho=True),
            _celula_tabela("Valor", cabecalho=True, alinhar_direita=True),
        ]]
        for item in recibos:
            linhas_tabela.append(
                [
                    _celula_tabela(item["numero_os"]),
                    _celula_tabela(_formatar_data_ddmmaa(item["data_atendimento"])),
                    _celula_tabela(item["servico"]),
                    _celula_tabela(item["tutor"]),
                    _celula_tabela(item["paciente"]),
                    _celula_tabela(
                        _resumir_formas_pagamento_recibo(
                            item["pagamentos"],
                            float(item["valor_credito_utilizado"] or 0),
                            bool(item["possui_detalhamento_legacy"]),
                        ),
                        quebrar_linhas=True,
                    ),
                    _celula_tabela(_formatar_moeda_brl(item["valor_final"]), alinhar_direita=True),
                ]
            )
        linhas_tabela.append(
            [
                _celula_tabela(""),
                _celula_tabela(""),
                _celula_tabela(""),
                _celula_tabela(""),
                _celula_tabela(""),
                _celula_tabela("Total recebido", cabecalho=True),
                _celula_tabela(_formatar_moeda_brl(total_geral), cabecalho=True, alinhar_direita=True),
            ]
        )
        subtotal_row = len(linhas_tabela) - 1
        tabela = Table(
            linhas_tabela,
            colWidths=[21 * mm, 23 * mm, 36 * mm, 38 * mm, 30 * mm, 88 * mm, 24 * mm],
            repeatRows=1,
        )
        tabela.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8EEF8")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTNAME", (0, 1), (-1, -2), "Helvetica"),
                    ("FONTNAME", (0, subtotal_row), (-1, subtotal_row), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D1D5DB")),
                    ("ALIGN", (-1, 1), (-1, -1), "RIGHT"),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 4),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                    ("TOPPADDING", (0, 0), (-1, -1), 3),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                    ("BACKGROUND", (0, subtotal_row), (-1, subtotal_row), colors.HexColor("#F3F4F6")),
                ]
            )
        )
        story.append(Spacer(1, 3 * mm))
        story.append(tabela)
    else:
        for idx, item in enumerate(recibos):
            if idx > 0:
                story.append(PageBreak())
            _adicionar_cabecalho(
                "Recibo de ordem de servico recebida",
                f"OS {item['numero_os']} | Paciente {item['paciente'] or '-'}",
            )
            story.append(
                Paragraph(
                    (
                        "Declaramos o recebimento referente a ordem de servico abaixo, "
                        f"no valor de <b>{_formatar_moeda_brl(item['valor_final'])}</b>."
                    ),
                    style_normal,
                )
            )
            story.append(Spacer(1, 3 * mm))
            story.append(Paragraph("Dados da ordem", style_subtitulo))
            story.append(
                Paragraph(
                    "<br/>".join(
                        [
                            f"OS: {_texto_pdf(item['numero_os'])}",
                            f"Paciente: {_texto_pdf(item['paciente'])}",
                            f"Tutor: {_texto_pdf(item['tutor'])}",
                            (
                                f"Responsavel pelo pagamento: {_texto_pdf(item['responsavel_pagamento_nome'])}"
                                if item.get("responsavel_pagamento_nome")
                                else f"Clinica: {_texto_pdf(item['clinica'])}"
                            ),
                            f"Servico: {_texto_pdf(item['servico'])}",
                            f"Data do atendimento: {_texto_pdf(_formatar_data_ddmmaa(item['data_atendimento']))}",
                            f"Data do recebimento: {_texto_pdf(_formatar_data_ddmmaa(item['data_recebimento']))}",
                        ]
                    ),
                    style_normal,
                )
            )

            linhas_pagamento = [["Forma", "Data", "Valor bruto", "Taxa", "Valor liquido"]]
            for pagamento in item["pagamentos"]:
                linhas_pagamento.append(
                    [
                        str(pagamento["forma_pagamento_nome"] or "-"),
                        _formatar_data_ddmmaa(pagamento["data_recebimento"]),
                        _formatar_moeda_brl(pagamento["valor_bruto"]),
                        _formatar_moeda_brl(pagamento["valor_taxa"]),
                        _formatar_moeda_brl(pagamento["valor_liquido"]),
                    ]
                )
            if item["valor_credito_utilizado"] > 0:
                linhas_pagamento.append(
                    [
                        "Credito do cliente",
                        _formatar_data_ddmmaa(item["data_recebimento"]),
                        _formatar_moeda_brl(item["valor_credito_utilizado"]),
                        _formatar_moeda_brl(0),
                        _formatar_moeda_brl(item["valor_credito_utilizado"]),
                    ]
                )
            linhas_pagamento.append(
                [
                    "Total quitado",
                    "",
                    _formatar_moeda_brl(item["valor_final"]),
                    "-" if item["valor_taxa_total"] is None else _formatar_moeda_brl(item["valor_taxa_total"]),
                    "-" if item["valor_liquido_exibido"] is None else _formatar_moeda_brl(item["valor_liquido_exibido"]),
                ]
            )
            total_row = len(linhas_pagamento) - 1
            story.append(Spacer(1, 2 * mm))
            story.append(Paragraph("Composicao do recebimento", style_subtitulo))
            tabela_pagamentos = Table(
                linhas_pagamento,
                colWidths=[52 * mm, 24 * mm, 28 * mm, 22 * mm, 28 * mm],
                repeatRows=1,
            )
            tabela_pagamentos.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8EEF8")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                        ("FONTNAME", (0, total_row), (-1, total_row), "Helvetica-Bold"),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D1D5DB")),
                        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                        ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
                        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 4),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                        ("TOPPADDING", (0, 0), (-1, -1), 3),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                        ("BACKGROUND", (0, total_row), (-1, total_row), colors.HexColor("#F3F4F6")),
                    ]
                )
            )
            story.append(tabela_pagamentos)
            if item["possui_detalhamento_legacy"]:
                story.append(Paragraph(
                    "Recebimento legado sem composicao detalhada. Taxas e valor liquido nao informados.",
                    style_normal,
                ))
            if float(item["desconto"] or 0) > 0:
                story.append(Spacer(1, 2 * mm))
                story.append(
                    Paragraph(
                        f"Desconto aplicado na OS: {_formatar_moeda_brl(item['desconto'])}.",
                        style_normal,
                    )
                )

    story.append(Spacer(1, 5 * mm))
    story.append(Paragraph("Atenciosamente,", style_normal))
    if assinatura:
        story.append(Spacer(1, 2 * mm))
        story.append(assinatura)
    story.append(Spacer(1, 2 * mm))
    linha_assinatura = Table(
        [[""]],
        colWidths=[70 * mm],
        style=TableStyle([("LINEABOVE", (0, 0), (-1, -1), 0.8, colors.HexColor("#9CA3AF"))]),
    )
    linha_assinatura.hAlign = "LEFT"
    story.append(linha_assinatura)
    story.append(Paragraph(f"<b>{_texto_pdf(nome_empresa, 'Fort Cordis')}</b>", style_normal))
    story.append(Paragraph(f"Emitido por: <b>{_texto_pdf(nome_emitente, '-')}</b>", style_normal))
    if crmv_emitente:
        story.append(Paragraph(f"Medico Veterinario - CRMV: {_texto_pdf(crmv_emitente, '-')}", style_normal))

    rodape_final = texto_rodape.strip() if texto_rodape else nome_empresa
    doc.build(
        story,
        onFirstPage=lambda c, d: _desenhar_rodape_relatorio(c, d, rodape_final),
        onLaterPages=lambda c, d: _desenhar_rodape_relatorio(c, d, rodape_final),
    )
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
