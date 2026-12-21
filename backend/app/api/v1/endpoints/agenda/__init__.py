"""API de agenda e compatibilidade com os caminhos de importação existentes."""

import asyncio
import hashlib
import json
import logging
import math
import os
import re
import secrets
import unicodedata
from datetime import date, timedelta, timezone
from decimal import Decimal
from functools import lru_cache
from queue import Empty
from types import SimpleNamespace
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import and_, exists, func, or_, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from starlette.background import BackgroundTask

from app.api.v1.endpoints.tutores import GeocodeEnderecoPayload, geocode_endereco_tutor
from app.core.agenda_config import (
    DEFAULT_AGENDA_SEMANAL,
    carregar_agenda_excecoes,
    carregar_agenda_feriados,
    carregar_agenda_semanal,
    obter_excecao_data,
    obter_feriado,
    validar_horario_agenda,
)
from app.core.agenda_permissions import usuario_pode_excluir_agendamento
from app.core.agenda_realtime import agenda_realtime_manager
from app.core.agenda_route_rules import carregar_agenda_rota_regras
from app.core.config import settings
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agenda_bloqueio import AgendaBloqueio
from app.models.agendamento import Agendamento
from app.models.auditoria_evento import AuditoriaEvento
from app.models.clinica import Clinica
from app.models.configuracao import Configuracao, ConfiguracaoUsuario
from app.models.laudo import Laudo
from app.models.ordem_servico import OrdemServico
from app.models.paciente import Paciente
from app.models.servico import Servico
from app.models.tutor import Tutor
from app.models.user import User
from app.schemas.agenda_preferencia import AgendaPreferencia
from app.schemas.agendamento import (
    AgendamentoCreate,
    AgendamentoLista,
    AgendamentoResponse,
    AgendamentoUpdate,
)
from app.services import auditoria_service as _auditoria_service
from app.services.agenda_regional_transition import avaliar_transicao_regional
from app.services.agenda_sobreposicao import (
    assinatura as assinatura_sobreposicao,
)
from app.services.agenda_sobreposicao import (
    ler_concessao as ler_concessao_sobreposicao,
)
from app.services.agenda_sobreposicao import (
    validar_conflitos as validar_conflitos_sobreposicao,
)
from app.services.agenda_sobreposicao import (
    validar_pedido as validar_pedido_sobreposicao,
)
from app.services.geocoding_service import GeocodingError
from app.services.google_maps_cost_control import (
    GoogleMapsCostBlocked,
    block_cache_only_lookup,
    cache_only_operation,
)
from app.services.logistica_service import normalizar_perfil, obter_duracao_deslocamento_entidades
from app.services.precos_service import (
    calcular_preco_servico,
    calcular_precos_servicos_em_lote,
    to_decimal,
)
from app.services.push_notifications import send_agenda_push_notification

from . import (
    agendamentos,
    equipe,
    auditoria,
    conflitos,
    destinos,
    disponibilidade,
    funcionamento,
    horarios,
    operacao,
    primeira_saida,
    proximidade,
    realtime,
    relacionados,
    reservas,
    sugestoes,
    transicoes,
    validacao_deslocamento,
)
from .auditoria import (
    _contexto_agendamento_auditoria,
    _descricao_contexto_agendamento,
    _extrair_data_evento_local,
    _parse_detalhes_auditoria,
    _registrar_auditoria_excecao_deslocamento,
    _registrar_auditoria_excecao_operacional_concedida,
)
from .conflitos import _escopo_sobreposicao
from .constantes import (
    AGENDA_RELACIONADOS_MAX_IDS,
    AGENDA_STATUS_BLOQUEIAM_SLOT,
    AGENDA_STATUS_NAO_ANCORA,
    AGENDA_STATUS_PERMITIDOS,
    AGENDA_STATUS_PRE_AGENDADOS,
    AGENDA_WRITE_LOCK_KEY,
    ASSISTENTE_AGENDA_DEFAULT_MAX_WINDOW_DAYS,
    ASSISTENTE_AGENDA_DEFAULT_WINDOW_DAYS,
    ASSISTENTE_AGENDA_HARD_MAX_WINDOW_DAYS,
    ASSISTENTE_AGENDA_MAX_WINDOW_ENV,
    ASSISTENTE_AGENDA_TOKEN_ENV,
    ASSISTENTE_BUSCA_DIA_VAZIO_EXTRA_MAX_DIAS,
    ASSISTENTE_BUSCA_PROGRESSIVA_MAX_DIAS,
    ASSISTENTE_HIERARQUIA_MAX_DATAS,
    ASSISTENTE_HIERARQUIA_MAX_ITENS_POR_DATA,
    DIAS_SEMANA_PT,
    JANELA_OPERACIONAL_ADJACENCIA_ANCORA_MIN,
    LOCAL_TZ,
    MARGEM_MINIMA_PRAZO_RESERVA_MIN,
    MAX_DESLOCAMENTO_TRECHO_VIZINHO_MIN,
    MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN,
    ORIGEM_ATENDIMENTO_DOMICILIAR,
    ORIGEM_ATENDIMENTO_PADRAO,
    ORIGENS_ATENDIMENTO_PERMITIDAS,
    PRAZO_REABILITACAO_RESERVA_HORAS_MAX,
    PRAZO_REABILITACAO_RESERVA_HORAS_MIN,
    PRAZO_REABILITACAO_RESERVA_HORAS_PADRAO,
)
from .consultas import (
    _aplicar_filtros_lista_agenda,
    _build_contains_pattern,
    _normalize_text_filter,
    _parse_agendamento_ids_param,
    _query_agendamentos_com_relacionados,
    _serialize_agendamento,
    _serialize_endereco_relacionado,
    agendamentos_hoje,
    geocode_tutor_para_agendamento,
    listar_agendamentos,
    listar_relacionados_agenda,
    obter_agendamento,
    obter_configuracao_agenda,
)
from .contexto_assistente import (
    _clinicas_ativas_assistente,
    _datas_periodo_assistente,
    _gerar_contexto_operacional_assistente,
    _incrementar_resumo_assistente,
    _merge_intervalos_assistente,
    _obter_max_window_assistente_agenda,
    _parse_data_assistente_agenda,
    _primeiro_nome_paciente_assistente,
    _resolver_periodo_assistente_agenda,
    _resumir_operacional_dia_assistente,
    _serialize_agendamento_assistente_readonly,
    _servicos_ativos_assistente,
    _status_operacional_assistente,
    _validar_acesso_assistente_agenda,
    obter_contexto_assistente_agenda_readonly,
)
from .destinos import (
    _adaptar_destino_operacional_para_logistica,
    _assert_clinica_georreferenciada,
    _assert_tutor_georreferenciado,
    _clinica_tem_localizacao_confiavel,
    _clinicas_mesma_regiao_operacional,
    _criar_destino_operacional_clinica,
    _criar_destino_operacional_tutor,
    _destinos_operacionais_mesma_referencia,
    _destinos_operacionais_mesma_regiao,
    _detalhar_deslocamento_por_clinicas,
    _frase_deslocamento_entre_clinicas,
    _haversine_km,
    _nome_clinica_legivel,
    _nome_clinica_por_id,
    _nome_tutor_por_id,
    _normalizar_localidade,
    _resolver_destino_operacional_agendamento,
    _resolver_destino_operacional_payload,
    _rotulo_clinica_agendamento,
    _rotulo_destino_operacional,
    _tempo_estimado_clinica_ate_base_min,
    _tempo_estimado_destino_operacional_ate_base_min,
    _tutor_tem_endereco_preenchido,
    _tutor_tem_localizacao_confiavel,
    _validar_regras_origem_agendamento,
)
from .disponibilidade import (
    _filtrar_agendamentos_por_janela_funcionamento,
    _folga_cobre_deslocamento,
    _folga_necessaria_entre_destinos,
    _janela_preferencia,
    _listar_agendamentos_ativos_periodo,
    _marcar_slots_adjacentes_ancora,
    _obter_janela_funcionamento_cacheada,
    _obter_janela_funcionamento_data,
    _obter_vizinhos_horario,
    _vizinho_e_ancora_adjacente,
)
from .excecoes import (
    EXCECAO_DESLOCAMENTO_CAMPOS,
    EXCECAO_DESLOCAMENTO_MOTIVO_PADRAO,
    _conceder_excecao_deslocamento,
    _descartar_excecao_deslocamento_obsoleta,
    _excecao_deslocamento_ativa,
    _fingerprint_escopo_deslocamento,
    _limpar_excecao_deslocamento,
)
from .financeiro import _calcular_previsoes_agendamentos_em_lote, resumo_financeiro_agenda
from .funcionamento import (
    _escopo_excecao_agenda_fechada,
    _excecao_agenda_fechada_ativa,
    _motivo_agenda_fechada_confirmavel,
    _obter_regras_agenda,
)
from .horarios import (
    _arredondar_para_proximo_slot,
    _coerce_data_iso,
    _coerce_datetime,
    _coerce_hora_hhmm,
    _combine_date_hhmm,
    _extract_date_filter,
    _formatar_data_com_semana_pt,
    _hora_hhmm_para_minutos,
    _hora_para_minutos,
    _intervalo_local_agendamento,
    _minutos_entre,
    _parse_hora_hhmm,
    _parse_iso_datetime,
    _to_local_aware,
    _to_local_naive,
)
from .modelos import (
    AssistenteEncerramentoPayload,
    AssistenteOfertaPayload,
    OportunidadesDiaPayload,
    ReabilitarReservaPayload,
    SugestaoHorarioPayload,
    SugestaoProximidadePayload,
    ValidarOfertaAssistentePayload,
)
from .ofertas import (
    _classificar_panorama_data_assistente,
    _selecionar_items_hierarquia_data_assistente,
    obter_metricas_funil_assistente,
    orquestrar_ofertas_assistente,
    registrar_encerramento_assistente,
)
from .operacao import (
    _apply_service_duration_if_needed,
    _fill_data_hora_from_inicio,
    _is_slot_overlap_db_error,
    _listar_bloqueios_ativos,
    _resolver_duracao_servico,
    _usuario_tem_papel,
)
from .primeira_saida import (
    _endereco_base_primeira_saida,
    _exigir_primeira_saida_viavel,
    _geocodificar_base_primeira_saida,
)
from .proximidade import _clinicas_mesma_cidade_uf, _contar_agendamentos_clinica_30d
from .realtime import _montar_payload_realtime, _texto_realtime, stream_agenda
from .relacionados import (
    _fetch_related_names,
    _normalizar_origem_atendimento,
    _normalizar_status_agendamento,
    _resolver_tutor_agendamento,
    _resolver_tutor_id_relacionado,
    _status_conta_como_ancora,
    _sync_denormalized_fields,
)
from .reservas import (
    _calcular_prazo_reabilitacao_reserva,
    _exigir_confirmacao_reativacao_reserva_expirada,
    _status_efetivo_agendamento,
    _validar_prazo_reserva,
)
from .rotas import router
from .sugestoes import listar_oportunidades_dia, validar_oferta_assistente_agenda
from .transicoes import reabilitar_reserva_expirada
from .validacao_deslocamento import _capturar_baseline_regional_agendamento

logger = logging.getLogger(__name__)

# Estes colaboradores eram consultados no módulo público a cada chamada.
# Uma substituição no pacote vale apenas para este domínio. Sem substituição,
# a leitura acompanha o valor atual no módulo que implementa o colaborador.
_ORIGENS = {
    "_adquirir_lock_escrita_agenda": operacao,
    "_avaliar_primeira_saida": primeira_saida,
    "_classificar_politica_oferta": proximidade,
    "_commit_agenda_write": operacao,
    "_ensure_agendamento_workflow_columns": operacao,
    "_existe_ancora_proxima_no_dia": proximidade,
    "_expirar_reservas_vencidas": reservas,
    "_listar_agendamentos_ativos_do_dia": disponibilidade,
    "_notificar_agenda_update": realtime,
    "_obter_deslocamento_primeira_saida": primeira_saida,
    "_obter_duracao_deslocamento_cacheado": destinos,
    "_obter_duracao_deslocamento_operacional": destinos,
    "_obter_regras_rota_agenda": primeira_saida,
    "_registrar_evento_funil_assistente": auditoria,
    "_sugerir_horarios_agenda": sugestoes,
    "_validar_agendamento_no_funcionamento": funcionamento,
    "_validar_deslocamento_agendamento": validacao_deslocamento,
    "_validar_paciente_tutor_para_status": relacionados,
    "_validar_slot_disponivel": conflitos,
    "atualizar_agendamento": agendamentos,
    "atualizar_status": transicoes,
    "criar_agendamento": agendamentos,
    "obter_equipe": equipe,
    "salvar_equipe": equipe,
    "datetime": horarios,
    "deletar_agendamento": agendamentos,
    "estimar_deslocamento": primeira_saida,
    "geocodificar_endereco_google": primeira_saida,
    "inspect": operacao,
    "obter_duracao_deslocamento": destinos,
    "registrar_auditoria": _auditoria_service,
    "schedule_pending_os_payment_reminder": transicoes,
    "send_financeiro_push_notification": transicoes,
    "sugerir_agendamento_proximo": proximidade,
    "sugerir_horarios_agenda": sugestoes,
}


def __getattr__(nome):
    if nome in _ORIGENS:
        return getattr(_ORIGENS[nome], nome)
    raise AttributeError(f"module {__name__!r} has no attribute {nome!r}")


def __dir__():
    return sorted(globals().keys() | _ORIGENS.keys())


__all__ = [
    nome for nome, valor in globals().items()
    if not nome.startswith("_") and getattr(valor, "__package__", None) != __name__
] + [nome for nome in _ORIGENS if not nome.startswith("_")]
