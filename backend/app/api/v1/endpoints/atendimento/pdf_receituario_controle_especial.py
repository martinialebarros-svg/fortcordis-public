"""PDF do Receituário de Controle Especial, em duas vias, a partir da receita."""

from __future__ import annotations

import os
import tempfile
from datetime import datetime
from io import BytesIO
from typing import Any, Dict, List, Optional, Sequence

from fastapi import Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from PIL import Image as PilImage
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.db.database import get_db
from app.models.atendimento_clinico import AtendimentoClinico, PrescricaoClinica, PrescricaoItem
from app.models.clinica import Clinica
from app.models.configuracao import Configuracao
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.models.user import User
from app.services.atendimento.document_context_service import (
    carregar_contexto_entidades_documento as carregar_contexto_entidades_documento_service,
)
from app.services.atendimento.preset_clinico_emissao import exigir_revisao_atual
from app.utils.paciente_helpers import normalizar_sexo_paciente
from app.utils.paciente_idade import idade_do_paciente

from . import pdf_comum
from . import prescricoes as regras_prescricao

VIA_FARMACIA = "1ª via – Retenção da Farmácia ou Drogaria"
VIA_TUTOR = "2ª via – Orientação ao Paciente/Tutor"
LINHA_VAZIA = "________________________________"
COR_FAIXA = colors.HexColor("#111827")
COR_BORDA = colors.HexColor("#1f2937")
COR_SUAVE = colors.HexColor("#4b5563")
COR_FUNDO = colors.HexColor("#f8fafc")

NOTA_VALIDADE = (
    "<b>Validade.</b> Antimicrobiano de uso humano (RDC Anvisa nº 471/2021, art. 7º): "
    "10 (dez) dias a contar da emissão; tratamento prolongado pode valer até 90 dias "
    "se houver indicação de uso contínuo e quantidade para cada 30 dias (art. 9º). "
    "Receita de Controle Especial de medicamento de uso humano (Portaria SVS/MS nº 344/1998, "
    "art. 52, § 1º): 30 (trinta) dias. Produto veterinário sob controle especial "
    "(Portaria MAPA nº 837/2025, art. 7º; antes, IN SDA/MAPA nº 35/2017, art. 7º): "
    "30 dias corridos, ou 180 dias se constar uso contínuo. "
    "Antimicrobiano de uso veterinário exige prescrição (IN MAPA nº 26/2009, art. 21; "
    "Decreto nº 5.053/2004, art. 65, § 1º)."
)
NOTA_VIAS = (
    "Portaria 344/1998, art. 52: 1ª via retida pela farmácia e 2ª via de orientação ao paciente. "
    "RDC 471/2021, art. 10: na dispensação de antimicrobiano, a farmácia retém a 2ª via e devolve a 1ª ao paciente. "
    "Resolução CFMV nº 1.321/2020, art. 3º, I: uma via ao responsável e outra arquivada com o médico-veterinário."
)


def _texto(valor: Any) -> str:
    return str(valor or "").strip()


def _ou_linha(valor: Any) -> str:
    texto = _texto(valor)
    return texto if texto else LINHA_VAZIA


def _juntar(partes: Sequence[Any], sep: str = ", ") -> str:
    return sep.join(_texto(parte) for parte in partes if _texto(parte))


def _endereco_tutor(tutor: Optional[Tutor]) -> str:
    if not tutor:
        return ""
    logradouro = _juntar([tutor.endereco, tutor.numero, tutor.complemento], ", ")
    local = _juntar([tutor.bairro, tutor.cidade, tutor.estado, tutor.cep], " – ")
    return _juntar([logradouro, local], " – ")


def _crmv_emitente(crmv: str) -> str:
    texto = _texto(crmv)
    if not texto:
        return ""
    if "crmv" in texto.lower():
        return texto
    return f"CRMV {texto}"


def _posologia_item(item: PrescricaoItem) -> str:
    if item.posologia_texto is not None:
        return _texto(item.posologia_texto)
    partes = []
    if _texto(item.dose):
        partes.append(_texto(item.dose))
    if _texto(item.frequencia):
        partes.append(_texto(item.frequencia))
    if _texto(item.duracao):
        partes.append(f"por {_texto(item.duracao)}")
    return _juntar(partes, ", ")


def _uso_da_via(via: str) -> str:
    texto = _texto(via)
    if not texto:
        return ""
    chave = texto.lower()
    if chave in {"oral", "vo", "uso oral", "via oral"}:
        return "USO ORAL"
    if chave.startswith("uso "):
        return texto.upper()
    return f"USO {texto.upper()}"


def _linhas_prescricao(itens: Sequence[Dict[str, str]], orientacoes: str) -> List[str]:
    """Monta a prescrição em texto corrido, como a receita de controle especial em uso."""
    linhas: List[str] = []
    uso_atual = None
    if not itens:
        return ["Nenhum item de medicação foi registrado."]
    for idx, item in enumerate(itens, start=1):
        uso = _uso_da_via(item.get("via") or "")
        if uso and uso != uso_atual:
            if linhas:
                linhas.append("&nbsp;")
            linhas.append(f"<b>{pdf_comum._pdf_escape(uso)}</b>")
            uso_atual = uso
        nome = pdf_comum._pdf_escape(item.get("nome") or "Medicamento")
        concentracao = _texto(item.get("concentracao"))
        titulo = nome if not concentracao else f"{nome} {pdf_comum._pdf_escape(concentracao)}"
        linhas.append(f"<b>{idx}) {titulo}</b> &nbsp;&nbsp; {LINHA_VAZIA}")
        forma = _texto(item.get("forma"))
        if forma and forma != concentracao:
            linhas.append(pdf_comum._pdf_escape(forma))
        posologia = _texto(item.get("posologia"))
        if posologia:
            linhas.append(pdf_comum._pdf_escape(posologia))
        instrucoes = _texto(item.get("instrucoes"))
        if instrucoes:
            linhas.append(pdf_comum._pdf_escape(instrucoes))
        linhas.append(f"Quantidade por extenso: {LINHA_VAZIA}")
        linhas.append(
            f"Período de carência: {LINHA_VAZIA} &nbsp;&nbsp; Uso contínuo: ( ) sim ( ) não"
        )
    if _texto(orientacoes):
        linhas.append("&nbsp;")
        linhas.append(pdf_comum._pdf_escape(orientacoes))
    return linhas


def _concentracao_item(item: PrescricaoItem) -> str:
    return _texto(item.concentracao_personalizada) or _texto(item.apresentacao_selecionada)


def _forma_item(item: PrescricaoItem) -> str:
    apresentacao = _texto(item.apresentacao_selecionada)
    if apresentacao:
        return apresentacao
    if "formula manipulada" in _texto(item.medicamento_nome).lower():
        return "Fórmula manipulada"
    return ""


def _obter_dados_emitente(db: Session, current_user: User) -> Dict[str, Any]:
    branding = atendimento_api._obter_branding_pdf_documento(db, current_user)
    config_sistema = None
    try:
        config_sistema = db.query(Configuracao).first()
    except Exception:
        db.rollback()

    nome_empresa = "Fort Cordis Cardiologia Veterinária"
    endereco = ""
    telefone = ""
    email = _texto(getattr(current_user, "email", ""))
    cidade = "Fortaleza"
    estado = "CE"
    inscricao_estadual = ""
    if config_sistema:
        nome_empresa = _texto(config_sistema.nome_empresa) or nome_empresa
        endereco = _texto(config_sistema.endereco)
        telefone = _texto(config_sistema.telefone)
        email = email or _texto(config_sistema.email)
        cidade = _texto(config_sistema.cidade) or cidade
        estado = _texto(config_sistema.estado) or estado
        inscricao_estadual = _texto(config_sistema.inscricao_estadual)

    return {
        **branding,
        "nome_empresa": nome_empresa,
        "endereco": endereco,
        "telefone": telefone,
        "email": email,
        "cidade": cidade,
        "estado": estado,
        "cnpj": "",
        "registro_estabelecimento": "",
        "cadastro_mapa": "",
        "inscricao_estadual": inscricao_estadual,
        "crmv": _crmv_emitente(branding.get("crmv") or ""),
    }


def _estilos() -> Dict[str, ParagraphStyle]:
    return {
        "titulo": ParagraphStyle(
            "RceTitulo",
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=13,
            alignment=1,
            textColor=colors.white,
        ),
        "via": ParagraphStyle(
            "RceVia",
            fontName="Helvetica-Bold",
            fontSize=8.5,
            leading=11,
            alignment=1,
            textColor=COR_FAIXA,
        ),
        "secao": ParagraphStyle(
            "RceSecao",
            fontName="Helvetica-Bold",
            fontSize=7.4,
            leading=9.6,
            textColor=COR_FAIXA,
        ),
        "corpo": ParagraphStyle(
            "RceCorpo",
            fontName="Helvetica",
            fontSize=7.8,
            leading=10.0,
            textColor=colors.HexColor("#111827"),
        ),
        "nota": ParagraphStyle(
            "RceNota",
            fontName="Helvetica",
            fontSize=6.6,
            leading=8.4,
            textColor=COR_SUAVE,
        ),
    }


def _montar_dados_receituario(
    atendimento: AtendimentoClinico,
    paciente: Optional[Paciente],
    tutor: Optional[Tutor],
    prescricao: PrescricaoClinica,
    itens: Sequence[PrescricaoItem],
    emitente: Dict[str, Any],
) -> Dict[str, Any]:
    data_referencia = (
        atendimento.data_atendimento
        if isinstance(atendimento.data_atendimento, datetime)
        else datetime.now()
    )
    peso = regras_prescricao._resolver_peso_referencia(atendimento, paciente)
    cidade_uf = _juntar([emitente.get("cidade"), emitente.get("estado")], "/")
    return {
        "emitente_nome": _texto(emitente.get("nome_veterinario")),
        "emitente_crmv": _texto(emitente.get("crmv")),
        "emitente_empresa": _texto(emitente.get("nome_empresa")),
        "emitente_endereco": _texto(emitente.get("endereco")),
        "emitente_telefone": _texto(emitente.get("telefone")),
        "emitente_email": _texto(emitente.get("email")),
        "emitente_cidade_uf": cidade_uf,
        "emitente_cnpj": _texto(emitente.get("cnpj")),
        "emitente_registro": _texto(emitente.get("registro_estabelecimento")),
        "emitente_cadastro_mapa": _texto(emitente.get("cadastro_mapa")),
        "emitente_ie": _texto(emitente.get("inscricao_estadual")),
        "paciente_nome": _texto(paciente.nome if paciente else ""),
        "paciente_especie": _texto(paciente.especie if paciente else atendimento.especie),
        "paciente_raca": _texto(paciente.raca if paciente else ""),
        "paciente_sexo": _texto(normalizar_sexo_paciente(paciente.sexo if paciente else "")),
        "paciente_idade": _texto(
            idade_do_paciente(paciente, data_referencia=atendimento.data_atendimento)
        ),
        "paciente_peso": f"{peso:.1f} kg" if peso is not None else "",
        "paciente_microchip": _texto(paciente.microchip if paciente else ""),
        "tutor_nome": _texto(tutor.nome if tutor else ""),
        "tutor_cpf": _texto(tutor.cpf if tutor else ""),
        "tutor_endereco": _endereco_tutor(tutor),
        "tutor_telefone": _texto((tutor.telefone or tutor.whatsapp) if tutor else ""),
        "data": data_referencia.strftime("%d/%m/%Y"),
        "orientacoes": _texto(prescricao.orientacoes_gerais),
        "itens": [
            {
                "nome": _texto(item.medicamento_nome) or "Medicamento sem nome",
                "concentracao": _concentracao_item(item),
                "forma": _forma_item(item),
                "via": _texto(item.via),
                "duracao": _texto(item.duracao),
                "posologia": _posologia_item(item),
                "instrucoes": _texto(item.instrucoes),
            }
            for item in itens
        ],
        "assinatura_bytes": emitente.get("assinatura_bytes"),
        "logomarca_bytes": emitente.get("logomarca_bytes"),
    }


def _caixa(
    titulo: str,
    linhas: List[str],
    estilos: Dict[str, ParagraphStyle],
    extras: Optional[List[Any]] = None,
) -> Table:
    conteudo: List[Any] = [Paragraph(pdf_comum._pdf_escape(titulo.upper()), estilos["secao"])]
    for linha in linhas:
        conteudo.append(Paragraph(linha, estilos["corpo"]))
    for extra in extras or []:
        conteudo.append(extra)
    tabela = Table([[conteudo]], colWidths=[180 * mm])
    tabela.setStyle(
        TableStyle(
            [
                ("BOX", (0, 0), (-1, -1), 0.6, COR_BORDA),
                ("BACKGROUND", (0, 0), (-1, -1), COR_FUNDO),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    return tabela


def _imagem_temporaria(dados: Optional[bytes], suffix: str) -> Optional[str]:
    if not dados:
        return None
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    tmp.write(dados)
    tmp.close()
    return tmp.name


def _assinatura_sem_fundo_branco(caminho: str) -> str:
    """Tira o fundo branco da assinatura para ela assentar no azul-claro da via."""
    imagem = PilImage.open(caminho).convert("RGBA")
    pixels = imagem.load()
    largura, altura = imagem.size
    for y in range(altura):
        for x in range(largura):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            claro = min(r, g, b) >= 232 and max(r, g, b) - min(r, g, b) <= 18
            if claro:
                pixels[x, y] = (r, g, b, 0)
                continue
            quase_claro = min(r, g, b) >= 200 and max(r, g, b) - min(r, g, b) <= 28
            if quase_claro:
                # Mantém a borda suave do traço, sem o retângulo branco.
                pixels[x, y] = (r, g, b, int(a * (232 - min(r, g, b)) / 32))
    saida = tempfile.NamedTemporaryFile(delete=False, suffix=".png")
    saida.close()
    imagem.save(saida.name, format="PNG")
    return saida.name


def _story_via(
    dados: Dict[str, Any],
    via: str,
    estilos: Dict[str, ParagraphStyle],
    temp_assinatura: Optional[str],
    temp_logo: Optional[str],
) -> List[Any]:
    e = pdf_comum._pdf_escape
    story: List[Any] = []

    cabecalho = Paragraph("RECEITUÁRIO DE CONTROLE ESPECIAL", estilos["titulo"])
    faixa = Table([[cabecalho]], colWidths=[180 * mm])
    faixa.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), COR_FAIXA),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ]
        )
    )
    story.append(faixa)
    story.append(Spacer(1, 1.2 * mm))
    story.append(Paragraph(e(via), estilos["via"]))
    story.append(Paragraph(NOTA_VIAS, estilos["nota"]))
    story.append(Spacer(1, 1.2 * mm))

    if temp_logo and os.path.exists(temp_logo):
        try:
            story.append(Image(temp_logo, width=16 * mm, height=16 * mm, kind="proportional"))
            story.append(Spacer(1, 1.5 * mm))
        except Exception:
            pass

    story.append(
        _caixa(
            "Identificação do emitente",
            [
                f"<b>Nome do médico-veterinário:</b> {e(_ou_linha(dados['emitente_nome']))}",
                f"<b>CRMV/UF:</b> {e(_ou_linha(dados['emitente_crmv']))}",
                f"<b>Nº de cadastro no MAPA:</b> {e(_ou_linha(dados['emitente_cadastro_mapa']))}",
                f"<b>Estabelecimento:</b> {e(_ou_linha(dados['emitente_empresa']))}",
                f"<b>CNPJ:</b> {e(_ou_linha(dados['emitente_cnpj']))} &nbsp;&nbsp; <b>Registro CFMV/CRMV:</b> {e(_ou_linha(dados['emitente_registro']))}",
                f"<b>Endereço completo:</b> {e(_ou_linha(dados['emitente_endereco']))}",
                f"<b>Telefone:</b> {e(_ou_linha(dados['emitente_telefone']))} &nbsp;&nbsp; <b>E-mail:</b> {e(_ou_linha(dados['emitente_email']))}",
                f"<b>Cidade/UF:</b> {e(_ou_linha(dados['emitente_cidade_uf']))}",
            ],
            estilos,
        )
    )
    story.append(Spacer(1, 1.2 * mm))
    story.append(
        _caixa(
            "Identificação do paciente e do responsável",
            [
                f"<b>Nome do animal:</b> {e(_ou_linha(dados['paciente_nome']))} &nbsp;&nbsp; <b>Espécie:</b> {e(_ou_linha(dados['paciente_especie']))}",
                f"<b>Raça:</b> {e(_ou_linha(dados['paciente_raca']))} &nbsp;&nbsp; <b>Sexo:</b> {e(_ou_linha(dados['paciente_sexo']))} &nbsp;&nbsp; <b>Idade:</b> {e(_ou_linha(dados['paciente_idade']))} &nbsp;&nbsp; <b>Peso:</b> {e(_ou_linha(dados['paciente_peso']))}",
                f"<b>Pelagem/cor:</b> {LINHA_VAZIA} &nbsp;&nbsp; <b>Porte:</b> {LINHA_VAZIA}",
                f"<b>Microchip:</b> {e(_ou_linha(dados['paciente_microchip']))} &nbsp;&nbsp; <b>ID/tatuagem/sinais particulares:</b> {LINHA_VAZIA}",
                f"<b>Tutor/responsável:</b> {e(_ou_linha(dados['tutor_nome']))} &nbsp;&nbsp; <b>CPF:</b> {e(_ou_linha(dados['tutor_cpf']))}",
                f"<b>Endereço completo do tutor:</b> {e(_ou_linha(dados['tutor_endereco']))}",
                f"<b>Telefone do tutor:</b> {e(_ou_linha(dados['tutor_telefone']))}",
                f"<b>Localização do animal/endereço da propriedade:</b> {e(_ou_linha(dados['tutor_endereco']))}",
                "Tratamento coletivo: ( ) sim ( ) não &nbsp;&nbsp; Quantidade de animais: ______",
            ],
            estilos,
        )
    )
    story.append(Spacer(1, 1.2 * mm))

    story.append(_caixa("Prescrição", _linhas_prescricao(dados["itens"], dados["orientacoes"]), estilos))
    story.append(Spacer(1, 1.2 * mm))
    story.append(Paragraph(NOTA_VALIDADE, estilos["nota"]))
    story.append(Spacer(1, 1.2 * mm))

    assinatura_bits: List[Any] = []
    if temp_assinatura and os.path.exists(temp_assinatura):
        try:
            reader = ImageReader(temp_assinatura)
            img_w, img_h = reader.getSize()
            # Mesmo limite da receita comum: 50 mm x 25 mm.
            max_w, max_h = 50 * mm, 25 * mm
            aspect = (img_h / float(img_w)) if img_w else 1
            if aspect > (max_h / max_w):
                draw_h = max_h
                draw_w = max_h / aspect
            else:
                draw_w = max_w
                draw_h = max_w * aspect
            imagem = Image(temp_assinatura, width=draw_w, height=draw_h)
            imagem.hAlign = "LEFT"
            assinatura_bits.append(imagem)
        except Exception:
            pass
    nome = _texto(dados.get("emitente_nome")) or "Médico-veterinário"
    crmv = _texto(dados.get("emitente_crmv"))
    assinatura_bits.append(
        Paragraph(
            f"<b>{e(nome)}</b>" + (f"<br/>{e(crmv)}" if crmv else "<br/>Médico-veterinário"),
            estilos["corpo"],
        )
    )
    story.append(
        _caixa(
            "Data, assinatura e carimbo do prescritor",
            [
                f"<b>Local e data:</b> {e(_ou_linha(dados['emitente_cidade_uf']))}, {e(dados['data'])}",
            ],
            estilos,
            extras=assinatura_bits,
        )
    )

    story.append(Spacer(1, 1.0 * mm))
    story.append(
        _caixa(
            "Identificação do comprador",
            [
                f"Nome: {LINHA_VAZIA}",
                f"RG: {LINHA_VAZIA} &nbsp;&nbsp; CPF/CNPJ: {LINHA_VAZIA}",
                f"Endereço: {LINHA_VAZIA}",
                f"Cidade: {LINHA_VAZIA} &nbsp;&nbsp; UF: __________ &nbsp;&nbsp; CEP: ______________",
                f"Telefone: {LINHA_VAZIA}",
            ],
            estilos,
        )
    )
    story.append(Spacer(1, 1.2 * mm))
    story.append(
        _caixa(
            "Identificação do fornecedor",
            [
                f"Assinatura do farmacêutico / responsável pelo aviamento: {LINHA_VAZIA}",
                "Data: ____/____/________",
                f"Quantidade aviada: {LINHA_VAZIA} &nbsp;&nbsp; Lote: {LINHA_VAZIA}",
                "Registro no verso da via retida, quando couber.",
            ],
            estilos,
        )
    )
    return story


def _gerar_pdf_receituario_controle_especial_bytes(
    atendimento: AtendimentoClinico,
    paciente: Optional[Paciente],
    tutor: Optional[Tutor],
    clinica: Optional[Clinica],
    prescricao: PrescricaoClinica,
    itens: Sequence[PrescricaoItem],
    *,
    emitente: Dict[str, Any],
) -> bytes:
    del clinica  # a clínica do atendimento é parceira; o emitente vem da empresa.
    dados = _montar_dados_receituario(atendimento, paciente, tutor, prescricao, itens, emitente)
    estilos = _estilos()
    temp_files: List[str] = []
    try:
        temp_logo = _imagem_temporaria(dados.get("logomarca_bytes"), ".png")
        temp_assinatura = _imagem_temporaria(dados.get("assinatura_bytes"), ".png")
        if temp_logo:
            temp_files.append(temp_logo)
        if temp_assinatura:
            temp_files.append(temp_assinatura)
            try:
                temp_assinatura = _assinatura_sem_fundo_branco(temp_assinatura)
                temp_files.append(temp_assinatura)
            except Exception:
                pass

        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=15 * mm,
            rightMargin=15 * mm,
            topMargin=10 * mm,
            bottomMargin=10 * mm,
            title=f"Receituário de Controle Especial - Atendimento {atendimento.id}",
        )
        story: List[Any] = []
        story.extend(_story_via(dados, VIA_FARMACIA, estilos, temp_assinatura, temp_logo))
        story.append(PageBreak())
        story.extend(_story_via(dados, VIA_TUTOR, estilos, temp_assinatura, temp_logo))
        doc.build(story)
        return buffer.getvalue()
    finally:
        for temp_file in temp_files:
            try:
                os.unlink(temp_file)
            except OSError:
                pass


def _responder_pdf_receituario_controle_especial(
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
        raise HTTPException(
            status_code=422,
            detail="Preencha a posologia em texto corrido antes de gerar o PDF.",
        )

    exigir_revisao_atual(db, atendimento, prescricao, itens)
    emitente = _obter_dados_emitente(db, current_user)
    pdf_bytes = _gerar_pdf_receituario_controle_especial_bytes(
        atendimento,
        paciente,
        tutor,
        clinica,
        prescricao,
        itens,
        emitente=emitente,
    )
    regras_prescricao._marcar_receita_emitida(db, prescricao)

    paciente_nome = pdf_comum._nome_arquivo_limpo(
        paciente.nome if paciente else "",
        f"paciente_{atendimento.paciente_id}",
    )
    sequencia = regras_prescricao._sequencia_prescricao(prescricao)
    sufixo = "" if sequencia <= 1 else f"_{sequencia}"
    filename = f"receituario_controle_especial{sufixo}_atendimento_{atendimento.id}_{paciente_nome}.pdf"
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers=pdf_comum._headers_download_pdf(filename),
    )


def gerar_pdf_receituario_controle_especial(
    atendimento_id: int,
    request: Request,
    db: Session = Depends(get_db),
):
    current_user = atendimento_api._autenticar_usuario_pdf(request, db)
    atendimento = (
        db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).with_for_update().first()
    )
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")
    prescricao = regras_prescricao._buscar_prescricao_principal(db, atendimento.id)
    if not prescricao:
        raise HTTPException(status_code=404, detail="Prescricao nao encontrada para este atendimento.")
    return _responder_pdf_receituario_controle_especial(
        db,
        atendimento=atendimento,
        prescricao=prescricao,
        current_user=current_user,
    )


def gerar_pdf_receituario_controle_especial_por_id(
    atendimento_id: int,
    prescricao_id: int,
    request: Request,
    db: Session = Depends(get_db),
):
    current_user = atendimento_api._autenticar_usuario_pdf(request, db)
    atendimento = (
        db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).with_for_update().first()
    )
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")
    prescricao = regras_prescricao._carregar_prescricao_do_atendimento(
        db,
        atendimento_id=atendimento.id,
        prescricao_id=prescricao_id,
    )
    return _responder_pdf_receituario_controle_especial(
        db,
        atendimento=atendimento,
        prescricao=prescricao,
        current_user=current_user,
    )
