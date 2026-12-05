"""Política de oferta por clínica, busca de âncoras e sugestões por proximidade."""

from datetime import timedelta
from typing import Any, Optional

from fastapi import Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.user import User
from app.schemas.agenda_preferencia import AgendaPreferencia
from app.services.logistica_service import normalizar_perfil

from . import destinos, disponibilidade, horarios, relacionados
from .constantes import LOCAL_TZ, ORIGEM_ATENDIMENTO_PADRAO
from .modelos import SugestaoHorarioPayload, SugestaoProximidadePayload


def _contar_agendamentos_clinica_30d(
    db: Session,
    *,
    clinica_id: int,
    data_ref_iso: str,
) -> int:
    try:
        data_ref = agenda_api.datetime.strptime(data_ref_iso, "%Y-%m-%d").date()
    except ValueError:
        data_ref = horarios._agora(LOCAL_TZ).date()
    inicio = (data_ref - timedelta(days=30)).isoformat()
    fim = data_ref.isoformat()
    count = (
        db.query(Agendamento.id)
        .filter(Agendamento.clinica_id == clinica_id)
        .filter(Agendamento.status != "Cancelado")
        .filter(func.date(Agendamento.inicio) >= inicio)
        .filter(func.date(Agendamento.inicio) <= fim)
        .count()
    )
    return int(count or 0)


def _existe_ancora_proxima_no_dia(
    db: Session,
    *,
    clinica_id: int,
    data_iso: str,
    limite_minutos: int,
    perfil_deslocamento: str,
    agendamento_id_excluir: Optional[int] = None,
) -> bool:
    if limite_minutos <= 0:
        return False
    janela_inicio, janela_fim, _motivo = disponibilidade._obter_janela_funcionamento_data(db, data_iso)
    if janela_inicio is None or janela_fim is None:
        return False

    agendamentos_dia = agenda_api._listar_agendamentos_ativos_do_dia(
        db,
        data_iso,
        agendamento_id_excluir=agendamento_id_excluir,
    )
    agendamentos_dia = disponibilidade._filtrar_agendamentos_por_janela_funcionamento(
        db,
        agendamentos_dia,
        cache_janelas={data_iso: (janela_inicio, janela_fim, None)},
    )
    clinica_ref = db.query(Clinica).filter(Clinica.id == clinica_id).first()
    clinicas_cache: dict[int, Optional[Clinica]] = {}
    ancoras_mesma_cidade = 0

    def _get_clinica_cached(cid: int) -> Optional[Clinica]:
        if cid not in clinicas_cache:
            clinicas_cache[cid] = db.query(Clinica).filter(Clinica.id == cid).first()
        return clinicas_cache[cid]

    cache_duracoes: dict[tuple[int, int, str, bool], tuple[int, str]] = {}
    perfil_norm = normalizar_perfil(perfil_deslocamento)
    for item in agendamentos_dia:
        status_item = (str(item.get("status") or "").strip() or "Agendado")
        if not relacionados._status_conta_como_ancora(status_item):
            continue
        clinica_item_id = int(item.get("clinica_id") or 0)
        if clinica_item_id <= 0:
            continue
        if clinica_item_id == clinica_id:
            return True
        duracao_min, _fonte = agenda_api._obter_duracao_deslocamento_cacheado(
            db,
            origem_clinica_id=clinica_id,
            destino_clinica_id=clinica_item_id,
                perfil=perfil_norm,
                permitir_estimativa_fallback=True,
                cache=cache_duracoes,
            )
        if duracao_min > 0 and duracao_min <= limite_minutos:
            return True
        if duracao_min <= 0:
            clinica_item = _get_clinica_cached(clinica_item_id)
            if not destinos._clinicas_mesma_regiao_operacional(clinica_ref, clinica_item):
                continue
            ancoras_mesma_cidade += 1
            if ancoras_mesma_cidade >= 1:
                # Fallback operacional: se a matriz ainda nao tem duracoes, mas existe
                # ancora valida na mesma cidade/UF para D+2, libera a ancoragem.
                return True
    return False


def _clinicas_mesma_cidade_uf(
    db: Session,
    *,
    clinica_a_id: int,
    clinica_b_id: int,
    cache: Optional[dict[int, Optional[Clinica]]] = None,
) -> bool:
    clinicas_cache = cache if isinstance(cache, dict) else {}

    def _get_clinica(cid: int) -> Optional[Clinica]:
        if cid not in clinicas_cache:
            clinicas_cache[cid] = db.query(Clinica).filter(Clinica.id == cid).first()
        return clinicas_cache[cid]

    clinica_a = _get_clinica(int(clinica_a_id or 0))
    clinica_b = _get_clinica(int(clinica_b_id or 0))
    return destinos._clinicas_mesma_regiao_operacional(clinica_a, clinica_b)


def _classificar_politica_oferta(
    db: Session,
    *,
    clinica_id: int,
    data_contato_iso: str,
    perfil_deslocamento: str,
    regras_rota: dict,
    agendamento_id_excluir: Optional[int] = None,
    preferencia: Optional[AgendaPreferencia] = None,
) -> dict[str, Any]:
    thresholds = regras_rota.get("thresholds") if isinstance(regras_rota.get("thresholds"), dict) else {}
    offer_policy = regras_rota.get("offer_policy") if isinstance(regras_rota.get("offer_policy"), dict) else {}
    base_cfg = regras_rota.get("base") if isinstance(regras_rota.get("base"), dict) else {}

    limite_ancora = int(thresholds.get("nearby_anchor_max_travel_min") or 20)
    limite_distante = int(thresholds.get("distant_clinic_min_travel_from_base_min") or 35)
    limite_baixa_frequencia = int(thresholds.get("low_frequency_max_bookings_30d") or 3)
    try:
        data_contato_ref = agenda_api.datetime.strptime(data_contato_iso, "%Y-%m-%d").date()
    except ValueError:
        data_contato_ref = horarios._agora(LOCAL_TZ).date()
    data_d0 = data_contato_ref.isoformat()
    data_d2 = (data_contato_ref + timedelta(days=2)).isoformat()
    data_d3 = (data_contato_ref + timedelta(days=3)).isoformat()

    dias_padrao = [int(item) for item in list(offer_policy.get("default_first_offer_days_ahead") or [2])]
    dias_distantes = [
        int(item) for item in list(offer_policy.get("distant_low_frequency_first_offer_days_ahead") or [3, 4])
    ]
    permitir_d2_ancora = bool(offer_policy.get("allow_d2_if_anchor_exists", True))

    clinica = db.query(Clinica).filter(Clinica.id == clinica_id).first()
    clinic_name = str(getattr(clinica, "nome", "") or "").strip()
    clinic_name_norm = clinic_name.casefold()
    tempo_base_min = destinos._tempo_estimado_clinica_ate_base_min(
        clinica,
        base_lat=base_cfg.get("lat"),
        base_lng=base_cfg.get("lng"),
        perfil_deslocamento=perfil_deslocamento,
    )
    distante_base = tempo_base_min is not None and tempo_base_min >= limite_distante
    qtd_30d = _contar_agendamentos_clinica_30d(
        db,
        clinica_id=clinica_id,
        data_ref_iso=data_contato_iso,
    )
    baixa_frequencia = qtd_30d <= limite_baixa_frequencia
    if tempo_base_min is None and baixa_frequencia and permitir_d2_ancora:
        # Sem base geocodificada, adota regra conservadora para clinicas de baixa frequencia:
        # D+2 so e priorizado quando houver ancora realmente proxima.
        distante_base = True
    base_proxima = tempo_base_min is not None and tempo_base_min < limite_distante

    dias_preferenciais = dias_padrao or [2]
    ancora_d0 = False
    ancora_d2 = False
    ancora_d3 = False
    sem_agendamentos_d0 = False
    prioridade_d0_aplicada = False
    override_aplicado = None
    override_ancora_obrigatoria = False

    def _ancora_no_periodo(data_iso: str) -> bool:
        # Only evaluate anchors that can participate in this requested period.
        # Otherwise a missing D+2/D+3 route could consume a confirmation whose
        # envelope correctly covers only today's offers.
        if preferencia and not preferencia.permite_data(data_iso):
            return False
        return agenda_api._existe_ancora_proxima_no_dia(
            db, clinica_id=clinica_id, data_iso=data_iso,
            limite_minutos=limite_ancora, perfil_deslocamento=perfil_deslocamento,
            agendamento_id_excluir=agendamento_id_excluir,
        )

    if distante_base and baixa_frequencia:
        dias_preferenciais = dias_distantes or dias_preferenciais
        if permitir_d2_ancora:
            ancora_d2 = _ancora_no_periodo(data_d2)
            if ancora_d2:
                dias_preferenciais = [2]

    if base_proxima:
        agendamentos_d0 = agenda_api._listar_agendamentos_ativos_do_dia(
            db,
            data_d0,
            agendamento_id_excluir=agendamento_id_excluir,
        )
        agendamentos_d0 = disponibilidade._filtrar_agendamentos_por_janela_funcionamento(db, agendamentos_d0)
        sem_agendamentos_d0 = len(agendamentos_d0) == 0
        if not sem_agendamentos_d0:
            ancora_d0 = _ancora_no_periodo(data_d0)
        if not ancora_d2:
            ancora_d2 = _ancora_no_periodo(data_d2)
        ancora_d3 = _ancora_no_periodo(data_d3)
        if (ancora_d0 or sem_agendamentos_d0) and (not ancora_d2 and not ancora_d3):
            dias_preferenciais = [0]
            prioridade_d0_aplicada = True

    overrides_cfg = regras_rota.get("clinic_overrides") if isinstance(regras_rota.get("clinic_overrides"), list) else []
    for override in overrides_cfg:
        if not isinstance(override, dict):
            continue
        override_name = str(override.get("clinic_name") or "").strip().casefold()
        if not override_name:
            continue
        if override_name != clinic_name_norm:
            continue
        override_dias = [
            int(item)
            for item in list(override.get("force_days_ahead") or [])
            if str(item).strip().isdigit()
        ]
        override_dias = [dia for dia in override_dias if 0 <= dia <= 30]
        if override_dias:
            dias_preferenciais = sorted(set(override_dias))
        override_ancora_obrigatoria = bool(override.get("prefer_only_when_anchor_exists", False))
        override_aplicado = {
            "clinic_name": clinic_name,
            "force_days_ahead": dias_preferenciais,
            "prefer_only_when_anchor_exists": override_ancora_obrigatoria,
            "notes": str(override.get("notes") or "").strip(),
        }
        break

    if override_ancora_obrigatoria and 2 in dias_preferenciais:
        data_d2 = (agenda_api.datetime.strptime(data_contato_iso, "%Y-%m-%d").date() + timedelta(days=2)).isoformat()
        if not ancora_d2:
            ancora_d2 = _ancora_no_periodo(data_d2)
        if not ancora_d2:
            dias_preferenciais = [dia for dia in dias_preferenciais if dia != 2]
            if not dias_preferenciais:
                dias_preferenciais = dias_distantes or dias_padrao or [2]

    dias_preferenciais = sorted(set(int(dia) for dia in dias_preferenciais if 0 <= int(dia) <= 30))

    return {
        "dias_preferenciais": dias_preferenciais,
        "distante_base": bool(distante_base),
        "base_proxima": bool(base_proxima),
        "baixa_frequencia": bool(baixa_frequencia),
        "agendamentos_30d": int(qtd_30d),
        "tempo_base_estimado_min": tempo_base_min,
        "ancora_d0": bool(ancora_d0),
        "ancora_d2": bool(ancora_d2),
        "ancora_d3": bool(ancora_d3),
        "sem_agendamentos_d0": bool(sem_agendamentos_d0),
        "prioridade_d0_aplicada": bool(prioridade_d0_aplicada),
        "override_aplicado": override_aplicado,
    }


def sugerir_agendamento_proximo(
    payload: SugestaoProximidadePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Sugere aproveitamento de agenda existente proximo ao destino operacional selecionado."""
    origem_atendimento = relacionados._normalizar_origem_atendimento(payload.origem_atendimento)
    destino_base = destinos._resolver_destino_operacional_payload(
        db,
        origem_atendimento=origem_atendimento,
        clinica_id=payload.clinica_id,
        tutor_id=payload.tutor_id,
        contexto="consultar sugestoes de proximidade",
    )
    destino_operacional_nome = destinos._rotulo_destino_operacional(destino_base)
    regras_rota = agenda_api._obter_regras_rota_agenda(db)
    thresholds = regras_rota.get("thresholds") if isinstance(regras_rota.get("thresholds"), dict) else {}
    limite_proximidade_default = int(thresholds.get("nearby_anchor_max_travel_min") or 20)

    data_iso = horarios._extract_date_filter(payload.data) if payload.data else horarios._agora().strftime("%Y-%m-%d")
    if not data_iso:
        raise HTTPException(status_code=422, detail="Data invalida. Use o formato YYYY-MM-DD.")
    hoje_local_iso = horarios._agora(LOCAL_TZ).date().isoformat()
    if data_iso < hoje_local_iso:
        return {
            "ok": True,
            "data": data_iso,
            "clinica_id": payload.clinica_id,
            "tutor_id": payload.tutor_id,
            "origem_atendimento": origem_atendimento,
            "destino_operacional": destino_operacional_nome,
            "sugerir": False,
            "limite_minutos": limite_proximidade_default,
            "itens_ignorados_janela": 0,
            "politica_oferta": {
                "data_contato": None,
                "datas_preferenciais": [],
            },
            "mensagem": "Nao sugerimos horarios para datas passadas. Selecione hoje ou uma data futura.",
            "item": None,
        }

    data_contato_iso = (
        horarios._extract_date_filter(payload.data_contato)
        if payload.data_contato
        else horarios._agora(LOCAL_TZ).date().isoformat()
    )
    if not data_contato_iso:
        data_contato_iso = horarios._agora(LOCAL_TZ).date().isoformat()
    try:
        data_contato_ref = agenda_api.datetime.strptime(data_contato_iso, "%Y-%m-%d").date()
    except ValueError:
        data_contato_ref = horarios._agora(LOCAL_TZ).date()

    data_ref = agenda_api.datetime.strptime(data_iso, "%Y-%m-%d").date()
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    janela_dias = int(payload.janela_dias_proximidade or 7)
    limite_minutos_payload = int(payload.limite_minutos or 0)
    limite_minutos = limite_minutos_payload
    if limite_minutos_payload == 25:
        limite_minutos = limite_proximidade_default
    if limite_minutos <= 0:
        limite_minutos = limite_proximidade_default

    if origem_atendimento == ORIGEM_ATENDIMENTO_PADRAO and payload.clinica_id:
        politica_oferta = agenda_api._classificar_politica_oferta(
            db,
            clinica_id=payload.clinica_id,
            data_contato_iso=data_contato_iso,
            perfil_deslocamento=payload.perfil_deslocamento,
            regras_rota=regras_rota,
            agendamento_id_excluir=payload.ignorar_agendamento_id,
            preferencia=payload.preferencia,
        )
    else:
        politica_oferta = {
            "dias_preferenciais": [],
            "distante_base": False,
            "base_proxima": False,
            "baixa_frequencia": False,
            "agendamentos_30d": 0,
            "tempo_base_estimado_min": destinos._tempo_estimado_destino_operacional_ate_base_min(
                destino_base,
                base_lat=(regras_rota.get("base") or {}).get("lat") if isinstance(regras_rota.get("base"), dict) else None,
                base_lng=(regras_rota.get("base") or {}).get("lng") if isinstance(regras_rota.get("base"), dict) else None,
                perfil_deslocamento=payload.perfil_deslocamento,
            ),
            "ancora_d0": False,
            "ancora_d2": False,
            "ancora_d3": False,
            "override": None,
            "override_ancora_obrigatoria": False,
            "prioridade_d0_aplicada": False,
            "sem_agendamentos_d0": False,
        }
    datas_preferenciais = [
        (
            agenda_api.datetime.strptime(data_contato_iso, "%Y-%m-%d").date() + timedelta(days=int(dia))
        ).isoformat()
        for dia in politica_oferta.get("dias_preferenciais", [])
    ]
    datas_preferenciais_dt = [
        agenda_api.datetime.strptime(data_item, "%Y-%m-%d").date() for data_item in datas_preferenciais
    ]
    datas_preferenciais_set = set(datas_preferenciais)
    politica_distante_baixa = bool(politica_oferta.get("distante_base")) and bool(
        politica_oferta.get("baixa_frequencia")
    )
    exigir_data_preferencial = (politica_distante_baixa and not bool(politica_oferta.get("ancora_d2"))
                               and not (payload.preferencia and payload.preferencia.data_inicio))

    data_inicio_busca = (data_ref - timedelta(days=janela_dias)).strftime("%Y-%m-%d")
    data_fim_busca = (data_ref + timedelta(days=janela_dias)).strftime("%Y-%m-%d")

    if payload.preferencia and payload.preferencia.data_inicio:
        data_inicio_busca = payload.preferencia.data_inicio
        data_fim_busca = payload.preferencia.data_fim

    agendamentos_periodo = disponibilidade._listar_agendamentos_ativos_periodo(
        db,
        data_inicio_busca,
        data_fim_busca,
        agendamento_id_excluir=payload.ignorar_agendamento_id,
    )
    total_agendamentos_periodo = len(agendamentos_periodo)
    agendamentos_periodo = disponibilidade._filtrar_agendamentos_por_janela_funcionamento(
        db,
        agendamentos_periodo,
    )
    itens_ignorados_janela = max(0, total_agendamentos_periodo - len(agendamentos_periodo))
    cache_clinicas: dict[int, Optional[Clinica]] = {}
    cache_slots_operacionais_por_data: dict[str, list[dict[str, Any]]] = {}
    melhor_item: Optional[dict] = None
    melhor_tempo: Optional[int] = None
    melhor_rank = None

    def _obter_slots_operacionais_data(data_busca_iso: str) -> list[dict[str, Any]]:
        if data_busca_iso in cache_slots_operacionais_por_data:
            return cache_slots_operacionais_por_data[data_busca_iso]

        payload_sugestoes = SugestaoHorarioPayload(
            preferencia=payload.preferencia,
            data=data_busca_iso,
            origem_atendimento=origem_atendimento,
            clinica_id=payload.clinica_id,
            tutor_id=payload.tutor_id,
            servico_id=payload.servico_id,
            duracao_minutos=payload.duracao_minutos,
            intervalo_minutos=payload.intervalo_minutos,
            limite=payload.limite_sugestoes_operacionais,
            perfil_deslocamento=payload.perfil_deslocamento,
            ignorar_agendamento_id=payload.ignorar_agendamento_id,
        )
        resposta_sugestoes = agenda_api.sugerir_horarios_agenda(
            payload=payload_sugestoes,
            db=db,
            current_user=current_user,
        )
        slots = resposta_sugestoes.get("items") if isinstance(resposta_sugestoes, dict) else None
        slots_lista = slots if isinstance(slots, list) else []
        cache_slots_operacionais_por_data[data_busca_iso] = slots_lista
        return slots_lista

    def _slot_referencia_ancora(slot: dict[str, Any], agendamento_id_ancora: int) -> bool:
        if agendamento_id_ancora <= 0:
            return False
        anterior = slot.get("anterior") if isinstance(slot, dict) else None
        proximo = slot.get("proximo") if isinstance(slot, dict) else None
        anterior_id = int((anterior or {}).get("agendamento_id") or 0)
        proximo_id = int((proximo or {}).get("agendamento_id") or 0)
        return anterior_id == agendamento_id_ancora or proximo_id == agendamento_id_ancora

    def _slot_usa_encaixe_adjacente_excepcional(slot: dict[str, Any], agendamento_id_ancora: int) -> bool:
        if agendamento_id_ancora <= 0 or not isinstance(slot, dict):
            return False
        anterior = slot.get("anterior") if isinstance(slot.get("anterior"), dict) else {}
        proximo = slot.get("proximo") if isinstance(slot.get("proximo"), dict) else {}
        anterior_id = int((anterior or {}).get("agendamento_id") or 0)
        proximo_id = int((proximo or {}).get("agendamento_id") or 0)
        if proximo_id == agendamento_id_ancora and bool(
            (anterior or {}).get("trecho_desconsiderado_ancora_adjacente")
        ):
            return True
        if anterior_id == agendamento_id_ancora and bool(
            (proximo or {}).get("trecho_desconsiderado_ancora_adjacente")
        ):
            return True
        return False

    for item in agendamentos_periodo:
        inicio_item = item.get("inicio")
        if inicio_item is None:
            continue

        status_item = (str(item.get("status") or "").strip() or "Agendado")
        if not relacionados._status_conta_como_ancora(status_item):
            continue

        # Nao sugerir ancora em horario passado, inclusive quando a data-base for hoje.
        # Isso evita mensagens contraditorias (proximidade sugerindo slot ja vencido).
        if inicio_item < agora_local:
            continue

        data_item_iso = inicio_item.date().isoformat()
        if payload.preferencia and not payload.preferencia.permite_data(data_item_iso):
            continue
        if exigir_data_preferencial and data_item_iso not in datas_preferenciais_set and data_item_iso != data_iso:
            continue

        slots_operacionais_data = _obter_slots_operacionais_data(data_item_iso)
        if not slots_operacionais_data:
            continue

        agendamento_ancora_id = int(item.get("id") or 0)
        if agendamento_ancora_id > 0:
            possui_slot_aderente = any(
                _slot_referencia_ancora(slot, agendamento_ancora_id) for slot in slots_operacionais_data
            )
            if not possui_slot_aderente:
                continue

        destino_item = item.get("destino_operacional") if isinstance(item, dict) else None
        clinica_item_id = int(item.get("clinica_id") or 0)
        if not isinstance(destino_item, dict):
            continue
        if destinos._destinos_operacionais_mesma_referencia(destino_item, destino_base) and not payload.incluir_mesma_clinica:
            continue

        slots_aderentes = (
            [slot for slot in slots_operacionais_data if _slot_referencia_ancora(slot, agendamento_ancora_id)]
            if agendamento_ancora_id > 0
            else list(slots_operacionais_data)
        )
        if exigir_data_preferencial and data_item_iso not in datas_preferenciais_set:
            slots_aderentes = [
                slot
                for slot in slots_aderentes
                if _slot_usa_encaixe_adjacente_excepcional(slot, agendamento_ancora_id)
            ]
        if not slots_aderentes:
            continue

        for slot in slots_aderentes:
            if not isinstance(slot, dict):
                continue

            inicio_slot_raw = str(slot.get("inicio") or "").strip()
            fim_slot_raw = str(slot.get("fim") or "").strip()
            if not inicio_slot_raw:
                continue

            try:
                inicio_slot = agenda_api.datetime.strptime(inicio_slot_raw, "%Y-%m-%d %H:%M")
            except ValueError:
                continue

            data_slot_iso = inicio_slot.strftime("%Y-%m-%d")
            if exigir_data_preferencial and data_slot_iso not in datas_preferenciais_set and data_slot_iso != data_iso:
                continue
            if inicio_slot < agora_local:
                continue

            anterior_slot = slot.get("anterior") if isinstance(slot.get("anterior"), dict) else {}
            proximo_slot = slot.get("proximo") if isinstance(slot.get("proximo"), dict) else {}
            clinica_anterior_nome = str((anterior_slot or {}).get("clinica") or "").strip()
            clinica_posterior_nome = str((proximo_slot or {}).get("clinica") or "").strip()
            ha_agendamento_anterior = bool((anterior_slot or {}).get("agendamento_id") or clinica_anterior_nome)
            ha_agendamento_posterior = bool((proximo_slot or {}).get("agendamento_id") or clinica_posterior_nome)
            duracao_anterior_real = max(0, int((anterior_slot or {}).get("duracao_deslocamento_min") or 0))
            duracao_proximo_real = max(0, int((proximo_slot or {}).get("duracao_deslocamento_min") or 0))
            duracao_anterior = max(
                0,
                int((anterior_slot or {}).get("duracao_deslocamento_contabilizada_min", duracao_anterior_real) or 0),
            )
            duracao_proximo = max(
                0,
                int((proximo_slot or {}).get("duracao_deslocamento_contabilizada_min", duracao_proximo_real) or 0),
            )
            duracao_total = duracao_anterior + duracao_proximo

            if duracao_total <= 0:
                # Fallback para manter compatibilidade com payloads antigos sem vizinhos detalhados.
                duracao_total = max(0, int(slot.get("tempo_deslocamento_total_min") or 0))

            fonte_anterior = str((anterior_slot or {}).get("fonte") or "").strip()
            fonte_proximo = str((proximo_slot or {}).get("fonte") or "").strip()
            if duracao_anterior > 0 and duracao_proximo > 0:
                fonte = f"anterior:{fonte_anterior or 'indefinido'}|proximo:{fonte_proximo or 'indefinido'}"
            elif duracao_anterior > 0:
                fonte = f"anterior:{fonte_anterior or 'indefinido'}"
            elif duracao_proximo > 0:
                fonte = f"proximo:{fonte_proximo or 'indefinido'}"
            else:
                if destinos._destinos_operacionais_mesma_referencia(destino_item, destino_base):
                    fonte = "mesmo_destino"
                elif (
                    origem_atendimento == ORIGEM_ATENDIMENTO_PADRAO
                    and clinica_item_id > 0
                    and payload.clinica_id
                    and _clinicas_mesma_cidade_uf(
                        db,
                        clinica_a_id=payload.clinica_id,
                        clinica_b_id=clinica_item_id,
                        cache=cache_clinicas,
                    )
                ):
                    fonte = "fallback_mesma_cidade"
                elif destinos._destinos_operacionais_mesma_regiao(destino_base, destino_item):
                    fonte = "fallback_mesma_cidade"
                else:
                    fonte = "sem_vizinhos"

            folgas_ancora = []
            if int((anterior_slot or {}).get("agendamento_id") or 0) == agendamento_ancora_id:
                folgas_ancora.append(max(0, int((anterior_slot or {}).get("folga_min") or 0)))
            if int((proximo_slot or {}).get("agendamento_id") or 0) == agendamento_ancora_id:
                folgas_ancora.append(max(0, int((proximo_slot or {}).get("folga_min") or 0)))
            folga_ancora_min = min(folgas_ancora) if folgas_ancora else 999999

            rank = (
                int(duracao_total),
                int(folga_ancora_min),
                abs((inicio_slot.date() - data_ref).days),
                0 if data_slot_iso in datas_preferenciais_set else 1,
                (
                    min(abs((inicio_slot.date() - data_pref).days) for data_pref in datas_preferenciais_dt)
                    if datas_preferenciais_dt
                    else 0
                ),
                inicio_slot,
                int(item.get("id") or 0),
            )
            if melhor_rank is None or rank < melhor_rank:
                melhor_rank = rank
                melhor_tempo = int(duracao_total)
                melhor_item = {
                    "agendamento_id": item.get("id"),
                    "clinica_id": clinica_item_id or None,
                    "tutor_id": item.get("tutor_id"),
                    "clinica": destinos._rotulo_destino_operacional(destino_item),
                    "data": data_slot_iso,
                    "inicio": inicio_slot.strftime("%H:%M"),
                    "fim": fim_slot_raw.split(" ")[1] if " " in fim_slot_raw else (fim_slot_raw or None),
                    "duracao_deslocamento_min": duracao_total,
                    "tempo_deslocamento_total_min": duracao_total,
                    "duracao_deslocamento_anterior_min": duracao_anterior,
                    "duracao_deslocamento_proximo_min": duracao_proximo,
                    "duracao_deslocamento_anterior_real_min": duracao_anterior_real,
                    "duracao_deslocamento_proximo_real_min": duracao_proximo_real,
                    "trecho_anterior_desconsiderado_ancora_adjacente": bool(
                        (anterior_slot or {}).get("trecho_desconsiderado_ancora_adjacente")
                    ),
                    "trecho_proximo_desconsiderado_ancora_adjacente": bool(
                        (proximo_slot or {}).get("trecho_desconsiderado_ancora_adjacente")
                    ),
                    "clinica_destino": destino_operacional_nome,
                    "destino_operacional": destino_operacional_nome,
                    "destino_operacional_tipo": origem_atendimento,
                    "clinica_anterior": clinica_anterior_nome or None,
                    "clinica_posterior": clinica_posterior_nome or None,
                    "ha_agendamento_anterior": ha_agendamento_anterior,
                    "ha_agendamento_posterior": ha_agendamento_posterior,
                    "fonte_deslocamento": fonte,
                    "status": status_item,
                    "data_preferencial": data_slot_iso in datas_preferenciais_set,
                }

    if melhor_item is None or melhor_tempo is None:
        mensagem_base = "Nao encontramos agenda proxima para sugestao automatica dentro da janela configurada."
        if politica_distante_baixa and datas_preferenciais:
            dias_relativos = ", ".join(
                [
                    f"D+{(agenda_api.datetime.strptime(item, '%Y-%m-%d').date() - data_contato_ref).days}"
                    for item in datas_preferenciais
                ]
            )
            if dias_relativos:
                mensagem_base = (
                    f"{mensagem_base} Politica da clinica: priorizar {dias_relativos} e usar D+2 apenas com atendimento proximo."
                )
        if itens_ignorados_janela > 0:
            mensagem_base = (
                f"{mensagem_base} {itens_ignorados_janela} agendamento(s) foram ignorados por estarem "
                "fora da janela operacional ou em data fechada."
            )
        return {
            "ok": True,
            "data": data_iso,
            "clinica_id": payload.clinica_id,
            "tutor_id": payload.tutor_id,
            "origem_atendimento": origem_atendimento,
            "destino_operacional": destino_operacional_nome,
            "sugerir": False,
            "limite_minutos": limite_minutos,
            "itens_ignorados_janela": itens_ignorados_janela,
            "politica_oferta": {
                **politica_oferta,
                "data_contato": data_contato_iso,
                "datas_preferenciais": datas_preferenciais,
            },
            "mensagem": mensagem_base,
            "item": None,
        }

    if melhor_tempo > limite_minutos:
        data_item = str(melhor_item.get("data") or data_iso)
        data_item_legivel = horarios._formatar_data_com_semana_pt(data_item)
        detalhe_deslocamento = destinos._detalhar_deslocamento_por_clinicas(
            clinica_destino=melhor_item.get("clinica_destino") or clinica_destino_nome,
            clinica_anterior=melhor_item.get("clinica_anterior"),
            clinica_posterior=melhor_item.get("clinica_posterior"),
            duracao_anterior_min=melhor_item.get("duracao_deslocamento_anterior_min"),
            duracao_posterior_min=melhor_item.get("duracao_deslocamento_proximo_min"),
            total_min=melhor_tempo,
            ha_agendamento_anterior=bool(melhor_item.get("ha_agendamento_anterior")),
            ha_agendamento_posterior=bool(melhor_item.get("ha_agendamento_posterior")),
            trecho_anterior_desconsiderado=bool(
                melhor_item.get("trecho_anterior_desconsiderado_ancora_adjacente")
            ),
            trecho_posterior_desconsiderado=bool(
                melhor_item.get("trecho_proximo_desconsiderado_ancora_adjacente")
            ),
            duracao_anterior_real_min=melhor_item.get("duracao_deslocamento_anterior_real_min"),
            duracao_posterior_real_min=melhor_item.get("duracao_deslocamento_proximo_real_min"),
        )
        mensagem_limite = (
            f"Opcao mais proxima encontrada na data {data_item_legivel} as {melhor_item.get('inicio')} "
            f"proximo ao atendimento em {destinos._nome_clinica_legivel(melhor_item.get('clinica'))}. "
            f"{detalhe_deslocamento} O deslocamento total estimado ({melhor_tempo} min) "
            f"esta acima do limite configurado de {limite_minutos} min."
        )
        return {
            "ok": True,
            "data": data_iso,
            "clinica_id": payload.clinica_id,
            "tutor_id": payload.tutor_id,
            "origem_atendimento": origem_atendimento,
            "destino_operacional": destino_operacional_nome,
            "sugerir": False,
            "limite_minutos": limite_minutos,
            "itens_ignorados_janela": itens_ignorados_janela,
            "politica_oferta": {
                **politica_oferta,
                "data_contato": data_contato_iso,
                "datas_preferenciais": datas_preferenciais,
            },
            "mensagem": mensagem_limite,
            "item": None,
            "item_rejeitado": melhor_item,
            "acima_do_limite": True,
        }

    data_item = str(melhor_item.get("data") or data_iso)
    data_item_legivel = horarios._formatar_data_com_semana_pt(data_item)
    detalhe_deslocamento = destinos._detalhar_deslocamento_por_clinicas(
        clinica_destino=melhor_item.get("clinica_destino") or clinica_destino_nome,
        clinica_anterior=melhor_item.get("clinica_anterior"),
        clinica_posterior=melhor_item.get("clinica_posterior"),
        duracao_anterior_min=melhor_item.get("duracao_deslocamento_anterior_min"),
        duracao_posterior_min=melhor_item.get("duracao_deslocamento_proximo_min"),
        total_min=melhor_tempo,
        ha_agendamento_anterior=bool(melhor_item.get("ha_agendamento_anterior")),
        ha_agendamento_posterior=bool(melhor_item.get("ha_agendamento_posterior")),
        trecho_anterior_desconsiderado=bool(
            melhor_item.get("trecho_anterior_desconsiderado_ancora_adjacente")
        ),
        trecho_posterior_desconsiderado=bool(
            melhor_item.get("trecho_proximo_desconsiderado_ancora_adjacente")
        ),
        duracao_anterior_real_min=melhor_item.get("duracao_deslocamento_anterior_real_min"),
        duracao_posterior_real_min=melhor_item.get("duracao_deslocamento_proximo_real_min"),
    )
    if destinos._nome_clinica_legivel(melhor_item.get("clinica")) == destinos._nome_clinica_legivel(destino_operacional_nome):
        mensagem = (
            f"Encontramos horario livre na data {data_item_legivel} as {melhor_item['inicio']} "
            f"no destino {destinos._nome_clinica_legivel(melhor_item.get('clinica_destino') or destino_operacional_nome)}. "
            f"{detalhe_deslocamento} "
            "Sugira esse horario para o cliente e confirme a disponibilidade."
        )
    else:
        mensagem = (
            f"Encontramos horario livre na data {data_item_legivel} as {melhor_item['inicio']} "
            f"proximo ao atendimento em {destinos._nome_clinica_legivel(melhor_item.get('clinica'))}. "
            f"{detalhe_deslocamento} "
            "Sugira esse horario para o cliente e confirme a disponibilidade."
        )
    if politica_oferta.get("distante_base") and politica_oferta.get("baixa_frequencia"):
        dias_txt = ", ".join([f"D+{int(dia)}" for dia in politica_oferta.get("dias_preferenciais", [])])
        if dias_txt:
            mensagem = (
                f"{mensagem} Politica recomendada para este destino: priorizar {dias_txt} "
                "quando nao houver atendimento proximo em D+2."
            )
    if datas_preferenciais and not bool(melhor_item.get("data_preferencial")):
        mensagem = (
            f"{mensagem} Observacao: o horario sugerido ficou fora das datas preferenciais "
            f"({', '.join(datas_preferenciais)})."
        )
    return {
        "ok": True,
        "data": data_iso,
        "clinica_id": payload.clinica_id,
        "tutor_id": payload.tutor_id,
        "origem_atendimento": origem_atendimento,
        "destino_operacional": destino_operacional_nome,
        "sugerir": True,
        "limite_minutos": limite_minutos,
        "itens_ignorados_janela": itens_ignorados_janela,
        "politica_oferta": {
            **politica_oferta,
            "data_contato": data_contato_iso,
            "datas_preferenciais": datas_preferenciais,
        },
        "mensagem": mensagem,
        "item": melhor_item,
    }
