"""Contas do recebimento das ordens de serviço: configuração e taxas da forma
de pagamento, nome da bandeira, valores de cada pagamento, momento do
recebimento, saldo de crédito do cliente e o rateio em centavos do
recebimento em lote.

O texto de cada função é o mesmo de ordens_servico.py, que reexporta todas.
Nenhuma delas é substituída pelos testes nem chama um nome substituído.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional, Tuple

from fastapi import HTTPException
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app.models.financeiro import BandeiraCartao, CreditoFinanceiro, FormaPagamentoConfiguracao
from app.services.ordens_servico_recibo_dados import CENTAVO, _to_decimal
from app.schemas.ordem_servico import (
    OrdemServicoPagamentoItemInput,
    OrdemServicoPagamentoLoteItemInput,
)


def _normalizar_codigo_pagamento(valor: Optional[str]) -> str:
    return str(valor or "").strip().lower().replace(" ", "_")


def _resolve_forma_pagamento_config(
    db: Session,
    forma_pagamento_config_id: Optional[int] = None,
    forma_pagamento_codigo: Optional[str] = None,
) -> Optional[FormaPagamentoConfiguracao]:
    if forma_pagamento_config_id:
        config = (
            db.query(FormaPagamentoConfiguracao)
            .filter(FormaPagamentoConfiguracao.id == forma_pagamento_config_id)
            .first()
        )
        if not config:
            raise HTTPException(status_code=400, detail="Forma de pagamento configurada nao encontrada.")
        return config

    codigo = _normalizar_codigo_pagamento(forma_pagamento_codigo)
    if not codigo:
        return None

    return (
        db.query(FormaPagamentoConfiguracao)
        .filter(func.lower(FormaPagamentoConfiguracao.codigo) == codigo)
        .first()
    )


def _obter_bandeira_nome(
    db: Session,
    bandeira_id: Optional[int],
    forma_config: Optional[FormaPagamentoConfiguracao],
) -> Optional[str]:
    id_bandeira = bandeira_id or (forma_config.bandeira_id if forma_config else None)
    if not id_bandeira:
        return None
    bandeira = db.query(BandeiraCartao).filter(BandeiraCartao.id == id_bandeira).first()
    if not bandeira:
        raise HTTPException(status_code=400, detail="Bandeira de cartao informada nao encontrada.")
    return str(bandeira.nome or "").strip() or None


def _montar_momento_recebimento(data_recebimento: Optional[date], now: datetime) -> datetime:
    if data_recebimento is None:
        return now
    return datetime.combine(
        data_recebimento,
        now.time().replace(microsecond=0),
    )


def _calcular_valores_pagamento(
    valor_bruto: float,
    taxa_percentual: float,
    taxa_fixa: float,
) -> Tuple[float, float]:
    taxa = round((float(valor_bruto) * float(taxa_percentual) / 100.0) + float(taxa_fixa), 2)
    if taxa < 0:
        taxa = 0.0
    if taxa > float(valor_bruto) + 1e-9:
        raise HTTPException(
            status_code=400,
            detail="A taxa calculada nao pode ser maior que o valor bruto do pagamento.",
        )
    valor_liquido = round(float(valor_bruto) - taxa, 2)
    return taxa, valor_liquido


def _calcular_saldo_credito_cliente(
    db: Session,
    *,
    paciente_id: Optional[int],
    tutor_id: Optional[int],
) -> float:
    if tutor_id:
        if paciente_id:
            filtro = or_(
                CreditoFinanceiro.tutor_id == tutor_id,
                and_(
                    CreditoFinanceiro.tutor_id.is_(None),
                    CreditoFinanceiro.paciente_id == paciente_id,
                ),
            )
        else:
            filtro = CreditoFinanceiro.tutor_id == tutor_id
    elif paciente_id:
        filtro = CreditoFinanceiro.paciente_id == paciente_id
    else:
        return 0.0

    saldo = (
        db.query(func.coalesce(func.sum(CreditoFinanceiro.valor), 0.0))
        .filter(
            CreditoFinanceiro.tipo_destino == "cliente",
            CreditoFinanceiro.status == "Ativo",
            filtro,
        )
        .scalar()
    )
    return round(float(saldo or 0), 2)


def _ratear_centavos(total: int, pesos: List[int]) -> List[int]:
    """Maior resto deterministico; conserva a soma inclusive para centavos."""
    soma = sum(pesos)
    if soma == 0:
        if total:
            raise ValueError("Rateio sem base para um valor positivo.")
        return [0] * len(pesos)
    parcelas = [total * peso // soma for peso in pesos]
    faltantes = total - sum(parcelas)
    ordem = sorted(range(len(pesos)), key=lambda i: (-(total * pesos[i] % soma), i))
    for indice in ordem[:faltantes]:
        parcelas[indice] += 1
    return parcelas


def _preparar_rateio_recebimento_lote(
    db: Session,
    valores_os: List[int],
    pagamentos: List[OrdemServicoPagamentoLoteItemInput],
) -> Tuple[List[List[OrdemServicoPagamentoItemInput]], List[List[Decimal]]]:
    valores_pagamentos = [int(item.valor * 100) for item in pagamentos]
    if sum(valores_pagamentos) != sum(valores_os):
        raise HTTPException(
            status_code=422,
            detail="O total dos pagamentos deve ser exatamente igual ao total das OS do lote.",
        )
    restantes = list(valores_pagamentos)
    matriz = []
    for valor_os in valores_os:
        parcelas = _ratear_centavos(valor_os, restantes)
        matriz.append(parcelas)
        restantes = [valor - parcela for valor, parcela in zip(restantes, parcelas)]

    por_os: List[List[OrdemServicoPagamentoItemInput]] = [[] for _ in valores_os]
    taxas_por_os: List[List[Decimal]] = [[] for _ in valores_os]
    for indice, pagamento in enumerate(pagamentos):
        config = _resolve_forma_pagamento_config(
            db, pagamento.forma_pagamento_config_id, pagamento.forma_pagamento,
        )
        _obter_bandeira_nome(db, pagamento.bandeira_id, config)
        percentual = _to_decimal(
            pagamento.taxa_percentual if pagamento.taxa_percentual is not None
            else (config.taxa_percentual if config else 0),
        )
        fixa = _to_decimal(
            pagamento.taxa_fixa if pagamento.taxa_fixa is not None
            else (config.taxa_fixa if config else 0),
        )
        if (
            not percentual.is_finite() or not fixa.is_finite()
            or percentual < 0 or percentual > 100 or fixa < 0
            or fixa > pagamento.valor or fixa != fixa.quantize(CENTAVO)
        ):
            raise HTTPException(status_code=422, detail="Taxa invalida para o pagamento do lote.")
        taxa, _ = _calcular_valores_pagamento(float(pagamento.valor), float(percentual), float(fixa))
        pesos = [linha[indice] for linha in matriz]
        taxas = _ratear_centavos(int(Decimal(str(taxa)) * 100), pesos)
        fixas = _ratear_centavos(int(fixa * 100), pesos)
        for indice_os, bruto in enumerate(pesos):
            if not bruto:
                continue
            por_os[indice_os].append(OrdemServicoPagamentoItemInput(
                **{
                    **pagamento.model_dump(),
                    "valor": float(Decimal(bruto) / 100),
                    "taxa_percentual": float(percentual),
                    "taxa_fixa": float(Decimal(fixas[indice_os]) / 100),
                },
            ))
            taxas_por_os[indice_os].append(Decimal(taxas[indice_os]) / 100)
    return por_os, taxas_por_os
