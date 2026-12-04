"""Captura do contexto regional e validação da rota entre agendamentos."""

from datetime import timedelta
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.services.agenda_regional_transition import avaliar_transicao_regional
from app.services.logistica_service import normalizar_perfil

from . import destinos, disponibilidade, excecoes, horarios
from . import primeira_saida as rota_inicial
from .constantes import (
    AGENDA_STATUS_NAO_ANCORA,
    MAX_DESLOCAMENTO_TRECHO_VIZINHO_MIN,
    MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN,
)


def _capturar_baseline_regional_agendamento(
    db: Session,
    inicio: Any,
) -> Optional[list[dict]]:
    """Snapshot the target day before a writer mutates its ORM appointment.

    A later SELECT can return the already changed identity-map object, even
    without autoflush. The route dictionaries must therefore be captured first.
    Disabled policy never queries the day's appointments for this snapshot.
    """
    regras = agenda_api._obter_regras_rota_agenda(db)
    if not (regras.get("route_policy") or {}).get("regional_transition_enabled"):
        return None
    inicio_local = horarios._to_local_naive(horarios._coerce_datetime(inicio))
    if inicio_local is None:
        return None
    return agenda_api._listar_agendamentos_ativos_do_dia(db, inicio_local.date().isoformat())


def _validar_deslocamento_agendamento(
    db: Session,
    agendamento: Agendamento,
    *,
    agendamento_id_excluir: Optional[int] = None,
    perfil_deslocamento: str = "comercial",
    confirmar_conflito_deslocamento: bool = False,
    validar_primeira_saida: bool = True,
    commit_cache: bool = False,
    baseline_regional: Optional[list[dict]] = None,
) -> Optional[dict[str, str]]:
    """Bloqueia conflitos de rota, salvo excecao confirmada agora ou persistida.

    Retorna `None` quando nao havia conflito a ignorar. Quando um bloqueio foi
    ignorado, devolve `{"origem": ..., "bloqueio": ...}` para o chamador
    persistir a concessao (`confirmacao_admin`) ou registrar o reuso de uma
    excecao ja concedida (`excecao_persistida`).
    """
    status_atual = (str(agendamento.status or "").strip() or "Agendado")
    if status_atual == "Cancelado":
        return None

    excecao_persistida = excecoes._excecao_deslocamento_ativa(agendamento)
    if confirmar_conflito_deslocamento:
        origem_excecao = "confirmacao_admin"
    elif excecao_persistida:
        origem_excecao = "excecao_persistida"
    else:
        origem_excecao = ""
    ignorar_conflito = bool(origem_excecao)

    inicio_dt = horarios._to_local_naive(horarios._coerce_datetime(agendamento.inicio))
    if inicio_dt is None:
        raise HTTPException(status_code=422, detail="Horario de inicio invalido para validar deslocamento.")

    fim_dt = horarios._to_local_naive(horarios._coerce_datetime(agendamento.fim))
    if fim_dt is None or fim_dt <= inicio_dt:
        fim_dt = inicio_dt + timedelta(minutes=30)

    data_iso = inicio_dt.date().isoformat()
    agendamentos_dia = agenda_api._listar_agendamentos_ativos_do_dia(
        db,
        data_iso,
        agendamento_id_excluir=agendamento_id_excluir,
    )
    anterior, proximo = disponibilidade._obter_vizinhos_horario(agendamentos_dia, inicio_dt, fim_dt)
    perfil_norm = normalizar_perfil(perfil_deslocamento)
    regras_rota = agenda_api._obter_regras_rota_agenda(db)
    thresholds = regras_rota.get("thresholds") if isinstance(regras_rota.get("thresholds"), dict) else {}
    route_policy = regras_rota.get("route_policy") if isinstance(regras_rota.get("route_policy"), dict) else {}
    limite_desvio_insercao = int(thresholds.get("max_insertion_detour_min") or 25)
    margem_segura_min = int(thresholds.get("safe_margin_min", MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN))
    transicao_mesmo_local_min = int(thresholds.get("same_location_transition_min", 5))
    limite_trecho_vizinho_min = int(
        thresholds.get("max_neighbor_travel_min", MAX_DESLOCAMENTO_TRECHO_VIZINHO_MIN)
    )
    bloquear_ineficiencia = bool(route_policy.get("reject_clear_inefficiency", True))
    cache_clinicas: dict[int, Optional[Clinica]] = {}
    cache_tutores: dict[int, Optional[Tutor]] = {}
    cache_pacientes: dict[int, Optional[Paciente]] = {}
    cache_duracoes_clinicas: dict[tuple[int, int, str, bool], tuple[int, str]] = {}
    cache_duracoes_operacionais: dict[tuple[str, int, str, int, str], tuple[int, str]] = {}
    cache_google: dict = {}
    duracao_prev = 0
    folga_prev = None
    fonte_prev = "indefinido"
    destino_anterior_nome = None
    duracao_next = 0
    folga_next = None
    fonte_next = "indefinido"
    destino_proximo_nome = None
    destino_anterior = None
    destino_proximo = None

    destino_atual = destinos._resolver_destino_operacional_agendamento(
        db,
        agendamento,
        cache_clinicas=cache_clinicas,
        cache_tutores=cache_tutores,
        cache_pacientes=cache_pacientes,
    )
    destino_atual_nome = destinos._rotulo_destino_operacional(destino_atual)
    destino_atual_confiavel = bool(destino_atual.get("localizacao_confiavel"))

    primeira_saida_ignorada = False
    if validar_primeira_saida and status_atual not in AGENDA_STATUS_NAO_ANCORA:
        primeira_saida = agenda_api._avaliar_primeira_saida(
            db,
            inicio=inicio_dt,
            destino=destino_atual,
            agendamentos_dia=agendamentos_dia,
            regras_rota=regras_rota,
            perfil=perfil_norm,
        )
        if primeira_saida is not None and not primeira_saida.get("viavel") and ignorar_conflito:
            primeira_saida_ignorada = True
        else:
            rota_inicial._exigir_primeira_saida_viavel(primeira_saida)

    if anterior:
        destino_anterior = anterior.get("destino_operacional") if isinstance(anterior, dict) else None
        if isinstance(destino_anterior, dict) and ((destino_atual_confiavel and bool(destino_anterior.get("localizacao_confiavel"))) or destinos._destinos_operacionais_mesma_referencia(destino_anterior, destino_atual)):
            duracao_prev, fonte_prev = agenda_api._obter_duracao_deslocamento_operacional(
                db,
                origem=destino_anterior,
                destino=destino_atual,
                perfil=perfil_norm,
                cache_clinicas=cache_duracoes_clinicas,
                cache_operacional=cache_duracoes_operacionais,
                cache_google=cache_google,
                commit_cache=commit_cache,
            )
            folga_prev = horarios._minutos_entre(anterior["fim"], inicio_dt)
            destino_anterior_nome = destinos._rotulo_destino_operacional(destino_anterior)

    if proximo:
        destino_proximo = proximo.get("destino_operacional") if isinstance(proximo, dict) else None
        if isinstance(destino_proximo, dict) and ((destino_atual_confiavel and bool(destino_proximo.get("localizacao_confiavel"))) or destinos._destinos_operacionais_mesma_referencia(destino_atual, destino_proximo)):
            duracao_next, fonte_next = agenda_api._obter_duracao_deslocamento_operacional(
                db,
                origem=destino_atual,
                destino=destino_proximo,
                perfil=perfil_norm,
                cache_clinicas=cache_duracoes_clinicas,
                cache_operacional=cache_duracoes_operacionais,
                cache_google=cache_google,
                commit_cache=commit_cache,
            )
            folga_next = horarios._minutos_entre(fim_dt, proximo["inicio"])
            destino_proximo_nome = destinos._rotulo_destino_operacional(destino_proximo)

    baseline_avaliacao = baseline_regional if baseline_regional is not None else agendamentos_dia
    if baseline_regional is None and route_policy.get("regional_transition_enabled") and agendamento_id_excluir:
        baseline_avaliacao = agenda_api._listar_agendamentos_ativos_do_dia(db, data_iso)
    regional = avaliar_transicao_regional(
        baseline_avaliacao,
        {"id": agendamento_id_excluir, "inicio": inicio_dt, "fim": fim_dt,
         "status": status_atual, "destino_operacional": destino_atual},
        regras_rota=regras_rota,
        agendamento_id_excluir=agendamento_id_excluir,
        resolver_deslocamento=lambda origem, destino: agenda_api._obter_duracao_deslocamento_operacional(
            db, origem=origem, destino=destino, perfil=perfil_norm,
            cache_clinicas=cache_duracoes_clinicas, cache_operacional=cache_duracoes_operacionais,
            cache_google=cache_google, commit_cache=commit_cache,
        ),
    )
    if regional is not None and not regional.permitida:
        if ignorar_conflito:
            return {"origem": origem_excecao, "bloqueio": regional.codigo}
        raise HTTPException(status_code=409, detail={
            "codigo": "CONFLITO_DESLOCAMENTO", "motivo_regional": regional.codigo,
            "mensagem": "A rota permite uma transicao de ate 50 minutos no dia, com pelo menos 15 minutos de margem. Revise a viagem, a folga e as demais transicoes.",
            "confirmavel": False, "transicao_regional": regional.as_dict(),
        })
    regional_prev = bool(regional and regional.trecho_anterior and regional.trecho_anterior.longo)
    regional_next = bool(regional and regional.trecho_proximo and regional.trecho_proximo.longo)

    ancora_anterior_adjacente = disponibilidade._vizinho_e_ancora_adjacente(
        anterior,
        destino_anterior,
        duracao_deslocamento_min=duracao_prev,
        folga_min=folga_prev,
        limite_ancora_min=int(thresholds.get("nearby_anchor_max_travel_min") or 20),
        margem_segura_min=margem_segura_min,
    )
    ancora_proxima_adjacente = disponibilidade._vizinho_e_ancora_adjacente(
        proximo,
        destino_proximo,
        duracao_deslocamento_min=duracao_next,
        folga_min=folga_next,
        limite_ancora_min=int(thresholds.get("nearby_anchor_max_travel_min") or 20),
        margem_segura_min=margem_segura_min,
    )
    relaxar_limite_prev_por_ancora = regional_prev or (
        regional is None
        and limite_trecho_vizinho_min > 0
        and duracao_prev > limite_trecho_vizinho_min
        and ancora_proxima_adjacente
        and disponibilidade._folga_cobre_deslocamento(folga_prev, duracao_prev, margem_min=margem_segura_min)
    )
    relaxar_limite_next_por_ancora = regional_next or (
        regional is None
        and limite_trecho_vizinho_min > 0
        and duracao_next > limite_trecho_vizinho_min
        and ancora_anterior_adjacente
        and disponibilidade._folga_cobre_deslocamento(folga_next, duracao_next, margem_min=margem_segura_min)
    )

    if limite_trecho_vizinho_min > 0 and duracao_prev > limite_trecho_vizinho_min and not relaxar_limite_prev_por_ancora:
        if ignorar_conflito:
            return {"origem": origem_excecao, "bloqueio": "limite_trecho_anterior"}
        raise HTTPException(
            status_code=409,
            detail={
                "codigo": "CONFLITO_DESLOCAMENTO",
                "mensagem": (
                    f"O tempo de deslocamento entre {destino_anterior_nome} e {destino_atual_nome} "
                    f"e de aproximadamente {duracao_prev} minutos e excede o limite operacional "
                    f"de {limite_trecho_vizinho_min} minutos para um trecho da rota. "
                    "Ajuste o horario ou revise o destino do atendimento."
                ),
                "origem_clinica": destino_anterior_nome,
                "destino_clinica": destino_atual_nome,
                "origem_operacional": destino_anterior_nome,
                "destino_operacional": destino_atual_nome,
                "duracao_min": int(duracao_prev),
                "limite_trecho_vizinho_min": int(limite_trecho_vizinho_min),
                "fonte": fonte_prev,
                "confirmavel": False,
            },
        )
    mesmo_local_prev = destinos._destinos_operacionais_mesma_referencia(destino_anterior, destino_atual)
    folga_necessaria_prev = disponibilidade._folga_necessaria_entre_destinos(
        destino_anterior, destino_atual, deslocamento_min=duracao_prev,
        margem_segura_min=margem_segura_min, transicao_mesmo_local_min=transicao_mesmo_local_min,
        ancora_adjacente=ancora_anterior_adjacente,
    )
    if regional_prev:
        folga_necessaria_prev = duracao_prev + regional.margem_min
    if mesmo_local_prev and folga_prev < folga_necessaria_prev:
        if ignorar_conflito:
            return {"origem": origem_excecao, "bloqueio": "transicao_mesmo_local_prev"}
        raise HTTPException(status_code=409, detail={
            "codigo": "CONFLITO_DESLOCAMENTO",
            "mensagem": f"Reserve {transicao_mesmo_local_min} minutos de transicao entre atendimentos no mesmo local.",
            "duracao_min": 0, "folga_min": max(0, int(folga_prev)),
            "same_location_transition_min": transicao_mesmo_local_min,
            "folga_necessaria_min": folga_necessaria_prev, "confirmavel": False,
        })
    if duracao_prev > 0 and folga_prev < folga_necessaria_prev:
        if ignorar_conflito:
            return {"origem": origem_excecao, "bloqueio": "folga_anterior"}
        raise HTTPException(
            status_code=409,
            detail={
                "codigo": "CONFLITO_DESLOCAMENTO",
                "mensagem": (
                    f"O tempo de deslocamento entre {destino_anterior_nome} e {destino_atual_nome} "
                    f"e de aproximadamente {duracao_prev} minutos. "
                    f"Disponivel: {max(0, folga_prev)} minutos. "
                    f"Necessario com margem segura: {folga_necessaria_prev} minutos "
                    f"({duracao_prev} min de deslocamento + {0 if ancora_anterior_adjacente else margem_segura_min} min de margem). "
                    "Ajuste o horario ou revise o destino do atendimento."
                ),
                "origem_clinica": destino_anterior_nome,
                "destino_clinica": destino_atual_nome,
                "origem_operacional": destino_anterior_nome,
                "destino_operacional": destino_atual_nome,
                "duracao_min": int(duracao_prev),
                "folga_min": max(0, int(folga_prev)),
                "margem_segura_min": int(0 if ancora_anterior_adjacente else margem_segura_min),
                "folga_necessaria_min": int(folga_necessaria_prev),
                "fonte": fonte_prev,
                "confirmavel": False,
            },
        )

    if limite_trecho_vizinho_min > 0 and duracao_next > limite_trecho_vizinho_min and not relaxar_limite_next_por_ancora:
        if ignorar_conflito:
            return {"origem": origem_excecao, "bloqueio": "limite_trecho_proximo"}
        raise HTTPException(
            status_code=409,
            detail={
                "codigo": "CONFLITO_DESLOCAMENTO",
                "mensagem": (
                    f"O tempo de deslocamento entre {destino_atual_nome} e {destino_proximo_nome} "
                    f"e de aproximadamente {duracao_next} minutos e excede o limite operacional "
                    f"de {limite_trecho_vizinho_min} minutos para um trecho da rota. "
                    "Ajuste o horario ou revise o destino do atendimento."
                ),
                "origem_clinica": destino_atual_nome,
                "destino_clinica": destino_proximo_nome,
                "origem_operacional": destino_atual_nome,
                "destino_operacional": destino_proximo_nome,
                "duracao_min": int(duracao_next),
                "limite_trecho_vizinho_min": int(limite_trecho_vizinho_min),
                "fonte": fonte_next,
                "confirmavel": False,
            },
        )
    mesmo_local_next = destinos._destinos_operacionais_mesma_referencia(destino_atual, destino_proximo)
    folga_necessaria_next = disponibilidade._folga_necessaria_entre_destinos(
        destino_atual, destino_proximo, deslocamento_min=duracao_next,
        margem_segura_min=margem_segura_min, transicao_mesmo_local_min=transicao_mesmo_local_min,
        ancora_adjacente=ancora_proxima_adjacente,
    )
    if regional_next:
        folga_necessaria_next = duracao_next + regional.margem_min
    if mesmo_local_next and folga_next < folga_necessaria_next:
        if ignorar_conflito:
            return {"origem": origem_excecao, "bloqueio": "transicao_mesmo_local_next"}
        raise HTTPException(status_code=409, detail={
            "codigo": "CONFLITO_DESLOCAMENTO",
            "mensagem": f"Reserve {transicao_mesmo_local_min} minutos de transicao entre atendimentos no mesmo local.",
            "duracao_min": 0, "folga_min": max(0, int(folga_next)),
            "same_location_transition_min": transicao_mesmo_local_min,
            "folga_necessaria_min": folga_necessaria_next, "confirmavel": False,
        })
    if duracao_next > 0 and folga_next < folga_necessaria_next:
        if ignorar_conflito:
            return {"origem": origem_excecao, "bloqueio": "folga_proximo"}
        raise HTTPException(
            status_code=409,
            detail={
                "codigo": "CONFLITO_DESLOCAMENTO",
                "mensagem": (
                    f"O tempo de deslocamento entre {destino_atual_nome} e {destino_proximo_nome} "
                    f"e de aproximadamente {duracao_next} minutos. "
                    f"Disponivel: {max(0, folga_next)} minutos. "
                    f"Necessario com margem segura: {folga_necessaria_next} minutos "
                    f"({duracao_next} min de deslocamento + {0 if ancora_proxima_adjacente else margem_segura_min} min de margem). "
                    "Ajuste o horario ou revise o destino do atendimento."
                ),
                "origem_clinica": destino_atual_nome,
                "destino_clinica": destino_proximo_nome,
                "origem_operacional": destino_atual_nome,
                "destino_operacional": destino_proximo_nome,
                "duracao_min": int(duracao_next),
                "folga_min": max(0, int(folga_next)),
                "margem_segura_min": int(0 if ancora_proxima_adjacente else margem_segura_min),
                "folga_necessaria_min": int(folga_necessaria_next),
                "fonte": fonte_next,
                "confirmavel": False,
            },
        )

    if (
        bloquear_ineficiencia
        and limite_desvio_insercao > 0
        and anterior
        and proximo
        and duracao_prev > 0
        and duracao_next > 0
        and (regional is not None or not (relaxar_limite_prev_por_ancora or relaxar_limite_next_por_ancora))
    ):
        destino_anterior = anterior.get("destino_operacional") if isinstance(anterior, dict) else None
        destino_proximo = proximo.get("destino_operacional") if isinstance(proximo, dict) else None
        duracao_direta, fonte_direta = agenda_api._obter_duracao_deslocamento_operacional(
            db,
            origem=destino_anterior,
            destino=destino_proximo,
            perfil=perfil_norm,
            cache_clinicas=cache_duracoes_clinicas,
            cache_operacional=cache_duracoes_operacionais,
            cache_google=cache_google,
            commit_cache=commit_cache,
        )
        if duracao_direta > 0:
            duracao_via_novo = int(duracao_prev + duracao_next)
            desvio_insercao = max(0, int(duracao_via_novo - duracao_direta))
            if desvio_insercao > limite_desvio_insercao:
                if ignorar_conflito:
                    return {"origem": origem_excecao, "bloqueio": "desvio_insercao"}
                origem = destino_anterior_nome or destinos._rotulo_destino_operacional(destino_anterior)
                destino = destino_proximo_nome or destinos._rotulo_destino_operacional(destino_proximo)
                raise HTTPException(
                    status_code=409,
                    detail={
                        "codigo": "CONFLITO_DESLOCAMENTO",
                        "mensagem": (
                            f"A insercao de {destino_atual_nome} entre {origem} e {destino} "
                            f"gera desvio estimado de {desvio_insercao} minutos "
                            f"(limite: {limite_desvio_insercao} minutos). "
                            "Ajuste o horario ou revise o destino do atendimento."
                        ),
                        "origem_clinica": origem,
                        "destino_clinica": destino,
                        "origem_operacional": origem,
                        "destino_operacional": destino,
                        "clinica_inserida": destino_atual_nome,
                        "destino_inserido": destino_atual_nome,
                        "desvio_insercao_min": desvio_insercao,
                        "limite_desvio_min": limite_desvio_insercao,
                        "duracao_direta_min": int(duracao_direta),
                        "duracao_via_insercao_min": duracao_via_novo,
                        "fonte": fonte_direta,
                        "confirmavel": False,
                    },
                )

    if primeira_saida_ignorada:
        return {"origem": origem_excecao, "bloqueio": "PRIMEIRA_SAIDA_INVIAVEL"}
