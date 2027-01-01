"""API de atendimento e compatibilidade com os caminhos de importação existentes."""

import json
import logging
import os
import re
import tempfile
import unicodedata
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from io import BytesIO
from typing import Any, Dict, List, Optional, Union
from xml.sax.saxutils import escape as xml_escape

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import and_, func, or_, text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.v1.endpoints.ordens_servico import _bloquear_os_para_escrita
from app.core.agenda_realtime import agenda_realtime_manager
from app.core.portal_release import PORTAL_RELEASED_STATUS, is_portal_released_status
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.atendimento_clinico import (
    AlertaClinico,
    AnexoAtendimento,
    AtendimentoClinico,
    DocumentoAtendimento,
    DocumentoAtendimentoTemplate,
    EvolucaoClinica,
    ExameAjuste,
    Medicamento,
    PrescricaoClinica,
    PrescricaoItem,
    PrescricaoItemAjuste,
    UploadDedupeMetrica,
)
from app.models.catalogo_exame import CatalogoExame, PainelExame, PainelExameItem
from app.models.clinica import Clinica
from app.models.configuracao import Configuracao, ConfiguracaoUsuario
from app.models.laudo import Exame, Laudo
from app.models.ordem_servico import OrdemServico
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.models.user import User
from app.schemas.atendimento import (
    AdendoPayload,
    AlertaPayload,
    AnexoPayload,
    AtendimentoCreatePayload,
    AtendimentoFinalizarPayload,
    AtendimentoUpdatePayload,
    CatalogoExameCustomPayload,
    ClinicalPhrasePayload,
    DiagnosticoPayload,
    DocumentoAtendimentoCreatePayload,
    DocumentoAtendimentoUpdatePayload,
    DocumentoTemplatePayload,
    EvolucaoPayload,
    ExameSolicitacaoPayload,
    MedicamentoPayload,
    PainelExamePayload,
    PrescricaoComplementarPayload,
    PrescricaoItemPayload,
    PrescricaoPayload,
    PrescricaoPreviewPayload,
    PrescricaoSyncPayload,
    TriagemPayload,
)
from app.services import auditoria_service as _auditoria_service
from app.services.atendimento.catalogo_exame_custom_service import (
    gerar_codigo_unico_catalogo_exame,
    obter_catalogo_exame_customizado,
)
from app.services.atendimento.clinical_phrase_crud_service import (
    atualizar_frase_clinica,
    criar_frase_clinica,
    desativar_frase_clinica,
    restaurar_frase_clinica,
)
from app.services.atendimento.document_context_service import (
    atualizar_documento_template_se_contexto_mudou as atualizar_documento_template_se_contexto_mudou_service,
)
from app.services.atendimento.document_context_service import (
    carregar_contexto_entidades_documento as carregar_contexto_entidades_documento_service,
)
from app.services.atendimento.document_context_service import (
    identificar_variaveis_vazias as identificar_variaveis_vazias_service,
)
from app.services.atendimento.document_context_service import (
    montar_contexto_template_documento as montar_contexto_template_documento_service,
)
from app.services.atendimento.document_context_service import (
    renderizar_template_documento as renderizar_template_documento_service,
)
from app.services.atendimento.document_crud_service import (
    agora_documento,
    auditar_documento,
    validar_documento_ativo,
    validar_versao_documento,
)
from app.services.atendimento.document_crud_service import (
    atualizar_documento_atendimento as atualizar_documento_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    excluir_documento_atendimento as excluir_documento_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    listar_documentos_atendimento as listar_documentos_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    obter_documento_atendimento_ou_404 as obter_documento_atendimento_ou_404_service,
)
from app.services.atendimento.document_crud_service import (
    restaurar_documento_atendimento as restaurar_documento_atendimento_service,
)
from app.services.atendimento.document_crud_service import (
    serializar_documento_atendimento as serializar_documento_atendimento_service,
)
from app.services.atendimento.document_template_crud_service import (
    atualizar_template_documento,
    criar_template_documento,
    desativar_template_documento,
    listar_templates_documento,
    obter_template_documento_ou_404,
    restaurar_template_documento,
)
from app.services.atendimento.edit_history_service import listar_historico_edicoes
from app.services.atendimento.painel_service import (
    CUSTOM_PAINEL_EXAME_PREFIX,
    gerar_codigo_unico_painel_exame,
    obter_painel_exame_customizado,
    resolver_ids_catalogo_exames,
    serializar_painel_exame_com_itens,
    substituir_itens_painel_exame,
)
from app.services.atendimento_upload_service import (
    AttachmentTooLargeError,
    AttachmentTypeError,
    build_upload_dedupe_key,
)
from app.services.attachment_download_service import (
    attachment_has_download_source,
    attachment_is_verified_pdf,
    build_attachment_download_response,
)
from app.services.clinical_phrase_service import montar_contexto_frases_clinicas
from app.services.exam_catalog_service import (
    catalogo_exame_to_dict,
    montar_contexto_catalogo_exames,
)
from app.services.medication_automation import analyze_prescription_items, medication_to_dict
from app.services.portal_clinic_device_trust_service import revoke_trusts_for_exam
from app.services.portal_clinic_exam_link_service import revoke_links_for_exam
from app.services.push_notifications import (
    send_agenda_push_notification,
    send_financeiro_push_notification,
)
from app.services.upload_dedupe_cleanup_service import (
    UPLOAD_DEDUPE_CLEANUP_EXECUTOR_MANUAL,
    UploadDedupeCleanupBusyError,
    UploadDedupeCleanupExecutionError,
)
from app.utils.paciente_helpers import normalizar_sexo_paciente
from app.utils.paciente_idade import dados_idade_paciente, idade_do_paciente
from app.utils.pdf_laudo import (
    create_pdf_styles,
    criar_cabecalho,
    criar_secao_assinatura,
    criar_titulo_secao,
    footer_todas_paginas,
)

from . import (
    anexos,
    conclusao,
    consultas,
    exames,
    finalizacao,
    metricas_upload,
    pdf_comum,
    pdf_prescricoes,
    pdf_receituario_controle_especial,
    portal_exames,
    prescricoes,
)
from .adendos import (
    ADENDO_TIPO_LABELS,
    ADENDO_TIPOS_CANONICOS,
    _carregar_adendo_do_atendimento,
    _carregar_adendos_serializados,
    _normalizar_tipo_adendo,
    _serialize_adendo,
    _tipo_adendo,
    _titulo_adendo,
    criar_adendo,
    criar_evolucao,
    listar_adendos,
    listar_evolucoes,
)
from .alertas import atualizar_alerta, criar_alerta, desativar_alerta, listar_alertas_paciente
from .anexos import (
    _find_existing_upload_anexo_by_dedupe_key,
    baixar_arquivo_anexo,
    criar_anexo,
    excluir_anexo,
    listar_anexos,
    upload_anexo,
)
from .arquivos_anexos import (
    _anexo_eh_pdf,
    _excluir_anexo_registro,
    _excluir_anexos_por_atendimento,
    _excluir_anexos_por_exame,
    _serialize_anexo,
)
from .catalogos import (
    _aplicar_payload_catalogo_exame_customizado,
    _normalizar_sinonimos_catalogo_exame,
    _validar_nome_catalogo_exame_disponivel,
    atualizar_catalogo_exame_customizado_atendimento,
    atualizar_painel_customizado_atendimento,
    criar_catalogo_exame_customizado_atendimento,
    criar_painel_customizado_atendimento,
    excluir_catalogo_exame_customizado_atendimento,
    excluir_painel_customizado_atendimento,
    listar_catalogo_exames_atendimento,
    listar_paineis_customizados_atendimento,
)
from .conclusao import (
    ATENDIMENTO_AGENDA_STATUS_TERMINAIS,
    ATENDIMENTO_FINALIZATION_LOCK_KEY,
    ATENDIMENTO_STATUS_CANONICOS,
    ATENDIMENTO_TIPOS_HORARIO,
    ORIGEM_ATENDIMENTO_DOMICILIAR,
    ORIGEM_ATENDIMENTO_PADRAO,
    _adquirir_lock_finalizacao,
    _buscar_os_ativa,
    _calcular_pendencias_documentacao,
    _carregar_e_validar_agendamento_atendimento,
    _commit_atendimento_com_guard,
    _condicao_sql_documentacao_incompleta,
    _gerar_numero_os_finalizacao,
    _normalizar_diagnostico,
    _normalizar_origem_atendimento,
    _normalizar_status_atendimento,
    _normalizar_tipo_horario_atendimento,
    _normalizar_token_status_atendimento,
    _raise_atendimento_integrity_conflict,
    _status_atendimento_concluido,
    _tem_texto_clinico,
    _validar_primeira_conclusao_atendimento,
)
from .consultas import (
    listar_atendimentos,
    obter_atendimento,
    obter_contexto_agendamento,
    obter_historico_edicoes_atendimento,
)
from .datas import (
    ATENDIMENTO_LOCAL_TZ,
    _formatar_data_curta,
    _formatar_data_hora,
    _parse_datetime,
    _to_iso,
    _to_local_naive,
    _to_operational_iso,
)
from .documentos import (
    atualizar_documento_atendimento,
    atualizar_template_documento_atendimento,
    criar_documento_atendimento,
    criar_template_documento_atendimento,
    desativar_template_documento_atendimento,
    excluir_documento_atendimento,
    listar_documentos_atendimento,
    listar_templates_documentos_atendimento,
    restaurar_documento_atendimento,
    restaurar_template_documento_atendimento,
)
from .exames import (
    _contar_anexos_por_exame,
    _derivar_status_exame,
    _map_ajustes_por_exame,
    _map_exame,
    _motivo_bloqueio_exclusao_exame,
    _normalizar_status,
    _registrar_ajuste_exame,
    _status_exame_concluido,
    _status_exame_regressao_bloqueada,
)
from .finalizacao import excluir_atendimento, finalizar_atendimento
from .frases import (
    atualizar_frase_clinica_atendimento,
    criar_frase_clinica_atendimento,
    desativar_frase_clinica_atendimento,
    listar_frases_clinicas_atendimento,
    restaurar_frase_clinica_atendimento,
)
from .historico import (
    _montar_timeline_paciente,
    _resumir_texto_timeline,
    historico_paciente,
    timeline_paciente,
)
from .medicamentos import (
    _serialize_medicamento,
    atualizar_medicamento,
    criar_medicamento,
    desativar_medicamento,
    listar_medicamentos,
)
from .metricas_upload import (
    UPLOAD_DEDUPE_EVENT_COLLISION,
    UPLOAD_DEDUPE_EVENT_PRECHECK,
    UPLOAD_DEDUPE_EVENT_UPLOAD_NOVO,
    UPLOAD_DEDUPE_EVENTS_VALIDOS,
    _parse_upload_metrics_date,
    _require_admin_cleanup_access,
    consultar_metricas_upload_dedupe,
    consultar_status_cleanup_upload_dedupe_metricas,
    executar_cleanup_upload_dedupe_metricas,
)
from .pdf_comum import (
    _formatar_moeda_brl,
    _headers_download_pdf,
    _montar_dados_pdf_documento,
    _montar_story_cabecalho_atendimento,
    _nome_arquivo_limpo,
    _pdf_escape,
    _texto_pdf_html,
)
from .pdf_documentos import (
    _DOCUMENTO_PDF_ITALICO_RE,
    _DOCUMENTO_PDF_NEGRITO_RE,
    _atualizar_documento_template_se_contexto_mudou,
    _gerar_pdf_documento_atendimento_bytes,
    _renderizar_linha_documento_pdf,
    _texto_pdf_html_documento,
    gerar_pdf_documento_atendimento,
)
from .pdf_exames import _gerar_pdf_exames_bytes, gerar_pdf_solicitacao_exames
from .pdf_prescricoes import (
    _gerar_pdf_prescricao_preview_bytes,
    _prescricao_criar_box_texto,
    _prescricao_criar_card_info,
    _prescricao_criar_card_prescricao,
    _responder_pdf_prescricao,
    gerar_pdf_prescricao,
    gerar_pdf_prescricao_por_id,
    preview_pdf_prescricao,
)
from .pdf_receituario_controle_especial import (
    gerar_pdf_receituario_controle_especial,
    gerar_pdf_receituario_controle_especial_por_id,
)
from .portal_exames import (
    PORTAL_EXAME_RELEASE_MESSAGE,
    _normalizar_tipo_exame_portal_externo,
    liberar_exame_no_portal,
    revogar_liberacao_exame_no_portal,
)
from .prescricoes import (
    _auditar_edicao_prescricao,
    _buscar_prescricao_principal,
    _carregar_prescricao_do_atendimento,
    _map_ajustes_por_item,
    _map_prescricao_item,
    _marcar_receita_emitida,
    _montar_prescricao_dict,
    _obter_nome_medicamento,
    _proxima_sequencia_prescricao,
    _registrar_ajuste_prescricao,
    _resolver_peso_referencia,
    _sequencia_prescricao,
    _serializar_prescricao,
    _snapshot_prescricao,
    atualizar_prescricao,
    criar_prescricao_complementar,
)
from .prontuario import (
    _CAMPOS_CONTEUDO_CLINICO_AUDITAVEIS,
    _auditar_conteudo_clinico_atualizado,
    _diff_conteudo_clinico,
    _resolver_especie_paciente,
    _resolver_tutor_paciente,
    _snapshot_conteudo_clinico,
    _snapshot_exames,
    atualizar_atendimento,
    criar_atendimento,
)
from .rotas import router

logger = logging.getLogger(__name__)

# Estes colaboradores eram consultados no módulo público a cada chamada.
# Uma substituição no pacote vale apenas para este domínio. Sem substituição,
# a leitura acompanha o valor atual no módulo que implementa o colaborador.
_ORIGENS = {
    "_auditar_conclusao_com_pendencias": conclusao,
    "_auditar_desvinculo_agendamento": conclusao,
    "_auditar_transicao_exame_portal": portal_exames,
    "_autenticar_usuario_pdf": pdf_comum,
    "_emitir_efeitos_finalizacao": finalizacao,
    "_gerar_pdf_prescricao_bytes": pdf_prescricoes,
    "_montar_detalhe_atendimento": consultas,
    "_obter_branding_pdf_documento": pdf_comum,
    "_registrar_upload_dedupe_metrica": metricas_upload,
    "_sync_exames": exames,
    "_sync_prescricao": prescricoes,
    "calcular_preco_servico": finalizacao,
    "calculate_attachment_sha256": anexos,
    "desfazer_recebimento_ordem": finalizacao,
    "get_upload_dedupe_cleanup_status": metricas_upload,
    "registrar_auditoria": _auditoria_service,
    "remove_atendimento_attachment_file": anexos,
    "run_upload_dedupe_cleanup": metricas_upload,
    "store_atendimento_attachment_file": anexos,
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
