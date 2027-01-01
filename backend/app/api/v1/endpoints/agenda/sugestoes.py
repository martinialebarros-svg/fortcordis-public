"""Oportunidades do dia, motor de sugestão de horários e revalidação de ofertas."""

from datetime import timedelta
from typing import Optional

from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.user import User
from app.services.agenda_regional_transition import avaliar_transicao_regional
from app.services.google_maps_cost_control import GoogleMapsCostBlocked
from app.services.logistica_service import normalizar_perfil

from . import destinos, disponibilidade, horarios, operacao, relacionados
from .constantes import (
    LOCAL_TZ,
    MAX_DESLOCAMENTO_TRECHO_VIZINHO_MIN,
    MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN,
)
from .modelos import OportunidadesDiaPayload, SugestaoHorarioPayload, ValidarOfertaAssistentePayload


def listar_oportunidades_dia(
    payload: OportunidadesDiaPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.agenda_day_opportunities import buscar_oportunidades_dia
    return buscar_oportunidades_dia(payload, db, current_user)


def sugerir_horarios_agenda(
    payload: SugestaoHorarioPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return agenda_api._sugerir_horarios_agenda(payload, db, current_user)


def _sugerir_horarios_agenda(payload, db, current_user, *, resolver_viagem=None, contexto_dia=None):
    """Sugere horarios operacionais considerando conflito de agenda e deslocamento entre destinos operacionais."""
    data_iso = horarios._extract_date_filter(payload.data)
    if not data_iso:
        raise HTTPException(status_code=422, detail="Data invalida. Use o formato YYYY-MM-DD.")
    origem_atendimento = relacionados._normalizar_origem_atendimento(payload.origem_atendimento)
    hoje_local_iso = horarios._agora(LOCAL_TZ).date().isoformat()
    if data_iso < hoje_local_iso:
        return {
            "ok": True,
            "data": data_iso,
            "clinica_id": payload.clinica_id,
            "tutor_id": payload.tutor_id,
            "origem_atendimento": origem_atendimento,
            "duracao_minutos": max(5, int(payload.duracao_minutos or 30)),
            "perfil_deslocamento": normalizar_perfil(payload.perfil_deslocamento),
            "motivo": "Nao sugerimos horarios para datas passadas. Selecione hoje ou uma data futura.",
            "total_encontrados": 0,
            "items": [],
        }

    contexto_dia = contexto_dia or {}
    destino_base = contexto_dia.get("destinos", {}).get(payload.clinica_id) or destinos._resolver_destino_operacional_payload(
        db,
        origem_atendimento=origem_atendimento,
        clinica_id=payload.clinica_id,
        tutor_id=payload.tutor_id,
        contexto="sugerir horarios",
    )
    regras_rota = contexto_dia.get("regras") or agenda_api._obter_regras_rota_agenda(db)
    thresholds = regras_rota.get("thresholds") if isinstance(regras_rota.get("thresholds"), dict) else {}
    route_policy = regras_rota.get("route_policy") if isinstance(regras_rota.get("route_policy"), dict) else {}
    base_cfg = regras_rota.get("base") if isinstance(regras_rota.get("base"), dict) else {}

    duracao_minutos = int(payload.duracao_minutos or 0)
    duracao_fallback = max(5, duracao_minutos if duracao_minutos > 0 else 30)
    # Fonte de verdade: quando houver servico selecionado, usa sempre a duracao cadastrada.
    duracao_minutos = contexto_dia.get("duracao_minutos") or operacao._resolver_duracao_servico(
        db,
        servico_id=payload.servico_id,
        fallback_minutos=duracao_fallback,
    )

    janela_inicio, janela_fim, motivo_fechado = contexto_dia.get("janela") or disponibilidade._obter_janela_funcionamento_data(db, data_iso)
    if janela_inicio is None or janela_fim is None:
        return {
            "ok": True,
            "data": data_iso,
            "clinica_id": payload.clinica_id,
            "tutor_id": payload.tutor_id,
            "origem_atendimento": origem_atendimento,
            "duracao_minutos": duracao_minutos,
            "perfil_deslocamento": normalizar_perfil(payload.perfil_deslocamento),
            "motivo": motivo_fechado or "Sem janela valida para sugerir horarios.",
            "total_encontrados": 0,
            "items": [],
        }

    agendamentos_dia_todos = contexto_dia.get("agendamentos")
    if agendamentos_dia_todos is None:
        agendamentos_dia_todos = agenda_api._listar_agendamentos_ativos_do_dia(
            db,
            data_iso,
            agendamento_id_excluir=payload.ignorar_agendamento_id,
        )
    agendamentos_dia = disponibilidade._filtrar_agendamentos_por_janela_funcionamento(
        db,
        agendamentos_dia_todos,
        cache_janelas={data_iso: (janela_inicio, janela_fim, None)},
    )
    # Keep all operational neighbours, even outside the requested turn/window.
    abertura_agenda = janela_inicio
    janela_inicio, janela_fim = disponibilidade._janela_preferencia(payload.preferencia, janela_inicio, janela_fim)
    if janela_inicio is None or janela_fim is None:
        return {"ok": True, "data": data_iso, "items": [], "total_encontrados": 0,
                "motivo": "Nenhum horario dentro da preferencia informada.",
                "duracao_minutos": duracao_minutos}

    bloqueios_dia: list[tuple[agenda_api.datetime, agenda_api.datetime]] = []
    for bloqueio in contexto_dia.get("bloqueios", []) if "bloqueios" in contexto_dia else operacao._listar_bloqueios_ativos(db):
        bloqueio_inicio = horarios._to_local_naive(horarios._coerce_datetime(bloqueio.inicio))
        bloqueio_fim = horarios._to_local_naive(horarios._coerce_datetime(bloqueio.fim))
        if bloqueio_inicio is None or bloqueio_fim is None:
            continue
        if bloqueio_inicio.date().isoformat() <= data_iso <= bloqueio_fim.date().isoformat():
            bloqueios_dia.append((bloqueio_inicio, bloqueio_fim))
    perfil_norm = normalizar_perfil(payload.perfil_deslocamento)
    intervalo_minutos = max(5, int(payload.intervalo_minutos))
    margem_segura_min = int(thresholds.get("safe_margin_min", MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN))
    limite_trecho_vizinho_min = int(
        thresholds.get("max_neighbor_travel_min", MAX_DESLOCAMENTO_TRECHO_VIZINHO_MIN)
    )
    transicao_mesmo_local_min = int(thresholds.get("same_location_transition_min", 5))
    ancoras_mesmo_destino = sorted(
        [
            item
            for item in agendamentos_dia
            if destinos._destinos_operacionais_mesma_referencia(item.get("destino_operacional"), destino_base)
            and relacionados._status_conta_como_ancora(item.get("status"))
            and isinstance(item.get("inicio"), agenda_api.datetime)
            and isinstance(item.get("fim"), agenda_api.datetime)
        ],
        key=lambda item: item["inicio"],
    )
    ancoras_mesma_clinica = [
        item for item in ancoras_mesmo_destino
        if item["inicio"] < janela_fim and item["fim"] > janela_inicio
    ]
    limite_desvio_insercao = int(thresholds.get("max_insertion_detour_min") or 25)
    limite_proximo_base_min = int(thresholds.get("nearby_anchor_max_travel_min") or 20)
    janela_fim_rota_min = horarios._hora_hhmm_para_minutos(
        route_policy.get("end_of_route_window_start"),
        fallback=16 * 60,
    )
    preferir_base_fim_rota = bool(route_policy.get("prefer_near_base_at_end_of_route", True))
    bonus_base_score = abs(int(route_policy.get("bonus_near_base_score") or 15))
    penalty_far_score = int(route_policy.get("penalty_far_base_score") or 10)
    bloquear_ineficiencia = bool(route_policy.get("reject_clear_inefficiency", True))
    tempo_ate_base_min = destinos._tempo_estimado_destino_operacional_ate_base_min(
        destino_base,
        base_lat=base_cfg.get("lat"),
        base_lng=base_cfg.get("lng"),
        perfil_deslocamento=perfil_norm,
    )
    cache_duracoes_clinicas: dict[tuple[int, int, str, bool], tuple[int, str]] = {}
    cache_duracoes_operacionais: dict[tuple[str, int, str, int, str], tuple[int, str]] = {}
    cache_google: dict = {}
    resolver_viagem = resolver_viagem or agenda_api._obter_duracao_deslocamento_operacional
    cache_regional: dict = contexto_dia.setdefault("cache_regional", {})
    baseline_regional = agendamentos_dia_todos
    if route_policy.get("regional_transition_enabled") and payload.ignorar_agendamento_id:
        baseline_regional = agenda_api._listar_agendamentos_ativos_do_dia(db, data_iso)

    sugestoes: list[dict] = []
    # Cache-only resolvers may know a later direction even if this slot's is missing.
    teve_rota_sem_estimativa = False
    primeira_saida_sem_estimativa = False
    primeiro_inicio_viavel: Optional[str] = None
    inicio_minimo = janela_inicio
    cursor_grade = janela_inicio
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    if janela_inicio.date() == agora_local.date():
        # A borda exata so precisa respeitar a antecedencia real. O arredondamento
        # vale apenas para candidatos regulares da grade.
        lead_time_min = max(1, margem_segura_min)
        inicio_minimo = max(janela_inicio, agora_local + timedelta(minutes=lead_time_min))
        cursor_grade = max(janela_inicio, horarios._arredondar_para_proximo_slot(inicio_minimo, intervalo_minutos))
    # Ate 288 inicios de grade/dia e duas bordas por atendimento no mesmo local.
    candidatos = set()
    while cursor_grade < janela_fim:
        candidatos.add(cursor_grade)
        cursor_grade += timedelta(minutes=intervalo_minutos)
    for ancora in ancoras_mesmo_destino:
        candidatos.add(ancora["fim"] + timedelta(minutes=transicao_mesmo_local_min))
        candidatos.add(ancora["inicio"] - timedelta(minutes=duracao_minutos + transicao_mesmo_local_min))
    candidatos.add(janela_fim - timedelta(minutes=duracao_minutos))
    for inicio_candidato in sorted(candidato for candidato in candidatos if inicio_minimo <= candidato < janela_fim):
        fim_candidato = inicio_candidato + timedelta(minutes=duracao_minutos)
        if fim_candidato > janela_fim:
            break

        conflita = any(
            inicio_candidato < item["fim"] and fim_candidato > item["inicio"]
            for item in agendamentos_dia_todos
        )
        conflita = conflita or any(
            inicio_candidato < bloqueio_fim and fim_candidato > bloqueio_inicio
            for bloqueio_inicio, bloqueio_fim in bloqueios_dia
        )
        if conflita:
            continue

        if contexto_dia.get("somente_cache"):
            # Completing an anchored day must never trigger a base lookup,
            # including malformed/overnight legacy intervals.
            if not any(relacionados._status_conta_como_ancora(item.get("status")) and item["inicio"] < inicio_candidato
                       for item in agendamentos_dia_todos):
                continue
            primeira_saida = None
        else:
            primeira_saida = agenda_api._avaliar_primeira_saida(
                db,
                inicio=inicio_candidato,
                destino=destino_base,
                agendamentos_dia=agendamentos_dia_todos,
                regras_rota=regras_rota,
                perfil=perfil_norm,
                agora_local=agora_local,
                abertura_agenda=abertura_agenda,
            )
        if primeira_saida is not None and not primeira_saida["viavel"]:
            primeira_saida_sem_estimativa = primeira_saida_sem_estimativa or primeira_saida["tempo_deslocamento_base_min"] is None
            minimo_primeira_saida = primeira_saida.get("inicio_minimo_primeira_saida")
            if isinstance(minimo_primeira_saida, str):
                primeiro_inicio_viavel = minimo_primeira_saida
            continue

        # Para validar deslocamento operacional, os vizinhos devem considerar toda a agenda ativa do dia.
        # Isso evita ofertar slots que "cabem" na janela configurada, mas conflitam com atendimentos
        # reais registrados fora da janela (legado/excecoes operacionais).
        anterior, proximo = disponibilidade._obter_vizinhos_horario(agendamentos_dia_todos, inicio_candidato, fim_candidato)

        tempo_prev = 0
        tempo_next = 0
        folga_prev = None
        folga_next = None
        fonte_prev = "indefinido"
        fonte_next = "indefinido"
        destino_anterior = anterior.get("destino_operacional") if isinstance(anterior, dict) else None
        destino_proximo = proximo.get("destino_operacional") if isinstance(proximo, dict) else None
        relaxar_limite_prev_por_ancora = False
        relaxar_limite_next_por_ancora = False
        ancora_anterior_adjacente = False
        ancora_proxima_adjacente = False

        if isinstance(destino_anterior, dict) and (bool(destino_anterior.get("localizacao_confiavel")) or destinos._destinos_operacionais_mesma_referencia(destino_anterior, destino_base)):
            tempo_prev, fonte_prev = resolver_viagem(
                db,
                origem=destino_anterior,
                destino=destino_base,
                perfil=perfil_norm,
                cache_clinicas=cache_duracoes_clinicas,
                cache_operacional=cache_duracoes_operacionais,
                cache_google=cache_google,
            )
            if tempo_prev is None:
                teve_rota_sem_estimativa = True
                continue
            folga_prev = horarios._minutos_entre(anterior["fim"], inicio_candidato)

        if isinstance(destino_proximo, dict) and (bool(destino_proximo.get("localizacao_confiavel")) or destinos._destinos_operacionais_mesma_referencia(destino_base, destino_proximo)):
            tempo_next, fonte_next = resolver_viagem(
                db,
                origem=destino_base,
                destino=destino_proximo,
                perfil=perfil_norm,
                cache_clinicas=cache_duracoes_clinicas,
                cache_operacional=cache_duracoes_operacionais,
                cache_google=cache_google,
            )
            if tempo_next is None:
                teve_rota_sem_estimativa = True
                continue
            folga_next = horarios._minutos_entre(fim_candidato, proximo["inicio"])

        regional = avaliar_transicao_regional(
            baseline_regional,
            {"id": payload.ignorar_agendamento_id, "inicio": inicio_candidato, "fim": fim_candidato,
             "status": "Agendado", "destino_operacional": destino_base},
            regras_rota=regras_rota,
            agendamento_id_excluir=payload.ignorar_agendamento_id,
            cache_deslocamentos=cache_regional,
            resolver_deslocamento=lambda origem, destino: resolver_viagem(
                db, origem=origem, destino=destino, perfil=perfil_norm,
                cache_clinicas=cache_duracoes_clinicas, cache_operacional=cache_duracoes_operacionais,
                cache_google=cache_google,
            ),
        )
        if regional is not None and not regional.permitida:
            if regional.codigo == "TRANSICAO_REGIONAL_ROTA_NAO_CONFIAVEL":
                teve_rota_sem_estimativa = True
            continue
        regional_prev = bool(regional and regional.trecho_anterior and regional.trecho_anterior.longo)
        regional_next = bool(regional and regional.trecho_proximo and regional.trecho_proximo.longo)

        ancora_anterior_adjacente = disponibilidade._vizinho_e_ancora_adjacente(
            anterior,
            destino_anterior,
            duracao_deslocamento_min=tempo_prev,
            folga_min=folga_prev,
            limite_ancora_min=limite_proximo_base_min,
            margem_segura_min=margem_segura_min,
        )
        ancora_proxima_adjacente = disponibilidade._vizinho_e_ancora_adjacente(
            proximo,
            destino_proximo,
            duracao_deslocamento_min=tempo_next,
            folga_min=folga_next,
            limite_ancora_min=limite_proximo_base_min,
            margem_segura_min=margem_segura_min,
        )
        relaxar_limite_prev_por_ancora = regional_prev or (
            regional is None
            and limite_trecho_vizinho_min > 0
            and tempo_prev > limite_trecho_vizinho_min
            and ancora_proxima_adjacente
            and disponibilidade._folga_cobre_deslocamento(folga_prev, tempo_prev, margem_min=margem_segura_min)
        )
        relaxar_limite_next_por_ancora = regional_next or (
            regional is None
            and limite_trecho_vizinho_min > 0
            and tempo_next > limite_trecho_vizinho_min
            and ancora_anterior_adjacente
            and disponibilidade._folga_cobre_deslocamento(folga_next, tempo_next, margem_min=margem_segura_min)
        )

        if (
            limite_trecho_vizinho_min > 0
            and tempo_prev > limite_trecho_vizinho_min
            and not relaxar_limite_prev_por_ancora
        ):
            continue
        mesmo_local_prev = destinos._destinos_operacionais_mesma_referencia(destino_anterior, destino_base)
        folga_necessaria_prev = disponibilidade._folga_necessaria_entre_destinos(
            destino_anterior, destino_base, deslocamento_min=tempo_prev,
            margem_segura_min=margem_segura_min, transicao_mesmo_local_min=transicao_mesmo_local_min,
            ancora_adjacente=ancora_anterior_adjacente,
        )
        if regional_prev:
            folga_necessaria_prev = tempo_prev + regional.margem_min
        if (tempo_prev > 0 or mesmo_local_prev) and folga_prev < folga_necessaria_prev:
            continue

        if (
            limite_trecho_vizinho_min > 0
            and tempo_next > limite_trecho_vizinho_min
            and not relaxar_limite_next_por_ancora
        ):
            continue
        mesmo_local_next = destinos._destinos_operacionais_mesma_referencia(destino_base, destino_proximo)
        folga_necessaria_next = disponibilidade._folga_necessaria_entre_destinos(
            destino_base, destino_proximo, deslocamento_min=tempo_next,
            margem_segura_min=margem_segura_min, transicao_mesmo_local_min=transicao_mesmo_local_min,
            ancora_adjacente=ancora_proxima_adjacente,
        )
        if regional_next:
            folga_necessaria_next = tempo_next + regional.margem_min
        if (tempo_next > 0 or mesmo_local_next) and folga_next < folga_necessaria_next:
            continue

        if (
            bloquear_ineficiencia
            and limite_desvio_insercao > 0
            and isinstance(destino_anterior, dict)
            and isinstance(destino_proximo, dict)
            and tempo_prev > 0
            and tempo_next > 0
            and (regional is not None or not (relaxar_limite_prev_por_ancora or relaxar_limite_next_por_ancora))
        ):
            duracao_direta, _fonte_direta = resolver_viagem(
                db,
                origem=destino_anterior,
                destino=destino_proximo,
                perfil=perfil_norm,
                cache_clinicas=cache_duracoes_clinicas,
                cache_operacional=cache_duracoes_operacionais,
                cache_google=cache_google,
            )
            if duracao_direta is None:
                teve_rota_sem_estimativa = True
                continue
            if duracao_direta > 0:
                desvio_insercao = max(0, int((tempo_prev + tempo_next) - duracao_direta))
                if desvio_insercao > limite_desvio_insercao:
                    continue

        tempo_prev_contabilizado = 0 if relaxar_limite_prev_por_ancora and regional is None else tempo_prev
        tempo_next_contabilizado = 0 if relaxar_limite_next_por_ancora and regional is None else tempo_next
        margem_prev = (folga_prev - tempo_prev) if folga_prev is not None else None
        margem_next = (folga_next - tempo_next) if folga_next is not None else None
        ociosidade_min = max(0, margem_prev or 0) + max(0, margem_next or 0)
        folgas_ancoras_adjacentes = []
        if ancora_anterior_adjacente and folga_prev is not None:
            folgas_ancoras_adjacentes.append(max(0, int(folga_prev)))
        if ancora_proxima_adjacente and folga_next is not None:
            folgas_ancoras_adjacentes.append(max(0, int(folga_next)))
        folga_ancora_adjacente_min = min(folgas_ancoras_adjacentes) if folgas_ancoras_adjacentes else None

        # Compact either side of the actual neighbouring booking, with equal priority.
        esperas_mesmo_local = []
        if mesmo_local_prev and folga_prev is not None:
            esperas_mesmo_local.append(max(0, folga_prev - transicao_mesmo_local_min))
        if mesmo_local_next and folga_next is not None:
            esperas_mesmo_local.append(max(0, folga_next - transicao_mesmo_local_min))
        preferencia_ancora_ordem = 0 if esperas_mesmo_local else 1
        espera_ancora_min = min(esperas_mesmo_local) if esperas_mesmo_local else 999999
        prioridade_encaixe, folga_encaixe_min = disponibilidade._prioridade_encaixe_sugestao(
            destino_base=destino_base,
            destino_anterior=destino_anterior if isinstance(destino_anterior, dict) else None,
            destino_proximo=destino_proximo if isinstance(destino_proximo, dict) else None,
            mesmo_local_prev=mesmo_local_prev,
            mesmo_local_next=mesmo_local_next,
            folga_prev=folga_prev,
            folga_next=folga_next,
            tempo_prev=tempo_prev,
            tempo_next=tempo_next,
            transicao_mesmo_local_min=transicao_mesmo_local_min,
            limite_rota_min=limite_trecho_vizinho_min,
        )

        risco = 0
        if margem_prev is not None and margem_prev < (transicao_mesmo_local_min if mesmo_local_prev else margem_segura_min):
            risco += 1
        if margem_next is not None and margem_next < (transicao_mesmo_local_min if mesmo_local_next else margem_segura_min):
            risco += 1

        tempo_deslocamento_total = tempo_prev_contabilizado + tempo_next_contabilizado
        score = round((tempo_deslocamento_total * 1.0) + (ociosidade_min * 0.2) + (risco * 20.0), 2)
        horario_min = (inicio_candidato.hour * 60) + inicio_candidato.minute
        fim_rota = horario_min >= janela_fim_rota_min
        ajuste_base_score = 0
        if preferir_base_fim_rota and fim_rota and tempo_ate_base_min is not None:
            if tempo_ate_base_min <= limite_proximo_base_min:
                ajuste_base_score -= bonus_base_score
            else:
                ajuste_base_score += penalty_far_score
        score = round(score + ajuste_base_score, 2)

        sugestoes.append(
            {
                "inicio": inicio_candidato.strftime("%Y-%m-%d %H:%M"),
                "fim": fim_candidato.strftime("%Y-%m-%d %H:%M"),
                "score": score,
                "transicao_regional": regional.as_dict() if regional else None,
                "risco": risco,
                "preferencia_ancora_ordem": preferencia_ancora_ordem,
                "espera_ancora_min": espera_ancora_min if preferencia_ancora_ordem == 0 else None,
                "preferencia_ancora_adjacente_ordem": 0 if folga_ancora_adjacente_min is not None else 1,
                "folga_ancora_adjacente_min": folga_ancora_adjacente_min,
                "prioridade_encaixe": prioridade_encaixe,
                "folga_encaixe_min": folga_encaixe_min if prioridade_encaixe < 2 else None,
                "adjacente_regiao": prioridade_encaixe == 1,
                "fim_rota": bool(fim_rota),
                "tempo_ate_base_min": tempo_ate_base_min,
                "ajuste_base_score": ajuste_base_score,
                "tempo_deslocamento_total_min": tempo_deslocamento_total,
                "tempo_deslocamento_base_min": primeira_saida["tempo_deslocamento_base_min"] if primeira_saida else None,
                "fonte_deslocamento_base": primeira_saida["fonte_deslocamento_base"] if primeira_saida else None,
                "inicio_minimo_primeira_saida": primeira_saida["inicio_minimo_primeira_saida"] if primeira_saida else None,
                "origem_primeira_saida": "base_operacional" if primeira_saida else None,
                "ociosidade_min": ociosidade_min,
                "destino_operacional": destinos._rotulo_destino_operacional(destino_base),
                "destino_operacional_tipo": destino_base.get("tipo"),
                "anterior": (
                    {
                        "agendamento_id": anterior.get("id"),
                        "clinica_id": anterior.get("clinica_id"),
                        "tutor_id": anterior.get("tutor_id"),
                        "tipo": (destino_anterior or {}).get("tipo"),
                        "clinica": destinos._rotulo_destino_operacional(destino_anterior),
                        "fim": anterior["fim"].strftime("%Y-%m-%d %H:%M"),
                        "duracao_deslocamento_min": tempo_prev,
                        "duracao_deslocamento_contabilizada_min": tempo_prev_contabilizado,
                        "folga_min": folga_prev,
                        "margem_min": margem_prev,
                        "fonte": fonte_prev,
                        "ancora_adjacente": bool(ancora_anterior_adjacente),
                        "trecho_desconsiderado_ancora_adjacente": bool(relaxar_limite_prev_por_ancora and regional is None),
                        "margem_segura_relaxada_ancora_adjacente": bool(ancora_anterior_adjacente and not regional_prev),
                    }
                    if anterior
                    else None
                ),
                "proximo": (
                    {
                        "agendamento_id": proximo.get("id"),
                        "clinica_id": proximo.get("clinica_id"),
                        "tutor_id": proximo.get("tutor_id"),
                        "tipo": (destino_proximo or {}).get("tipo"),
                        "clinica": destinos._rotulo_destino_operacional(destino_proximo),
                        "inicio": proximo["inicio"].strftime("%Y-%m-%d %H:%M"),
                        "duracao_deslocamento_min": tempo_next,
                        "duracao_deslocamento_contabilizada_min": tempo_next_contabilizado,
                        "folga_min": folga_next,
                        "margem_min": margem_next,
                        "fonte": fonte_next,
                        "ancora_adjacente": bool(ancora_proxima_adjacente),
                        "trecho_desconsiderado_ancora_adjacente": bool(relaxar_limite_next_por_ancora and regional is None),
                        "margem_segura_relaxada_ancora_adjacente": bool(ancora_proxima_adjacente and not regional_next),
                    }
                    if proximo
                    else None
                ),
            }
        )


    disponibilidade._ordenar_sugestoes_horario(
        sugestoes,
        tem_agendamentos_no_dia=bool(agendamentos_dia_todos),
    )
    disponibilidade._marcar_slots_adjacentes_ancora(
        sugestoes,
        ancoras_mesma_clinica,
        margem_segura_min=transicao_mesmo_local_min,
    )
    limite = max(1, min(50, int(payload.limite)))
    top_items = sugestoes[:limite]
    motivo_sem_item = None
    if not top_items and primeira_saida_sem_estimativa:
        motivo_sem_item = "Nao foi possivel consultar uma rota confiavel de casa ate o primeiro atendimento. Tente novamente; se persistir, revise os enderecos e a configuracao de rotas."
    if not top_items and primeiro_inicio_viavel:
        motivo_sem_item = (
            f"O primeiro atendimento neste destino so pode comecar a partir de {primeiro_inicio_viavel[-5:]}, "
            "considerando a saida de casa e o deslocamento."
        )
    if not top_items and data_iso == agora_local.date().isoformat():
        motivo_sem_item = motivo_sem_item or "Nao ha horarios futuros disponiveis para hoje dentro da janela da agenda."

    return {
        "ok": True,
        "data": data_iso,
        "clinica_id": payload.clinica_id,
        "tutor_id": payload.tutor_id,
        "origem_atendimento": origem_atendimento,
        "destino_operacional": destinos._rotulo_destino_operacional(destino_base),
        "duracao_minutos": duracao_minutos,
        "perfil_deslocamento": perfil_norm,
        "intervalo_minutos": intervalo_minutos,
        "regras_aplicadas": {
            "regional_transition_enabled": bool(route_policy.get("regional_transition_enabled")),
            "regional_transition_max_travel_min": route_policy.get("regional_transition_max_travel_min", 50),
            "regional_transition_margin_min": route_policy.get("regional_transition_margin_min", 15),
            "safe_margin_min": margem_segura_min,
            "same_location_transition_min": transicao_mesmo_local_min,
            "max_neighbor_travel_min": limite_trecho_vizinho_min,
            "max_insertion_detour_min": limite_desvio_insercao,
            "nearby_anchor_max_travel_min": limite_proximo_base_min,
            "end_of_route_window_start": route_policy.get("end_of_route_window_start", "16:00"),
            "prefer_near_base_at_end_of_route": preferir_base_fim_rota,
            "tempo_ate_base_min": tempo_ate_base_min,
        },
        "janela": {
            "inicio": janela_inicio.strftime("%Y-%m-%d %H:%M"),
            "fim": janela_fim.strftime("%Y-%m-%d %H:%M"),
        },
        "motivo": motivo_sem_item,
        "total_agendamentos_no_dia": len(agendamentos_dia_todos),
        "tem_agendamentos_no_dia": bool(agendamentos_dia_todos),
        "total_ancoras_mesma_clinica": len(ancoras_mesma_clinica),
        "tem_ancora_mesma_clinica_no_dia": bool(ancoras_mesma_clinica),
        "tem_ancora_mesma_regiao_no_dia": any(
            int(item.get("prioridade_encaixe", 2)) == 1 for item in sugestoes
        ),
        "total_encontrados": len(sugestoes),
        "teve_rota_sem_estimativa": teve_rota_sem_estimativa,
        "items": top_items,
    }


def validar_oferta_assistente_agenda(
    payload: ValidarOfertaAssistentePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Revalida o horario exato quando o cliente aceita uma oferta exibida anteriormente."""
    inicio_aware = horarios._coerce_datetime(payload.inicio)
    inicio = horarios._to_local_naive(inicio_aware)
    if inicio is None:
        raise HTTPException(status_code=422, detail="Inicio invalido. Use YYYY-MM-DD HH:mm.")
    agora = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    if inicio <= agora:
        return {
            "ok": True, "valido": False, "codigo": "HORARIO_PASSADO",
            "mensagem": "O horario desta oferta ja passou. Solicite uma nova sugestao.",
            "inicio_minimo_primeira_saida": None,
        }

    duracao = operacao._resolver_duracao_servico(
        db,
        servico_id=payload.servico_id,
        fallback_minutos=max(5, int(payload.duracao_minutos or 30)),
    )
    fim = inicio + timedelta(minutes=duracao)
    candidato = Agendamento(
        inicio=inicio_aware,
        fim=fim.replace(tzinfo=LOCAL_TZ),
        data=inicio.date().isoformat(),
        hora=inicio.strftime("%H:%M"),
        status="Agendado",
        origem_atendimento=payload.origem_atendimento,
        clinica_id=payload.clinica_id,
        tutor_id=payload.tutor_id,
        servico_id=payload.servico_id,
    )
    try:
        destinos._validar_regras_origem_agendamento(db, candidato, contexto="validar a oferta")
        agenda_api._validar_agendamento_no_funcionamento(db, candidato)
        ocupados = agenda_api._listar_agendamentos_ativos_do_dia(
            db,
            inicio.date().isoformat(),
            agendamento_id_excluir=payload.ignorar_agendamento_id,
        )
        if any(inicio < item["fim"] and fim > item["inicio"] for item in ocupados):
            return {
                "ok": True, "valido": False, "codigo": "HORARIO_INDISPONIVEL",
                "mensagem": "Este horario foi ocupado. Solicite uma nova sugestao.",
                "inicio_minimo_primeira_saida": None,
            }
        for bloqueio in operacao._listar_bloqueios_ativos(db):
            bloqueio_inicio = horarios._to_local_naive(horarios._coerce_datetime(bloqueio.inicio))
            bloqueio_fim = horarios._to_local_naive(horarios._coerce_datetime(bloqueio.fim))
            if bloqueio_inicio is not None and bloqueio_fim is not None and inicio < bloqueio_fim and fim > bloqueio_inicio:
                return {
                    "ok": True, "valido": False, "codigo": "HORARIO_BLOQUEADO",
                    "mensagem": "Este horario esta bloqueado. Solicite uma nova sugestao.",
                    "inicio_minimo_primeira_saida": None,
                }
        agenda_api._validar_deslocamento_agendamento(
            db,
            candidato,
            agendamento_id_excluir=payload.ignorar_agendamento_id,
            perfil_deslocamento=payload.perfil_deslocamento,
            # This endpoint has no pending appointment write. Preserve cache
            # persistence for this read-only validation; writers keep False.
            commit_cache=True,
        )
    except GoogleMapsCostBlocked:
        raise
    except HTTPException as exc:
        detalhe = exc.detail if isinstance(exc.detail, dict) else {"mensagem": str(exc.detail)}
        return {
            "ok": True,
            "valido": False,
            "codigo": str(detalhe.get("codigo") or "OFERTA_INVIAVEL"),
            "mensagem": str(detalhe.get("mensagem") or "Esta oferta nao esta mais disponivel."),
            "inicio_minimo_primeira_saida": detalhe.get("inicio_minimo_primeira_saida"),
        }
    return {"ok": True, "valido": True, "inicio_minimo_primeira_saida": None}
