"""Os sete modelos Pydantic de entrada para sugestões, ofertas e reabilitação de reservas."""

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.agenda_preferencia import AgendaPreferencia

from .constantes import (
    ORIGEM_ATENDIMENTO_PADRAO,
    PRAZO_REABILITACAO_RESERVA_HORAS_MAX,
    PRAZO_REABILITACAO_RESERVA_HORAS_MIN,
)


class SugestaoHorarioPayload(BaseModel):
    preferencia: Optional[AgendaPreferencia] = None
    data: str = Field(..., description="Data no formato YYYY-MM-DD")
    origem_atendimento: Literal["clinica_parceira", "domiciliar"] = Field(default=ORIGEM_ATENDIMENTO_PADRAO)
    clinica_id: Optional[int] = Field(default=None, ge=1)
    tutor_id: Optional[int] = Field(default=None, ge=1)
    servico_id: Optional[int] = Field(default=None, ge=1)
    duracao_minutos: Optional[int] = Field(default=None, ge=5, le=720)
    intervalo_minutos: int = Field(default=15, ge=5, le=120)
    limite: int = Field(default=8, ge=1, le=50)
    perfil_deslocamento: str = Field(default="comercial")
    ignorar_agendamento_id: Optional[int] = Field(default=None, ge=1)


class OportunidadesDiaPayload(BaseModel):
    data: str
    servico_id: Optional[int] = Field(default=None, ge=1)
    limite: Optional[int] = Field(default=20, ge=1, le=50)


class ValidarOfertaAssistentePayload(BaseModel):
    inicio: str = Field(..., description="Inicio exato da oferta em horario local, YYYY-MM-DD HH:mm")
    origem_atendimento: Literal["clinica_parceira", "domiciliar"] = Field(default=ORIGEM_ATENDIMENTO_PADRAO)
    clinica_id: Optional[int] = Field(default=None, ge=1)
    tutor_id: Optional[int] = Field(default=None, ge=1)
    servico_id: Optional[int] = Field(default=None, ge=1)
    duracao_minutos: Optional[int] = Field(default=None, ge=5, le=720)
    perfil_deslocamento: str = Field(default="comercial")
    ignorar_agendamento_id: Optional[int] = Field(default=None, ge=1)


class SugestaoProximidadePayload(BaseModel):
    preferencia: Optional[AgendaPreferencia] = None
    origem_atendimento: Literal["clinica_parceira", "domiciliar"] = Field(default=ORIGEM_ATENDIMENTO_PADRAO)
    clinica_id: Optional[int] = Field(default=None, ge=1)
    tutor_id: Optional[int] = Field(default=None, ge=1)
    data: Optional[str] = Field(default=None, description="Data no formato YYYY-MM-DD")
    data_contato: Optional[str] = Field(default=None, description="Data do contato no formato YYYY-MM-DD")
    servico_id: Optional[int] = Field(default=None, ge=1)
    duracao_minutos: Optional[int] = Field(default=None, ge=5, le=720)
    intervalo_minutos: int = Field(default=30, ge=5, le=120)
    limite_sugestoes_operacionais: int = Field(default=8, ge=1, le=50)
    perfil_deslocamento: str = Field(default="comercial")
    limite_minutos: int = Field(default=25, ge=1, le=180)
    ignorar_agendamento_id: Optional[int] = Field(default=None, ge=1)
    incluir_mesma_clinica: bool = Field(default=True)
    janela_dias_proximidade: int = Field(default=7, ge=0, le=30)


class AssistenteEncerramentoPayload(BaseModel):
    tipo: Literal["solicitacao_excecao", "encerramento_sem_agendamento"] = Field(...)
    motivo: str = Field(..., min_length=5, max_length=1200)
    origem_atendimento: Optional[Literal["clinica_parceira", "domiciliar"]] = Field(default=None)
    clinica_id: Optional[int] = Field(default=None, ge=1)
    tutor_id: Optional[int] = Field(default=None, ge=1)
    servico_id: Optional[int] = Field(default=None, ge=1)
    data_referencia: Optional[str] = Field(default=None, description="Data no formato YYYY-MM-DD")
    data_contato: Optional[str] = Field(default=None, description="Data do primeiro contato no formato YYYY-MM-DD")
    contexto: Optional[dict[str, Any]] = Field(default=None)


class AssistenteOfertaPayload(BaseModel):
    preferencia: Optional[AgendaPreferencia] = None
    origem_atendimento: Literal["clinica_parceira", "domiciliar"] = Field(default=ORIGEM_ATENDIMENTO_PADRAO)
    clinica_id: Optional[int] = Field(default=None, ge=1)
    tutor_id: Optional[int] = Field(default=None, ge=1)
    data: Optional[str] = Field(default=None, description="Data no formato YYYY-MM-DD")
    data_contato: Optional[str] = Field(default=None, description="Data do contato no formato YYYY-MM-DD")
    servico_id: Optional[int] = Field(default=None, ge=1)
    duracao_minutos: Optional[int] = Field(default=None, ge=5, le=720)
    intervalo_minutos: int = Field(default=30, ge=5, le=120)
    limite: int = Field(default=8, ge=1, le=50)
    perfil_deslocamento: str = Field(default="comercial")
    limite_minutos: int = Field(default=25, ge=1, le=180)
    ignorar_agendamento_id: Optional[int] = Field(default=None, ge=1)
    incluir_mesma_clinica: bool = Field(default=True)
    janela_dias_proximidade: int = Field(default=7, ge=0, le=30)


class ReabilitarReservaPayload(BaseModel):
    prazo_confirmacao_horas: Optional[float] = Field(
        default=None,
        ge=PRAZO_REABILITACAO_RESERVA_HORAS_MIN,
        le=PRAZO_REABILITACAO_RESERVA_HORAS_MAX,
        description="Novo prazo de confirmacao em horas contadas de agora (padrao 3h).",
    )
    reserva_expira_em: Optional[datetime] = Field(
        default=None,
        description="Prazo exato de confirmacao; quando informado, ignora prazo_confirmacao_horas.",
    )
    confirmar_slot_reserva_expirada: bool = Field(default=False)
    confirmar_conflito_deslocamento: bool = Field(default=False)
    motivo_excecao_deslocamento: Optional[str] = Field(
        default=None,
        description="Motivo registrado ao conceder a excecao de conflito de rota.",
    )
