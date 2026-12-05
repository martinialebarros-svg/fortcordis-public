"""Configuração de rota, geocodificação da base e viabilidade do primeiro deslocamento."""

import math
import re
from datetime import datetime, timedelta
from functools import lru_cache
from types import SimpleNamespace
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.core.agenda_route_rules import carregar_agenda_rota_regras
from app.core.config import settings
from app.models.configuracao import Configuracao
from app.services.geocoding_service import GeocodingError, geocodificar_endereco_google
from app.services.google_maps_cost_control import (
    GoogleMapsCostBlocked,
    block_cache_only_lookup,
    cache_only_operation,
)
from app.services.logistica_service import estimar_deslocamento, normalizar_perfil

from . import destinos, disponibilidade, horarios, relacionados
from .constantes import LOCAL_TZ, MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN


def _obter_regras_rota_agenda(db: Session) -> dict:
    config = db.query(Configuracao).first()
    if not config:
        return carregar_agenda_rota_regras(None)
    return carregar_agenda_rota_regras(getattr(config, "agenda_rota_regras", None))


def _endereco_base_primeira_saida(base_cfg: dict[str, Any]) -> str:
    endereco = str(base_cfg.get("address") or "").strip()
    cep = str(base_cfg.get("zip_code") or "").strip()
    return ", ".join(parte for parte in (endereco, f"CEP {cep}" if cep else "", "Brasil") if parte)


@lru_cache(maxsize=32)
def _geocodificar_base_primeira_saida(endereco_completo: str):
    # A base e pequena e estavel. O cache por endereco evita geocoding repetido
    # entre requisicoes, sem persistir coordenadas deduzidas na configuracao.
    return agenda_api.geocodificar_endereco_google(endereco_completo, settings.GOOGLE_MAPS_API_KEY)


def _obter_deslocamento_primeira_saida(
    db: Session,
    *,
    destino: dict[str, Any],
    base_cfg: dict[str, Any],
    perfil: str,
) -> tuple[Optional[int], str]:
    """Estima o trajeto casa→primeiro destino usando uma rota de rua do Google."""
    destino_adaptado = destinos._adaptar_destino_operacional_para_logistica(destino)
    if destino_adaptado is None or not bool(destino.get("localizacao_confiavel")):
        return None, "destino_sem_localizacao"

    endereco = _endereco_base_primeira_saida(base_cfg)
    if not str(base_cfg.get("address") or "").strip():
        return None, "base_sem_endereco"
    perfil_norm = normalizar_perfil(perfil)
    chave = (
        endereco,
        base_cfg.get("lat"),
        base_cfg.get("lng"),
        destino.get("tipo"),
        destino.get("entity_id"),
        destino.get("latitude"),
        destino.get("longitude"),
        destino.get("place_id"),
        perfil_norm,
    )
    cache = db.info.setdefault("_agenda_primeira_saida_deslocamento", {})
    if chave in cache:
        # This per-session cache has no timestamp or durable freshness proof.
        # Cache-only policy cannot treat it as a validated stored route.
        if cache_only_operation():
            block_cache_only_lookup()
        return cache[chave]

    try:
        lat = float(base_cfg.get("lat"))
        lng = float(base_cfg.get("lng"))
        coordenadas_validas = (
            math.isfinite(lat) and math.isfinite(lng)
            and -90 <= lat <= 90 and -180 <= lng <= 180
            and not (abs(lat) < 0.000001 and abs(lng) < 0.000001)
        )
    except (TypeError, ValueError):
        lat = lng = None
        coordenadas_validas = False

    place_id = None
    cidade_base = "Fortaleza" if "fortaleza" in destinos._normalizar_localidade(endereco) else ""
    estado_base = "CE" if cidade_base else ""
    permitir_google = bool(
        getattr(settings, "LOGISTICA_ALLOW_LIVE_GOOGLE_LOOKUPS_ON_READ", False)
        and str(settings.GOOGLE_MAPS_API_KEY or "").strip()
    )
    if not coordenadas_validas:
        if not permitir_google:
            resultado = (None, "base_sem_coordenadas")
            cache[chave] = resultado
            return resultado
        try:
            geocode = _geocodificar_base_primeira_saida(endereco)
            lat = float(geocode.latitude)
            lng = float(geocode.longitude)
            if not (
                math.isfinite(lat) and math.isfinite(lng)
                and -90 <= lat <= 90 and -180 <= lng <= 180
                and not (abs(lat) < 0.000001 and abs(lng) < 0.000001)
            ):
                raise ValueError("Coordenadas invalidas")
            # Um resultado de outra cidade/UF para a residencia confirmada
            # poderia tornar o primeiro trajeto perigosamente curto.
            if cidade_base and destinos._normalizar_localidade(geocode.cidade) != destinos._normalizar_localidade(cidade_base):
                raise ValueError("Municipio da base divergente")
            if estado_base and str(geocode.estado or "").strip().upper() != estado_base:
                raise ValueError("UF da base divergente")
            place_id = str(geocode.place_id or "").strip() or None
            cidade_base = str(geocode.cidade or cidade_base).strip()
            estado_base = str(geocode.estado or estado_base).strip()
        except (GeocodingError, TypeError, ValueError):
            resultado = (None, "base_geocode_indisponivel")
            cache[chave] = resultado
            return resultado

    origem = SimpleNamespace(
        id=-2147483647,
        nome="Casa (base operacional)",
        latitude=lat,
        longitude=lng,
        place_id=place_id,
        endereco=endereco,
        numero=None,
        complemento=None,
        bairro=None,
        cidade=cidade_base,
        estado=estado_base,
        cep=str(base_cfg.get("zip_code") or "").strip(),
        geocode_at=None,
    )
    try:
        _distancia_km, duracao_min, fonte = agenda_api.estimar_deslocamento(
            origem,
            destino_adaptado,
            perfil=perfil_norm,
            permitir_google_lookup=permitir_google,
        )
    except GoogleMapsCostBlocked:
        # Preserve the actionable cost/consent failure; never synthesize a route
        # or hide this as ordinary lack of availability.
        raise
    except Exception:
        resultado = (None, "rota_indisponivel")
        cache[chave] = resultado
        return resultado
    fonte = str(fonte or "indefinido")
    # Haversine e distancia em linha reta e pode subestimar vias/engarrafamentos.
    # Para a primeira chegada nao converta essa heuristica em oferta segura.
    if not fonte.startswith("google_") or int(duracao_min or 0) <= 0:
        resultado = (None, "rota_indisponivel")
    else:
        resultado = (int(duracao_min), fonte)
    cache[chave] = resultado
    return resultado


def _avaliar_primeira_saida(
    db: Session,
    *,
    inicio: datetime,
    destino: dict[str, Any],
    agendamentos_dia: list[dict],
    regras_rota: dict[str, Any],
    perfil: str,
    agora_local: Optional[datetime] = None,
    abertura_agenda: Optional[datetime] = None,
) -> Optional[dict[str, Any]]:
    """Devolve limite de chegada quando o candidato sera o primeiro compromisso ativo do dia."""
    if any(
        isinstance(item.get("inicio"), agenda_api.datetime)
        and item["inicio"] < inicio
        and relacionados._status_conta_como_ancora(item.get("status"))
        for item in agendamentos_dia
    ):
        return None

    agora = agora_local or horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    if inicio.date() < agora.date():
        return None
    base_cfg = regras_rota.get("base") if isinstance(regras_rota.get("base"), dict) else {}
    thresholds = regras_rota.get("thresholds") if isinstance(regras_rota.get("thresholds"), dict) else {}
    route_policy = regras_rota.get("route_policy") if isinstance(regras_rota.get("route_policy"), dict) else {}
    duracao_min, fonte = agenda_api._obter_deslocamento_primeira_saida(
        db, destino=destino, base_cfg=base_cfg, perfil=perfil,
    )
    municipio = destinos._normalizar_localidade(destino.get("cidade"))
    estado = destinos._normalizar_localidade(destino.get("estado"))
    # Cadastros legados podem guardar "Caucaia - CE" no campo cidade.
    if municipio.endswith(" ce"):
        municipio = municipio[:-3].strip()
    elif municipio.endswith(" ceara"):
        municipio = municipio[:-6].strip()
    if estado and estado not in {"ce", "ceara"}:
        municipio = ""
    pisos = route_policy.get("first_appointment_city_floors")
    piso_hhmm = pisos.get(municipio) if isinstance(pisos, dict) else None
    piso_dt = (
        horarios._combine_date_hhmm(inicio.date(), piso_hhmm)
        if isinstance(piso_hhmm, str) and re.fullmatch(r"\d{2}:\d{2}", piso_hhmm)
        else None
    )
    if duracao_min is None:
        return {
            "viavel": False,
            "tempo_deslocamento_base_min": None,
            "fonte_deslocamento_base": fonte,
            "inicio_minimo_primeira_saida": None,
            "piso_municipio": piso_hhmm,
        }

    abertura = abertura_agenda
    if abertura is None:
        abertura, _fim, _motivo = disponibilidade._obter_janela_funcionamento_data(db, inicio.date().isoformat())
    if abertura is None:
        # Para excecoes administrativas em dia fechado, use a abertura-padrao
        # como ponto de partida; o deslocamento continua obrigatorio.
        abertura = inicio.replace(hour=8, minute=0, second=0, microsecond=0)
    margem = max(0, int(thresholds.get("safe_margin_min", MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN)))
    minimo = abertura + timedelta(minutes=duracao_min + margem)
    if inicio.date() == agora.date():
        minimo = max(minimo, agora + timedelta(minutes=duracao_min + margem))
    if piso_dt is not None:
        minimo = max(minimo, piso_dt)
    if minimo.second or minimo.microsecond:
        minimo = minimo.replace(second=0, microsecond=0) + timedelta(minutes=1)
    return {
        "viavel": inicio >= minimo,
        "tempo_deslocamento_base_min": duracao_min,
        "fonte_deslocamento_base": fonte,
        "inicio_minimo_primeira_saida": minimo.strftime("%Y-%m-%d %H:%M"),
        "piso_municipio": piso_hhmm,
    }


def _exigir_primeira_saida_viavel(avaliacao: Optional[dict[str, Any]]) -> None:
    if avaliacao is None or bool(avaliacao.get("viavel")):
        return
    minimo = avaliacao.get("inicio_minimo_primeira_saida")
    mensagem = (
        f"O primeiro atendimento deste dia so pode comecar a partir de {minimo[-5:]}, "
        "considerando a saida de casa, o deslocamento e a margem segura."
        if isinstance(minimo, str) and len(minimo) >= 5
        else "Nao foi possivel consultar uma rota confiavel de casa ate o primeiro atendimento. Tente novamente; se persistir, revise os enderecos e a configuracao de rotas."
    )
    raise HTTPException(
        status_code=409,
        detail={
            "codigo": "PRIMEIRA_SAIDA_INVIAVEL",
            "mensagem": mensagem,
            "inicio_minimo_primeira_saida": minimo,
            "tempo_deslocamento_base_min": avaliacao.get("tempo_deslocamento_base_min"),
            "fonte_deslocamento_base": avaliacao.get("fonte_deslocamento_base"),
            "confirmavel": True,
        },
    )
