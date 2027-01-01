"""Montagem dos dados do recibo das ordens de serviço: leitura das OS
recebidas e dos pagamentos, dados do emissor e configuração do usuário, e a
chamada ao gerador de PDF de ordens_servico_recibo_pdf. Vêm junto a
serialização da OS (_serialize_os) e os auxiliares de valor (CENTAVO e
_to_decimal), de que a montagem depende.

O texto de cada nome é o mesmo de ordens_servico.py, que reexporta todos:
o portal e os testes continuam importando de lá. Nenhum destes nomes é
substituído pelos testes nem chama um nome substituído.
"""

from datetime import datetime
from decimal import Decimal, InvalidOperation
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.clinica import Clinica
from app.models.configuracao import Configuracao
from app.models.configuracao import ConfiguracaoUsuario
from app.models.financeiro import CreditoFinanceiro, OrdemServicoPagamento, Transacao
from app.models.ordem_servico import OrdemServico
from app.models.paciente import Paciente
from app.models.servico import Servico
from app.models.tutor import Tutor
from app.models.user import User
from app.services.ordens_servico_recibo_pdf import _gerar_pdf_recibos_ordens


CENTAVO = Decimal("0.01")


def _to_decimal(value, default: Decimal = Decimal("0.00")) -> Decimal:
    if value is None:
        return default
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return default


def _serialize_os(
    os_data: OrdemServico,
    paciente_nome: Optional[str] = None,
    tutor_id: Optional[int] = None,
    tutor_nome: Optional[str] = None,
    tutor_telefone: Optional[str] = None,
    tutor_whatsapp: Optional[str] = None,
    tutor_email: Optional[str] = None,
    clinica_nome: Optional[str] = None,
    clinica_telefone: Optional[str] = None,
    clinica_email: Optional[str] = None,
    servico_nome: Optional[str] = None,
    valor_recebido: Decimal = Decimal("0.00"),
) -> dict:
    origem_atendimento = str(getattr(os_data, "origem_atendimento", None) or "clinica_parceira").strip() or "clinica_parceira"
    clinica_label = (clinica_nome or "").strip()
    if not clinica_label and origem_atendimento == "domiciliar":
        clinica_label = "Atendimento domiciliar"
    tutor_nome_limpo = str(tutor_nome or "").strip()
    tutor_telefone_limpo = str(tutor_whatsapp or tutor_telefone or "").strip()
    tutor_email_limpo = str(tutor_email or "").strip()
    clinica_telefone_limpo = str(clinica_telefone or "").strip()
    clinica_email_limpo = str(clinica_email or "").strip()
    responsavel_tipo = str(
        getattr(os_data, "responsavel_pagamento_tipo", None) or "clinica"
    ).strip().lower()

    if responsavel_tipo == "veterinario":
        destinatario_tipo = "veterinario"
        destinatario_nome = str(
            getattr(os_data, "responsavel_pagamento_nome", None) or "Veterinario parceiro nao informado"
        ).strip()
        destinatario_telefone = str(
            getattr(os_data, "responsavel_pagamento_telefone", None) or ""
        ).strip()
        destinatario_email = str(
            getattr(os_data, "responsavel_pagamento_email", None) or ""
        ).strip()
    elif origem_atendimento == "domiciliar":
        destinatario_tipo = "tutor"
        destinatario_nome = tutor_nome_limpo or "Tutor nao informado"
        destinatario_telefone = tutor_telefone_limpo
        destinatario_email = tutor_email_limpo
    else:
        destinatario_tipo = "clinica"
        destinatario_nome = clinica_label or "Clinica nao informada"
        destinatario_telefone = clinica_telefone_limpo
        destinatario_email = clinica_email_limpo

    valor_total = _to_decimal(os_data.valor_final).quantize(CENTAVO)
    recebido = (
        valor_total
        if os_data.status == "Pago"
        else min(max(_to_decimal(valor_recebido), Decimal("0.00")), valor_total).quantize(CENTAVO)
    )
    saldo_em_aberto = max(Decimal("0.00"), valor_total - recebido).quantize(CENTAVO)
    return {
        "id": os_data.id,
        "numero_os": os_data.numero_os,
        "agendamento_id": os_data.agendamento_id,
        "laudo_id": os_data.laudo_id,
        "paciente_id": os_data.paciente_id,
        "clinica_id": os_data.clinica_id,
        "responsavel_pagamento_tipo": responsavel_tipo,
        "responsavel_pagamento_id": getattr(os_data, "responsavel_pagamento_id", None),
        "responsavel_pagamento_nome": getattr(os_data, "responsavel_pagamento_nome", None),
        "servico_id": os_data.servico_id,
        "origem_atendimento": origem_atendimento,
        "paciente": paciente_nome or "",
        "tutor_id": tutor_id,
        "tutor": tutor_nome_limpo,
        "tutor_telefone": str(tutor_telefone or "").strip(),
        "tutor_whatsapp": str(tutor_whatsapp or "").strip(),
        "tutor_email": tutor_email_limpo,
        "clinica": clinica_label,
        "clinica_telefone": clinica_telefone_limpo,
        "clinica_email": clinica_email_limpo,
        "destinatario_tipo": destinatario_tipo,
        "destinatario_nome": destinatario_nome,
        "destinatario_telefone": destinatario_telefone,
        "destinatario_email": destinatario_email,
        "servico": servico_nome or "",
        "data_atendimento": str(os_data.data_atendimento) if os_data.data_atendimento else None,
        "tipo_horario": os_data.tipo_horario,
        "valor_servico": float(os_data.valor_servico) if os_data.valor_servico else 0,
        "desconto": float(os_data.desconto) if os_data.desconto else 0,
        "valor_final": float(os_data.valor_final) if os_data.valor_final else 0,
        "valor_recebido": float(recebido),
        "valor_em_aberto": float(saldo_em_aberto),
        "recebimento_parcial": recebido > 0 and saldo_em_aberto > 0,
        "status": os_data.status,
        "observacoes": os_data.observacoes,
        "created_at": str(os_data.created_at) if os_data.created_at else None,
    }


def _parse_os_ids_param(os_ids: Optional[str]) -> List[int]:
    ids: List[int] = []
    for parte in str(os_ids or "").split(","):
        texto = parte.strip()
        if not texto:
            continue
        try:
            valor = int(texto)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Parametro os_ids invalido.") from exc
        if valor > 0 and valor not in ids:
            ids.append(valor)
    if not ids:
        raise HTTPException(status_code=400, detail="Informe ao menos uma OS para gerar o recibo.")
    return ids


def _carregar_configuracao_usuario_recibo(
    db: Session,
    user_id: int,
) -> Optional[ConfiguracaoUsuario]:
    try:
        return (
            db.query(ConfiguracaoUsuario)
            .filter(ConfiguracaoUsuario.user_id == user_id)
            .first()
        )
    except SQLAlchemyError as exc:
        print(f"[recibo-os] Aviso: falha ao carregar configuracao do usuario {user_id}: {exc}")
        return None


def _montar_recibos_os(db: Session, ids: List[int]) -> List[Dict[str, Any]]:
    """Monta os dicionarios de recibo para as OS informadas (somente as ja Pagas sao incluidas)."""
    resultados = (
        db.query(
            OrdemServico,
            Paciente.nome.label("paciente_nome"),
            Tutor.nome.label("tutor_nome"),
            Clinica.nome.label("clinica_nome"),
            Servico.nome.label("servico_nome"),
        )
        .outerjoin(Paciente, OrdemServico.paciente_id == Paciente.id)
        .outerjoin(Tutor, Paciente.tutor_id == Tutor.id)
        .outerjoin(Clinica, OrdemServico.clinica_id == Clinica.id)
        .outerjoin(Servico, OrdemServico.servico_id == Servico.id)
        .filter(OrdemServico.id.in_(ids), OrdemServico.status == "Pago")
        .order_by(OrdemServico.data_atendimento.asc(), OrdemServico.id.asc())
        .all()
    )

    pagamentos_rows = (
        db.query(OrdemServicoPagamento, Transacao)
        .outerjoin(Transacao, Transacao.id == OrdemServicoPagamento.transacao_id)
        .filter(OrdemServicoPagamento.ordem_servico_id.in_(ids))
        .order_by(OrdemServicoPagamento.ordem_servico_id.asc(), OrdemServicoPagamento.data_recebimento.asc())
        .all()
    )
    pagamentos_por_os: Dict[int, List[OrdemServicoPagamento]] = {}
    ordens_com_historico_vinculado: set[int] = set()
    ordens_com_pagamento_orfao: set[int] = set()
    for pagamento, transacao in pagamentos_rows:
        # Desfazer preserva o historico do pagamento e cancela a transacao.
        # Somente uma entrada ainda recebida comprova a composicao atual.
        if pagamento.transacao_id is not None:
            ordens_com_historico_vinculado.add(pagamento.ordem_servico_id)
            if transacao is None:
                ordens_com_pagamento_orfao.add(pagamento.ordem_servico_id)
        if transacao and transacao.tipo == "entrada" and transacao.status in {"Recebido", "Pago"}:
            pagamentos_por_os.setdefault(pagamento.ordem_servico_id, []).append(pagamento)

    creditos_rows = (
        db.query(CreditoFinanceiro)
        .filter(
            CreditoFinanceiro.ordem_servico_id.in_(ids),
            CreditoFinanceiro.origem == "consumo_credito_os",
            CreditoFinanceiro.status == "Ativo",
        )
        .all()
    )
    credito_por_os: Dict[int, float] = {}
    for credito in creditos_rows:
        credito_por_os[credito.ordem_servico_id] = round(
            credito_por_os.get(credito.ordem_servico_id, 0.0) + abs(float(credito.valor or 0)),
            2,
        )

    recibos: List[Dict[str, Any]] = []
    for os_data, paciente_nome, tutor_nome, clinica_nome, servico_nome in resultados:
        if os_data.id in ordens_com_pagamento_orfao:
            raise HTTPException(
                status_code=409,
                detail=f"A OS {os_data.numero_os or os_data.id} possui pagamento sem transacao vinculada. Regularize antes de emitir o recibo.",
            )
        pagamentos_os = pagamentos_por_os.get(os_data.id, [])
        pagamentos = [
            {
                "forma_pagamento_nome": pagamento.forma_pagamento_nome,
                "valor_bruto": float(pagamento.valor_bruto or 0),
                "valor_taxa": float(pagamento.valor_taxa or 0),
                "valor_liquido": float(pagamento.valor_liquido or 0),
                "data_recebimento": pagamento.data_recebimento,
            }
            for pagamento in pagamentos_os
        ]
        datas_recebimento = [pagamento.data_recebimento for pagamento in pagamentos_os if pagamento.data_recebimento]
        valor_credito_utilizado = round(float(credito_por_os.get(os_data.id, 0.0)), 2)
        valor_liquido_total = round(sum(float(item["valor_liquido"] or 0) for item in pagamentos), 2)
        possui_detalhamento_legacy = (
            not pagamentos and valor_credito_utilizado <= 0
            and os_data.id not in ordens_com_historico_vinculado
        )
        cobertura_ativa = sum((_to_decimal(item["valor_bruto"]) for item in pagamentos), Decimal("0.00"))
        cobertura_ativa += _to_decimal(valor_credito_utilizado)
        if not possui_detalhamento_legacy and cobertura_ativa < _to_decimal(os_data.valor_final):
            raise HTTPException(
                status_code=409,
                detail=f"Os recebimentos ativos da OS {os_data.numero_os or os_data.id} nao comprovam sua quitacao. Regularize antes de emitir o recibo.",
            )
        # Sem composicao legada comprovada, o status Pago e o valor da OS nao
        # permitem inferir quais taxas foram aplicadas nem o liquido recebido.
        valor_liquido_exibido = (
            None if possui_detalhamento_legacy
            else round(valor_liquido_total + valor_credito_utilizado, 2)
        )
        recibos.append(
            {
                "id": os_data.id,
                "numero_os": os_data.numero_os,
                "paciente": paciente_nome or "",
                "tutor": tutor_nome or "",
                "responsavel_pagamento_nome": (
                    os_data.responsavel_pagamento_nome if os_data.responsavel_pagamento_tipo == "veterinario" else None
                ),
                "clinica": _serialize_os(
                    os_data,
                    paciente_nome=paciente_nome,
                    tutor_nome=tutor_nome,
                    clinica_nome=clinica_nome,
                    servico_nome=servico_nome,
                ).get("clinica", ""),
                "servico": servico_nome or "",
                "data_atendimento": os_data.data_atendimento,
                "data_recebimento": max(datas_recebimento) if datas_recebimento else os_data.updated_at or os_data.created_at,
                "valor_servico": float(os_data.valor_servico or 0),
                "desconto": float(os_data.desconto or 0),
                "valor_final": float(os_data.valor_final or 0),
                "pagamentos": pagamentos,
                "valor_credito_utilizado": valor_credito_utilizado,
                "possui_detalhamento_legacy": possui_detalhamento_legacy,
                "valor_taxa_total": None if possui_detalhamento_legacy else round(sum(float(item["valor_taxa"] or 0) for item in pagamentos), 2),
                "valor_liquido_total": valor_liquido_total,
                "valor_liquido_exibido": valor_liquido_exibido,
            }
        )

    return recibos


def _carregar_dados_emissor_recibo_empresa(db: Session) -> Dict[str, Any]:
    """Dados de identidade/contato da empresa para o cabecalho do recibo (sem dados de usuario)."""
    configuracao = db.query(Configuracao).first()
    nome_empresa = (
        (configuracao.nome_empresa or "").strip()
        if configuracao and configuracao.nome_empresa
        else "Fort Cordis Cardiologia Veterinaria"
    )
    contato_partes: List[str] = []
    if configuracao:
        if configuracao.telefone:
            contato_partes.append(str(configuracao.telefone).strip())
        if configuracao.email:
            contato_partes.append(str(configuracao.email).strip())
        cidade_estado = " ".join(
            [parte for parte in [configuracao.cidade or "", configuracao.estado or ""] if parte]
        ).strip()
        if cidade_estado:
            contato_partes.append(cidade_estado)
    contato_empresa = " | ".join([p for p in contato_partes if p])

    logomarca = None
    texto_rodape = ""
    assinatura_emitente = None
    if configuracao:
        if configuracao.mostrar_logomarca and configuracao.logomarca_dados:
            logomarca = configuracao.logomarca_dados
        texto_rodape = (configuracao.texto_rodape_laudo or "").strip()
        if configuracao.mostrar_assinatura and configuracao.assinatura_dados:
            assinatura_emitente = configuracao.assinatura_dados

    return {
        "nome_empresa": nome_empresa,
        "contato_empresa": contato_empresa,
        "logomarca": logomarca,
        "texto_rodape": texto_rodape,
        "assinatura_emitente": assinatura_emitente,
    }


def _gerar_pdf_recibos_para_ids(
    *,
    db: Session,
    current_user: User,
    ids: List[int],
    agrupar: bool,
) -> Tuple[bytes, str, List[Dict[str, Any]]]:
    recibos = _montar_recibos_os(db, ids)
    encontrados_ids = {item["id"] for item in recibos}
    faltantes = [os_id for os_id in ids if os_id not in encontrados_ids]
    if faltantes:
        raise HTTPException(
            status_code=400,
            detail=(
                "Algumas OS informadas nao foram encontradas ou ainda nao estao recebidas: "
                + ", ".join(str(item) for item in faltantes)
            ),
        )

    dados_empresa = _carregar_dados_emissor_recibo_empresa(db)
    configuracao_usuario = _carregar_configuracao_usuario_recibo(db, current_user.id)
    # Recibos financeiros representam a empresa: a assinatura/carimbo padrao
    # prevalece sobre a assinatura pessoal do operador que registrou a baixa.
    assinatura_emitente = dados_empresa["assinatura_emitente"]
    crmv_emitente = ""
    if configuracao_usuario:
        if not assinatura_emitente and configuracao_usuario.assinatura_dados:
            assinatura_emitente = configuracao_usuario.assinatura_dados
        crmv_emitente = str(configuracao_usuario.crmv or "").strip()

    pdf_bytes = _gerar_pdf_recibos_ordens(
        recibos=recibos,
        nome_empresa=dados_empresa["nome_empresa"],
        contato_empresa=dados_empresa["contato_empresa"],
        texto_rodape=dados_empresa["texto_rodape"],
        agrupar=agrupar,
        nome_emitente=str(current_user.nome or "").strip() or "Usuario emissor",
        crmv_emitente=crmv_emitente,
        assinatura_emitente_dados=assinatura_emitente,
        logomarca_dados=dados_empresa["logomarca"],
    )

    if agrupar:
        filename = f"recibo_os_agrupado_{datetime.now().strftime('%Y%m%d_%H%M')}.pdf"
    elif len(recibos) == 1:
        filename = f"recibo_os_{recibos[0]['numero_os']}.pdf"
    else:
        filename = f"recibos_os_{datetime.now().strftime('%Y%m%d_%H%M')}.pdf"
    return pdf_bytes, filename, recibos
