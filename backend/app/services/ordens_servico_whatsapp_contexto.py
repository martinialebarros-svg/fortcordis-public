"""Preparação dos envios das ordens de serviço pelo WhatsApp: números de
destino da clínica ou do tutor, contexto de cada OS, parâmetros da cobrança
individual, detalhe da cobrança agrupada e números comuns a várias OS.

Os envios em si ficam em ordens_servico.py, porque usam funções que os
testes substituem lá. O texto de cada nome é o mesmo de ordens_servico.py,
que reexporta todos.
"""

from typing import Any, Dict, List, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.clinica import Clinica
from app.models.ordem_servico import OrdemServico
from app.models.tutor import Tutor
from app.services.whatsapp_agenda_service import normalize_whatsapp_number
from app.services.ordens_servico_recibo_pdf import _formatar_moeda_brl, _formatar_data_ddmmaa
from app.services.ordens_servico_consultas import _find_os_with_names, _saldo_em_aberto_os


def _numeros_whatsapp_os(
    os_data: OrdemServico,
    *,
    clinica: Optional[Clinica],
    tutor: Optional[Tutor],
) -> tuple[str, list[str]]:
    origem = str(os_data.origem_atendimento or "clinica_parceira").strip().lower()
    responsavel_tipo = str(
        getattr(os_data, "responsavel_pagamento_tipo", None) or "clinica"
    ).strip().lower()
    if responsavel_tipo == "veterinario":
        nome = str(getattr(os_data, "responsavel_pagamento_nome", None) or "").strip()
        values = [getattr(os_data, "responsavel_pagamento_telefone", None)]
        destinatario = "veterinario parceiro"
    elif origem == "domiciliar":
        nome = str(getattr(tutor, "nome", None) or "").strip()
        values = [getattr(tutor, "whatsapp", None), getattr(tutor, "telefone", None)]
        destinatario = "tutor"
    else:
        nome = str(getattr(clinica, "nome", None) or "").strip()
        values = list(getattr(clinica, "whatsapps", None) or [])
        values.append(getattr(clinica, "telefone", None))
        destinatario = "clinica"

    if not nome:
        raise HTTPException(status_code=409, detail=f"A OS nao possui {destinatario} vinculado para o envio.")

    numbers: list[str] = []
    for value in values:
        try:
            normalized = normalize_whatsapp_number(value)
        except HTTPException:
            continue
        if normalized not in numbers:
            numbers.append(normalized)
    if not numbers:
        raise HTTPException(status_code=409, detail=f"O {destinatario} nao possui WhatsApp cadastrado.")
    return nome, numbers


def _carregar_contexto_whatsapp_os(
    db: Session,
    os_id: int,
    *,
    required_status: str,
) -> Dict[str, Any]:
    row = _find_os_with_names(db, os_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Ordem de servico {os_id} nao encontrada.")

    (
        os_data,
        paciente_nome,
        tutor_id,
        tutor_nome,
        _tutor_telefone,
        _tutor_whatsapp,
        _tutor_email,
        _clinica_nome,
        _clinica_telefone,
        _clinica_email,
        servico_nome,
    ) = row
    if os_data.status != required_status:
        raise HTTPException(
            status_code=409,
            detail=f"A OS {os_data.numero_os or os_data.id} precisa estar como {required_status}.",
        )
    if os_data.paciente_id is None:
        raise HTTPException(status_code=409, detail=f"A OS {os_data.numero_os or os_data.id} nao possui paciente vinculado.")

    tutor = db.query(Tutor).filter(Tutor.id == tutor_id).first() if tutor_id else None
    clinica = db.query(Clinica).filter(Clinica.id == os_data.clinica_id).first() if os_data.clinica_id else None
    recipient_name, registered_numbers = _numeros_whatsapp_os(os_data, clinica=clinica, tutor=tutor)
    origem = str(os_data.origem_atendimento or "clinica_parceira").strip().lower()
    responsavel_tipo = str(
        getattr(os_data, "responsavel_pagamento_tipo", None) or "clinica"
    ).strip().lower()
    if responsavel_tipo == "veterinario":
        recipient_key = f"veterinario:{os_data.responsavel_pagamento_id}"
    else:
        recipient_key = f"tutor:{tutor_id}" if origem == "domiciliar" else f"clinica:{os_data.clinica_id}"

    return {
        "os": os_data,
        "valor_em_aberto": _saldo_em_aberto_os(db, os_data),
        "paciente_nome": str(paciente_nome or "Paciente").strip() or "Paciente",
        "tutor_nome": str(tutor_nome or "Tutor nao informado").strip() or "Tutor nao informado",
        "servico_nome": str(servico_nome or "Servico nao informado").strip() or "Servico nao informado",
        "recipient_name": recipient_name,
        "recipient_key": recipient_key,
        "registered_numbers": registered_numbers,
    }


def _parametros_cobranca_individual(contexto: Dict[str, Any]) -> List[str]:
    os_data = contexto["os"]
    valor_em_aberto = contexto.get("valor_em_aberto", os_data.valor_final)
    return [
        str(contexto["recipient_name"])[:120],
        str(os_data.numero_os or os_data.id)[:120],
        str(contexto["servico_nome"])[:120],
        _formatar_data_ddmmaa(os_data.data_atendimento)[:120],
        str(contexto["tutor_nome"])[:120],
        str(contexto["paciente_nome"])[:120],
        _formatar_moeda_brl(valor_em_aberto)[:120],
    ]


def _detalhe_cobranca_agrupada(contexto: Dict[str, Any]) -> str:
    os_data = contexto["os"]
    valor_em_aberto = contexto.get("valor_em_aberto", os_data.valor_final)
    return (
        f"OS {os_data.numero_os or os_data.id} | {_formatar_data_ddmmaa(os_data.data_atendimento)} | "
        f"{contexto['servico_nome']} | Tutor: {contexto['tutor_nome']} | Pet: {contexto['paciente_nome']} | "
        f"{_formatar_moeda_brl(valor_em_aberto)}"
    )


def _numeros_comuns_contextos_whatsapp(contextos: List[Dict[str, Any]]) -> set[str]:
    if not contextos:
        raise HTTPException(status_code=422, detail="Nenhuma OS informada para o envio.")
    recipient_keys = {str(item["recipient_key"]) for item in contextos}
    if len(recipient_keys) != 1:
        raise HTTPException(status_code=409, detail="As OS agrupadas precisam pertencer ao mesmo destinatario.")

    numeros_comuns = set(contextos[0]["registered_numbers"])
    for contexto in contextos[1:]:
        numeros_comuns.intersection_update(contexto["registered_numbers"])
    if not numeros_comuns:
        raise HTTPException(status_code=409, detail="As OS nao possuem um WhatsApp cadastrado em comum.")
    return numeros_comuns
