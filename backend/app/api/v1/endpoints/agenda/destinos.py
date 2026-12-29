"""Localização de clínicas e domicílios, estimativas de viagem e comparação entre destinos."""

import math
import re
import unicodedata
from types import SimpleNamespace
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.services.logistica_service import (
    normalizar_perfil,
    obter_duracao_deslocamento,
    obter_duracao_deslocamento_entidades,
)

from . import relacionados
from .constantes import ORIGEM_ATENDIMENTO_DOMICILIAR, ORIGEM_ATENDIMENTO_PADRAO


def _obter_duracao_deslocamento_cacheado(
    db: Session,
    *,
    origem_clinica_id: Optional[int],
    destino_clinica_id: Optional[int],
    perfil: str,
    permitir_estimativa_fallback: bool = True,
    cache: Optional[dict[tuple[int, int, str, bool], tuple[int, str]]] = None,
    commit_cache: bool = True,
) -> tuple[int, str]:
    perfil_norm = normalizar_perfil(perfil)
    chave = (
        int(origem_clinica_id or 0),
        int(destino_clinica_id or 0),
        perfil_norm,
        bool(permitir_estimativa_fallback),
    )
    if isinstance(cache, dict) and chave in cache:
        return cache[chave]

    resultado = agenda_api.obter_duracao_deslocamento(
        db,
        origem_clinica_id=origem_clinica_id,
        destino_clinica_id=destino_clinica_id,
        perfil=perfil_norm,
        permitir_estimativa_fallback=permitir_estimativa_fallback,
        commit_cache=commit_cache,
    )
    if isinstance(cache, dict):
        cache[chave] = resultado
    return resultado


def _nome_clinica_legivel(nome: Optional[str], fallback: str = "destino nao informado") -> str:
    valor = str(nome or "").strip()
    return valor or fallback


def _frase_deslocamento_entre_clinicas(origem: str, destino: str, duracao_min: int) -> str:
    origem_nome = _nome_clinica_legivel(origem)
    destino_nome = _nome_clinica_legivel(destino)
    if origem_nome.casefold() == destino_nome.casefold():
        return f"Deslocamento local em {origem_nome}: {duracao_min} min."
    return f"Deslocamento entre {origem_nome} e {destino_nome} de {duracao_min} min."


def _detalhar_deslocamento_por_clinicas(
    *,
    clinica_destino: Optional[str],
    clinica_anterior: Optional[str],
    clinica_posterior: Optional[str],
    duracao_anterior_min: Optional[int],
    duracao_posterior_min: Optional[int],
    total_min: Optional[int],
    ha_agendamento_anterior: bool,
    ha_agendamento_posterior: bool,
    trecho_anterior_desconsiderado: bool = False,
    trecho_posterior_desconsiderado: bool = False,
    duracao_anterior_real_min: Optional[int] = None,
    duracao_posterior_real_min: Optional[int] = None,
) -> str:
    destino_nome = _nome_clinica_legivel(clinica_destino)
    anterior_nome = _nome_clinica_legivel(clinica_anterior)
    posterior_nome = _nome_clinica_legivel(clinica_posterior)
    anterior_min = max(0, int(duracao_anterior_min or 0))
    posterior_min = max(0, int(duracao_posterior_min or 0))
    total = max(0, int(total_min or 0))

    partes = []
    if ha_agendamento_anterior:
        if trecho_anterior_desconsiderado:
            anterior_real = max(0, int(duracao_anterior_real_min or anterior_min))
            partes.append(
                f"Trecho anterior entre {anterior_nome} e {destino_nome} desconsiderado "
                "pela regra de encaixe adjacente a agendamento ja registrado "
                f"(deslocamento real: {anterior_real} min)."
            )
        else:
            partes.append(_frase_deslocamento_entre_clinicas(anterior_nome, destino_nome, anterior_min))
    else:
        partes.append("Nao ha agendamentos anteriores ainda.")

    if ha_agendamento_posterior:
        if trecho_posterior_desconsiderado:
            posterior_real = max(0, int(duracao_posterior_real_min or posterior_min))
            partes.append(
                f"Trecho posterior entre {destino_nome} e {posterior_nome} desconsiderado "
                "pela regra de encaixe adjacente a agendamento ja registrado "
                f"(deslocamento real: {posterior_real} min)."
            )
        else:
            partes.append(_frase_deslocamento_entre_clinicas(destino_nome, posterior_nome, posterior_min))
    else:
        partes.append("Nao ha agendamentos posteriores ainda.")

    partes.append(f"Total estimado de deslocamento: {total} min.")
    return " ".join(partes)


def _nome_clinica_por_id(db: Session, clinica_id: Optional[int]) -> str:
    if not clinica_id:
        return "Clinica nao informada"
    clinica = db.query(Clinica).filter(Clinica.id == int(clinica_id)).first()
    if clinica and clinica.nome:
        return str(clinica.nome).strip()
    return f"Clinica #{int(clinica_id)}"


def _nome_tutor_por_id(db: Session, tutor_id: Optional[int]) -> str:
    if not tutor_id:
        return "Tutor nao informado"
    tutor = db.query(Tutor).filter(Tutor.id == int(tutor_id)).first()
    if tutor and tutor.nome:
        return str(tutor.nome).strip()
    return f"Tutor #{int(tutor_id)}"


def _clinica_tem_localizacao_confiavel(clinica: Optional[Clinica]) -> bool:
    if not clinica:
        return False
    if clinica.latitude is None or clinica.longitude is None:
        return False
    try:
        lat = float(clinica.latitude)
        lng = float(clinica.longitude)
    except (TypeError, ValueError):
        return False
    if not math.isfinite(lat) or not math.isfinite(lng):
        return False
    if lat < -90.0 or lat > 90.0 or lng < -180.0 or lng > 180.0:
        return False
    if abs(lat) < 0.000001 and abs(lng) < 0.000001:
        return False
    return True


def _assert_clinica_georreferenciada(clinica: Optional[Clinica], *, contexto: str) -> None:
    if clinica is None:
        raise HTTPException(status_code=404, detail="Clinica nao encontrada.")
    if _clinica_tem_localizacao_confiavel(clinica):
        return
    raise HTTPException(
        status_code=422,
        detail=(
            f"Nao foi possivel {contexto} porque a clinica selecionada ainda nao possui "
            "endereco georreferenciado pela API Google. Atualize o cadastro da clinica antes de continuar."
        ),
    )


def _tutor_tem_endereco_preenchido(tutor: Optional[Tutor]) -> bool:
    if not tutor:
        return False
    return all(
        str(valor or "").strip()
        for valor in [tutor.endereco, tutor.numero, tutor.cidade, tutor.estado]
    )


def _tutor_tem_localizacao_confiavel(tutor: Optional[Tutor]) -> bool:
    if not tutor:
        return False
    if not _tutor_tem_endereco_preenchido(tutor):
        return False
    if tutor.latitude is None or tutor.longitude is None:
        return False
    try:
        lat = float(tutor.latitude)
        lng = float(tutor.longitude)
    except (TypeError, ValueError):
        return False
    if not math.isfinite(lat) or not math.isfinite(lng):
        return False
    if lat < -90.0 or lat > 90.0 or lng < -180.0 or lng > 180.0:
        return False
    if abs(lat) < 0.000001 and abs(lng) < 0.000001:
        return False
    return True


def _assert_tutor_georreferenciado(tutor: Optional[Tutor], *, contexto: str) -> None:
    if tutor is None:
        raise HTTPException(status_code=422, detail="Selecione um tutor valido para o atendimento domiciliar.")
    if _tutor_tem_localizacao_confiavel(tutor):
        return
    raise HTTPException(
        status_code=422,
        detail=(
            f"Nao foi possivel {contexto} porque o tutor selecionado ainda nao possui "
            "endereco georreferenciado pela API Google. Atualize o cadastro do tutor antes de continuar."
        ),
    )


def _criar_destino_operacional_clinica(
    clinica: Optional[Clinica],
    *,
    fallback_nome: Optional[str] = None,
) -> dict[str, Any]:
    clinica_id = int(getattr(clinica, "id", 0) or 0) if clinica is not None else 0
    nome = str(getattr(clinica, "nome", None) or fallback_nome or "").strip()
    if not nome:
        nome = f"Clinica #{clinica_id}" if clinica_id > 0 else "Clinica nao informada"
    return {
        "tipo": ORIGEM_ATENDIMENTO_PADRAO,
        "entity_id": clinica_id or None,
        "clinica_id": clinica_id or None,
        "tutor_id": None,
        "nome": nome,
        "label": nome,
        "latitude": getattr(clinica, "latitude", None) if clinica is not None else None,
        "longitude": getattr(clinica, "longitude", None) if clinica is not None else None,
        "place_id": getattr(clinica, "place_id", None) if clinica is not None else None,
        "endereco": getattr(clinica, "endereco", None) if clinica is not None else None,
        "numero": getattr(clinica, "numero", None) if clinica is not None else None,
        "complemento": getattr(clinica, "complemento", None) if clinica is not None else None,
        "bairro": getattr(clinica, "bairro", None) if clinica is not None else None,
        "cidade": getattr(clinica, "cidade", None) if clinica is not None else None,
        "estado": getattr(clinica, "estado", None) if clinica is not None else None,
        "regiao_operacional": getattr(clinica, "regiao_operacional", None) if clinica is not None else None,
        "cep": getattr(clinica, "cep", None) if clinica is not None else None,
        "geocode_at": getattr(clinica, "geocode_at", None) if clinica is not None else None,
        "localizacao_confiavel": _clinica_tem_localizacao_confiavel(clinica),
        "obj": clinica,
    }


def _criar_destino_operacional_tutor(
    tutor: Optional[Tutor],
    *,
    fallback_nome: Optional[str] = None,
) -> dict[str, Any]:
    tutor_id = int(getattr(tutor, "id", 0) or 0) if tutor is not None else 0
    nome_tutor = str(getattr(tutor, "nome", None) or fallback_nome or "").strip()
    if not nome_tutor:
        nome_tutor = f"Tutor #{tutor_id}" if tutor_id > 0 else "Tutor nao informado"
    label = f"Domicilio de {nome_tutor}" if nome_tutor != "Tutor nao informado" else "Atendimento domiciliar"
    return {
        "tipo": ORIGEM_ATENDIMENTO_DOMICILIAR,
        "entity_id": tutor_id or None,
        "clinica_id": None,
        "tutor_id": tutor_id or None,
        "nome": nome_tutor,
        "label": label,
        "latitude": getattr(tutor, "latitude", None) if tutor is not None else None,
        "longitude": getattr(tutor, "longitude", None) if tutor is not None else None,
        "place_id": getattr(tutor, "place_id", None) if tutor is not None else None,
        "endereco": getattr(tutor, "endereco", None) if tutor is not None else None,
        "numero": getattr(tutor, "numero", None) if tutor is not None else None,
        "complemento": getattr(tutor, "complemento", None) if tutor is not None else None,
        "bairro": getattr(tutor, "bairro", None) if tutor is not None else None,
        "cidade": getattr(tutor, "cidade", None) if tutor is not None else None,
        "estado": getattr(tutor, "estado", None) if tutor is not None else None,
        "cep": getattr(tutor, "cep", None) if tutor is not None else None,
        "geocode_at": getattr(tutor, "updated_at", None) if tutor is not None else None,
        "localizacao_confiavel": _tutor_tem_localizacao_confiavel(tutor),
        "obj": tutor,
    }


def _rotulo_destino_operacional(destino: Optional[dict[str, Any]], fallback: str = "Destino nao informado") -> str:
    if isinstance(destino, dict):
        label = str(destino.get("label") or destino.get("nome") or "").strip()
        if label:
            return label
        if str(destino.get("tipo") or "").strip() == ORIGEM_ATENDIMENTO_DOMICILIAR:
            return "Atendimento domiciliar"
    return fallback


def _destinos_operacionais_mesma_referencia(
    origem: Optional[dict[str, Any]],
    destino: Optional[dict[str, Any]],
) -> bool:
    if not isinstance(origem, dict) or not isinstance(destino, dict):
        return False
    if str(origem.get("tipo") or "").strip() != str(destino.get("tipo") or "").strip():
        return False
    origem_id = int(origem.get("entity_id") or 0)
    destino_id = int(destino.get("entity_id") or 0)
    return origem_id > 0 and origem_id == destino_id


def _adaptar_destino_operacional_para_logistica(destino: Optional[dict[str, Any]]) -> Optional[SimpleNamespace]:
    if not isinstance(destino, dict):
        return None
    lat = destino.get("latitude")
    lng = destino.get("longitude")
    if lat is None or lng is None:
        return None
    entity_id = int(destino.get("entity_id") or 0)
    tipo = str(destino.get("tipo") or "").strip() or ORIGEM_ATENDIMENTO_PADRAO
    adapter_id = entity_id if tipo == ORIGEM_ATENDIMENTO_PADRAO else (-entity_id if entity_id > 0 else -1)
    return SimpleNamespace(
        id=adapter_id,
        nome=destino.get("nome"),
        latitude=lat,
        longitude=lng,
        place_id=destino.get("place_id"),
        endereco=destino.get("endereco"),
        numero=destino.get("numero"),
        complemento=destino.get("complemento"),
        bairro=destino.get("bairro"),
        cidade=destino.get("cidade"),
        estado=destino.get("estado"),
        cep=destino.get("cep"),
        geocode_at=destino.get("geocode_at"),
    )


def _tempo_estimado_destino_operacional_ate_base_min(
    destino: Optional[dict[str, Any]],
    *,
    base_lat: Optional[float],
    base_lng: Optional[float],
    perfil_deslocamento: str = "comercial",
) -> Optional[int]:
    destino_adaptado = _adaptar_destino_operacional_para_logistica(destino)
    if destino_adaptado is None:
        return None
    return _tempo_estimado_clinica_ate_base_min(
        destino_adaptado,
        base_lat=base_lat,
        base_lng=base_lng,
        perfil_deslocamento=perfil_deslocamento,
    )


def _destinos_operacionais_mesma_regiao(
    destino_a: Optional[dict[str, Any]],
    destino_b: Optional[dict[str, Any]],
) -> bool:
    if _destinos_operacionais_mesma_referencia(destino_a, destino_b):
        return True
    origem = _adaptar_destino_operacional_para_logistica(destino_a)
    destino = _adaptar_destino_operacional_para_logistica(destino_b)
    if origem is None or destino is None:
        return False
    return _clinicas_mesma_regiao_operacional(origem, destino)


def _resolver_destino_operacional_payload(
    db: Session,
    *,
    origem_atendimento: Optional[str],
    clinica_id: Optional[int],
    tutor_id: Optional[int],
    contexto: str,
) -> dict[str, Any]:
    origem = relacionados._normalizar_origem_atendimento(origem_atendimento)
    if origem == ORIGEM_ATENDIMENTO_DOMICILIAR:
        tutor = db.query(Tutor).filter(Tutor.id == int(tutor_id or 0)).first() if tutor_id else None
        _assert_tutor_georreferenciado(tutor, contexto=contexto)
        return _criar_destino_operacional_tutor(tutor)

    clinica = db.query(Clinica).filter(Clinica.id == int(clinica_id or 0)).first() if clinica_id else None
    _assert_clinica_georreferenciada(clinica, contexto=contexto)
    return _criar_destino_operacional_clinica(clinica)


def _obter_duracao_deslocamento_operacional(
    db: Session,
    *,
    origem: Optional[dict[str, Any]],
    destino: Optional[dict[str, Any]],
    perfil: str,
    cache_clinicas: Optional[dict[tuple[int, int, str, bool], tuple[int, str]]] = None,
    cache_operacional: Optional[dict[tuple[str, int, str, int, str], tuple[int, str]]] = None,
    cache_google: Optional[dict] = None,
    commit_cache: bool = True,
) -> tuple[int, str]:
    if not isinstance(origem, dict) or not isinstance(destino, dict):
        return 0, "indefinido"
    if _destinos_operacionais_mesma_referencia(origem, destino):
        return 0, "mesmo_destino"

    perfil_norm = normalizar_perfil(perfil)
    origem_tipo = str(origem.get("tipo") or "").strip() or ORIGEM_ATENDIMENTO_PADRAO
    destino_tipo = str(destino.get("tipo") or "").strip() or ORIGEM_ATENDIMENTO_PADRAO
    origem_entity_id = int(origem.get("entity_id") or 0)
    destino_entity_id = int(destino.get("entity_id") or 0)

    if (
        origem_tipo == ORIGEM_ATENDIMENTO_PADRAO
        and destino_tipo == ORIGEM_ATENDIMENTO_PADRAO
        and origem_entity_id > 0
        and destino_entity_id > 0
    ):
        return agenda_api._obter_duracao_deslocamento_cacheado(
            db,
            origem_clinica_id=origem_entity_id,
            destino_clinica_id=destino_entity_id,
            perfil=perfil_norm,
            permitir_estimativa_fallback=True,
            cache=cache_clinicas,
            commit_cache=commit_cache,
        )

    chave = (origem_tipo, origem_entity_id, destino_tipo, destino_entity_id, perfil_norm)
    if isinstance(cache_operacional, dict) and chave in cache_operacional:
        return cache_operacional[chave]

    origem_adaptado = _adaptar_destino_operacional_para_logistica(origem)
    destino_adaptado = _adaptar_destino_operacional_para_logistica(destino)
    if origem_adaptado is None or destino_adaptado is None:
        resultado = (0, "indefinido")
    else:
        duracao_min, fonte = obter_duracao_deslocamento_entidades(
            db,
            origem=origem_adaptado,
            destino=destino_adaptado,
            perfil=perfil_norm,
            permitir_estimativa_fallback=True,
            google_cache=cache_google,
            commit_cache=commit_cache,
        )
        resultado = (max(0, int(duracao_min or 0)), str(fonte or "indefinido"))

    if isinstance(cache_operacional, dict):
        cache_operacional[chave] = resultado
    return resultado


def _resolver_destino_operacional_agendamento(
    db: Session,
    agendamento: Agendamento,
    *,
    cache_clinicas: Optional[dict[int, Optional[Clinica]]] = None,
    cache_tutores: Optional[dict[int, Optional[Tutor]]] = None,
    cache_pacientes: Optional[dict[int, Optional[Paciente]]] = None,
) -> dict[str, Any]:
    origem = relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None))
    clinicas_cache = cache_clinicas if isinstance(cache_clinicas, dict) else {}
    tutores_cache = cache_tutores if isinstance(cache_tutores, dict) else {}
    pacientes_cache = cache_pacientes if isinstance(cache_pacientes, dict) else {}

    def _get_clinica(cid: Optional[int]) -> Optional[Clinica]:
        clinica_id = int(cid or 0)
        if clinica_id <= 0:
            return None
        if clinica_id not in clinicas_cache:
            clinicas_cache[clinica_id] = db.query(Clinica).filter(Clinica.id == clinica_id).first()
        return clinicas_cache[clinica_id]

    def _get_tutor(tid: Optional[int]) -> Optional[Tutor]:
        tutor_id = int(tid or 0)
        if tutor_id <= 0:
            return None
        if tutor_id not in tutores_cache:
            tutores_cache[tutor_id] = db.query(Tutor).filter(Tutor.id == tutor_id).first()
        return tutores_cache[tutor_id]

    def _get_paciente(pid: Optional[int]) -> Optional[Paciente]:
        paciente_id = int(pid or 0)
        if paciente_id <= 0:
            return None
        if paciente_id not in pacientes_cache:
            pacientes_cache[paciente_id] = db.query(Paciente).filter(Paciente.id == paciente_id).first()
        return pacientes_cache[paciente_id]

    if origem == ORIGEM_ATENDIMENTO_DOMICILIAR:
        tutor = _get_tutor(getattr(agendamento, "tutor_id", None))
        if tutor is None:
            paciente = _get_paciente(getattr(agendamento, "paciente_id", None))
            tutor = _get_tutor(getattr(paciente, "tutor_id", None))
        return _criar_destino_operacional_tutor(tutor, fallback_nome=getattr(agendamento, "tutor", None))

    clinica = _get_clinica(getattr(agendamento, "clinica_id", None))
    return _criar_destino_operacional_clinica(clinica, fallback_nome=getattr(agendamento, "clinica", None))


def _validar_regras_origem_agendamento(
    db: Session,
    agendamento: Agendamento,
    *,
    contexto: str,
) -> str:
    origem = relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None))
    agendamento.origem_atendimento = origem

    tutor = relacionados._resolver_tutor_agendamento(db, agendamento)
    if getattr(agendamento, "tutor_id", None):
        from app.services.tutor_identidade_service import exigir_tutor_utilizavel
        tutor = exigir_tutor_utilizavel(db, agendamento.tutor_id)
    if tutor and not getattr(agendamento, "tutor_id", None):
        agendamento.tutor_id = tutor.id

    if origem == ORIGEM_ATENDIMENTO_DOMICILIAR:
        agendamento.clinica_id = None
        _assert_tutor_georreferenciado(tutor, contexto=contexto)
    else:
        if agendamento.clinica_id:
            clinica_agendamento = db.query(Clinica).filter(Clinica.id == agendamento.clinica_id).first()
            _assert_clinica_georreferenciada(clinica_agendamento, contexto=contexto)

    return origem


def _rotulo_clinica_agendamento(
    agendamento: Agendamento,
    clinica_nome: Optional[str] = None,
) -> str:
    nome = str(clinica_nome or getattr(agendamento, "clinica", None) or "").strip()
    if nome:
        return nome
    origem = relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None))
    if origem == ORIGEM_ATENDIMENTO_DOMICILIAR:
        return "Atendimento domiciliar"
    return ""


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    raio_terra_km = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return raio_terra_km * c


def _normalizar_localidade(value: Optional[str]) -> str:
    raw = str(value or "").strip().casefold()
    if not raw:
        return ""
    sem_acentos = unicodedata.normalize("NFKD", raw)
    sem_acentos = sem_acentos.encode("ascii", "ignore").decode("ascii")
    sem_pontuacao = re.sub(r"[^a-z0-9]+", " ", sem_acentos)
    return re.sub(r"\s+", " ", sem_pontuacao).strip()


def _clinicas_mesma_regiao_operacional(
    clinica_a: Optional[Clinica],
    clinica_b: Optional[Clinica],
    *,
    max_cluster_km: float = 18.0,
) -> bool:
    if clinica_a is None or clinica_b is None:
        return False

    cidade_a = _normalizar_localidade(getattr(clinica_a, "cidade", None))
    cidade_b = _normalizar_localidade(getattr(clinica_b, "cidade", None))
    uf_a = _normalizar_localidade(getattr(clinica_a, "estado", None))
    uf_b = _normalizar_localidade(getattr(clinica_b, "estado", None))

    if cidade_a and cidade_b and cidade_a == cidade_b:
        if uf_a and uf_b and uf_a != uf_b:
            return False
        return True

    if _clinica_tem_localizacao_confiavel(clinica_a) and _clinica_tem_localizacao_confiavel(clinica_b):
        try:
            lat_a = float(clinica_a.latitude)
            lng_a = float(clinica_a.longitude)
            lat_b = float(clinica_b.latitude)
            lng_b = float(clinica_b.longitude)
        except (TypeError, ValueError):
            return False
        return _haversine_km(lat_a, lng_a, lat_b, lng_b) <= float(max_cluster_km)

    return False


def _tempo_estimado_clinica_ate_base_min(
    clinica: Optional[Clinica],
    *,
    base_lat: Optional[float],
    base_lng: Optional[float],
    perfil_deslocamento: str = "comercial",
) -> Optional[int]:
    if clinica is None:
        return None
    if base_lat is None or base_lng is None:
        return None
    if clinica.latitude is None or clinica.longitude is None:
        return None

    try:
        lat_clinica = float(clinica.latitude)
        lng_clinica = float(clinica.longitude)
        lat_base = float(base_lat)
        lng_base = float(base_lng)
    except (TypeError, ValueError):
        return None

    if not (
        math.isfinite(lat_clinica)
        and math.isfinite(lng_clinica)
        and math.isfinite(lat_base)
        and math.isfinite(lng_base)
    ):
        return None

    distancia_km = _haversine_km(lat_clinica, lng_clinica, lat_base, lng_base)
    perfil_norm = normalizar_perfil(perfil_deslocamento)
    velocidade_media_kmh = 26.0 if perfil_norm == "comercial" else 32.0
    buffer_min = 8 if perfil_norm == "comercial" else 5
    minutos = int(round((distancia_km / max(1.0, velocidade_media_kmh)) * 60.0))
    return max(1, minutos + buffer_min)
