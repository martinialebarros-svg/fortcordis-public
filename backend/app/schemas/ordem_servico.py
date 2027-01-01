"""Modelos de entrada (Pydantic) das rotas de ordens de serviço: edição,
ajuste de valor, recebimento individual e em lote, e envios pelo WhatsApp.

O texto de cada modelo é o mesmo de app/api/v1/endpoints/ordens_servico.py,
que reexporta todos: as rotas e os testes continuam achando os nomes lá.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class OrdemServicoUpdate(BaseModel):
    paciente_id: Optional[int] = None
    clinica_id: Optional[int] = None
    servico_id: Optional[int] = None
    data_atendimento: Optional[datetime] = None
    tipo_horario: Optional[str] = Field(default=None, pattern="^(comercial|plantao)$")

    valor_servico: Optional[float] = Field(default=None, ge=0)
    desconto: Optional[float] = Field(default=None, ge=0)

    observacoes: Optional[str] = None
    status: Optional[str] = None
    recalcular_preco: bool = False


class OrdemServicoAjustarValorInput(BaseModel):
    valor_final_esperado: Decimal = Field(..., ge=0, max_digits=10, decimal_places=2)
    novo_valor_final: Decimal = Field(..., gt=0, max_digits=10, decimal_places=2)
    motivo: str = Field(..., max_length=500)


class OrdemServicoPagamentoItemInput(BaseModel):
    forma_pagamento_config_id: Optional[int] = Field(default=None, ge=1)
    forma_pagamento: Optional[str] = None
    bandeira_id: Optional[int] = Field(default=None, ge=1)
    valor: float = Field(..., gt=0)
    data_recebimento: Optional[date] = None
    taxa_percentual: Optional[float] = Field(default=None, ge=0)
    taxa_fixa: Optional[float] = Field(default=None, ge=0)
    observacoes: Optional[str] = None


class OrdemServicoReceberInput(BaseModel):
    forma_pagamento: Optional[str] = "dinheiro"
    data_recebimento: Optional[date] = None
    pagamentos: Optional[List[OrdemServicoPagamentoItemInput]] = None
    valor_final_esperado: Optional[Decimal] = None
    saldo_em_aberto_esperado: Optional[Decimal] = Field(default=None, ge=0)
    idempotency_key: Optional[str] = Field(default=None, min_length=8, max_length=128)
    desconto: Optional[float] = Field(default=None, ge=0)
    valor_credito_utilizado: float = Field(default=0, ge=0)
    destino_credito_excedente: str = Field(default="cliente", pattern="^(cliente|clinica|nenhum)$")
    observacoes_credito: Optional[str] = None


class OrdemServicoReceberLoteItemInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    os_id: int = Field(..., ge=1)
    valor_final_esperado: Decimal = Field(..., ge=0, max_digits=10, decimal_places=2)
    saldo_em_aberto_esperado: Optional[Decimal] = Field(default=None, ge=0)


class OrdemServicoPagamentoLoteItemInput(OrdemServicoPagamentoItemInput):
    model_config = ConfigDict(extra="forbid")

    valor: Decimal = Field(..., gt=0, max_digits=13, decimal_places=2)
    taxa_percentual: Optional[Decimal] = Field(default=None, ge=0, le=100)
    taxa_fixa: Optional[Decimal] = Field(default=None, ge=0, le=Decimal("99999999999.99"))


class OrdensServicoReceberLoteInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    ordens: List[OrdemServicoReceberLoteItemInput] = Field(..., min_length=1, max_length=200)
    pagamentos: List[OrdemServicoPagamentoLoteItemInput] = Field(..., min_length=1, max_length=20)
    data_recebimento: Optional[date] = None
    idempotency_key: Optional[str] = Field(default=None, min_length=8, max_length=128)


class OrdemServicoWhatsAppInput(BaseModel):
    idempotency_key: str = Field(..., min_length=8, max_length=128)
    destination: Optional[str] = Field(default=None, max_length=32)


class OrdensServicoWhatsAppAgrupadoInput(OrdemServicoWhatsAppInput):
    os_ids: List[int] = Field(..., min_length=2, max_length=20)


OrdemServicoWhatsAppTemplateKey = Literal["receiptAvailable", "pendingPaymentReminder"]
