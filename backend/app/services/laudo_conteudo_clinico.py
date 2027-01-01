"""Conteúdo clínico dos laudos: normaliza, extrai e monta os dados de pressão
arterial, ultrassonografia abdominal e ecocardiograma guardados no laudo.

Funções puras, sem banco de dados. Antes ficavam em
app/api/v1/endpoints/laudos.py, que continua reexportando todas elas; o texto
de cada função é o mesmo.
"""

import json
import re
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.utils.echo_diastolic_aliases import ECHO_DIASTOLIC_CANONICAL_KEYS
from app.utils.echo_pulmonary_probability import HP_MEASUREMENT_KEYS, encode_pulmonary_measurement
from app.utils.paciente_helpers import normalizar_sexo_paciente


ULTRASSOM_ORGAOS_ABDOMINAIS = [
    ("figado", "Figado"),
    ("vesicula_biliar", "Vesicula biliar"),
    ("estomago", "Estomago"),
    ("alcas_intestinais", "Alcas intestinais"),
    ("duodeno", "Duodeno"),
    ("colon", "Colon"),
    ("juncao_ileo_ceco_colica", "Juncao ileo-ceco-colica"),
    ("baco", "Baco"),
    ("rins", "Rins"),
    ("bexiga", "Bexiga"),
    ("pancreas", "Pancreas"),
    ("adrenais", "Adrenais"),
    ("prostata", "Prostata"),
    ("testiculos", "Testiculos"),
    ("utero", "Utero"),
    ("ovarios", "Ovários"),
]


ULTRASSOM_ORGAOS_LABELS = {key: label for key, label in ULTRASSOM_ORGAOS_ABDOMINAIS}


def _to_int_or_none(value: Any) -> Optional[int]:
    if value in (None, ""):
        return None
    try:
        if isinstance(value, str):
            value = value.replace(",", ".").strip()
        return int(round(float(value)))
    except (TypeError, ValueError):
        return None


def _normalizar_pressao_arterial(raw: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(raw, dict):
        return None

    pas_1 = _to_int_or_none(raw.get("pas_1"))
    pas_2 = _to_int_or_none(raw.get("pas_2"))
    pas_3 = _to_int_or_none(raw.get("pas_3"))

    medidas_validas = [v for v in (pas_1, pas_2, pas_3) if isinstance(v, int) and v > 0]
    pas_media = _to_int_or_none(raw.get("pas_media"))
    if pas_media is not None and pas_media <= 0:
        pas_media = None
    if pas_media is None and medidas_validas:
        pas_media = int(round(sum(medidas_validas) / len(medidas_validas)))

    manguito = (raw.get("manguito") or "").strip()
    membro = (raw.get("membro") or "").strip()
    decubito = (raw.get("decubito") or "").strip()
    obs_extra = (raw.get("obs_extra") or "").strip()
    metodo = (raw.get("metodo") or "Doppler").strip() or "Doppler"

    # Evita anexar pressão em laudos eco quando apenas campos padrão foram enviados.
    # Para considerar pressão válida, é obrigatório ter ao menos uma PAS/média > 0.
    if not (medidas_validas or pas_media):
        return None

    return {
        "pas_1": pas_1,
        "pas_2": pas_2,
        "pas_3": pas_3,
        "pas_media": pas_media,
        "metodo": metodo,
        "manguito": manguito,
        "membro": membro,
        "decubito": decubito,
        "obs_extra": obs_extra,
    }


def _normalizar_sexo_paciente(sexo: Any) -> str:
    return normalizar_sexo_paciente(sexo)


def _normalizar_ecocardiograma_cabecalho(raw: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(raw, dict):
        return None

    ritmo = str(raw.get("ritmo") or "").strip()
    estado = str(raw.get("estado") or "").strip()
    fc = str(raw.get("fc") or "").strip()
    versao = _to_int_or_none(raw.get("versao")) or 1

    if not ritmo and not estado and not fc:
        return None

    return {
        "versao": versao,
        "ritmo": ritmo,
        "estado": estado,
        "fc": fc,
    }


def _normalizar_ultrassonografia_abdominal(raw: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(raw, dict):
        return None

    qualitativa_raw = raw.get("qualitativa")
    if not isinstance(qualitativa_raw, dict):
        qualitativa_raw = raw

    qualitativa: Dict[str, str] = {}
    for key, _label in ULTRASSOM_ORGAOS_ABDOMINAIS:
        texto = str(qualitativa_raw.get(key) or "").strip()
        if texto:
            qualitativa[key] = texto

    observacoes_gerais = str(raw.get("observacoes_gerais") or raw.get("observacoes") or "").strip()
    sexo_paciente = _normalizar_sexo_paciente(raw.get("sexo_paciente") or raw.get("sexo"))

    if not qualitativa and not observacoes_gerais and not sexo_paciente:
        return None

    return {
        "versao": 1,
        "sexo_paciente": sexo_paciente,
        "qualitativa": qualitativa,
        "observacoes_gerais": observacoes_gerais,
    }


def _montar_descricao_ultrassonografia_abdominal(data: Optional[Dict[str, Any]]) -> str:
    if not data:
        return ""

    qualitativa = data.get("qualitativa") or {}
    observacoes_gerais = str(data.get("observacoes_gerais") or "").strip()

    linhas = ["## Ultrassonografia Abdominal"]
    for key, label in ULTRASSOM_ORGAOS_ABDOMINAIS:
        texto = str(qualitativa.get(key) or "").strip()
        if texto:
            linhas.append(f"- {label}: {texto}")

    if observacoes_gerais:
        linhas.extend(["", "## Observacoes Gerais", observacoes_gerais])

    return "\n".join(linhas).strip()


def _listar_campos_qualitativa_ecocardiograma() -> List[str]:
    return ["valvas", "camaras", "funcao", "pericardio", "vasos", "ad_vd"]


def _montar_descricao_ecocardiograma(
    medidas: Optional[Dict[str, Any]],
    qualitativa: Optional[Dict[str, Any]],
) -> str:
    medidas = medidas or {}
    qualitativa = qualitativa or {}

    descricao_parts = ["## Medidas Ecocardiograficas\n"]
    for key, value in medidas.items():
        if key in HP_MEASUREMENT_KEYS:
            descricao_parts.append(f"- {key}: {encode_pulmonary_measurement(value)}")
            continue
        if value or key in ECHO_DIASTOLIC_CANONICAL_KEYS:
            # Keep explicit clears alongside historical aliases when creating a
            # report; None denotes a blank, never a fabricated numeric value.
            descricao_parts.append(f"- {key}: {'' if value is None else value}")

    descricao_parts.append("\n## Avaliacao Qualitativa\n")
    for key, value in qualitativa.items():
        texto_original = str(value or "")
        texto = texto_original.strip()
        if texto:
            if "\n" in texto:
                descricao_parts.append(f"- {key}:")
                descricao_parts.extend(texto_original.strip("\n").splitlines())
            else:
                descricao_parts.append(f"- {key}: {texto}")

    return "\n".join(descricao_parts)


def _get_ecocardiograma_estruturado_aspectos() -> List[Dict[str, str]]:
    from app.services.frases_ecocardiograma_estruturado_teste_service import DEFAULT_ASPECTS

    return [
        {
            "key": str(item.get("key") or "").strip(),
            "label": str(item.get("label") or "").strip(),
            "legacy_field": str(item.get("legacy_field") or "").strip(),
        }
        for item in DEFAULT_ASPECTS
        if str(item.get("key") or "").strip()
    ]


def _normalizar_ecocardiograma_estruturado(raw: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(raw, dict):
        return None

    aspectos = _get_ecocardiograma_estruturado_aspectos()
    aspectos_map = {item["key"]: item for item in aspectos}
    textos_raw = raw.get("textos")
    if not isinstance(textos_raw, dict):
        textos_raw = {}
    preset_textos_raw = raw.get("preset_textos")
    if not isinstance(preset_textos_raw, dict):
        preset_textos_raw = {}

    textos: Dict[str, str] = {}
    preset_textos: Dict[str, str] = {}
    for aspecto_key in aspectos_map:
        texto = str(textos_raw.get(aspecto_key) or "").strip()
        if texto:
            textos[aspecto_key] = texto
        preset_texto = str(preset_textos_raw.get(aspecto_key) or "").strip()
        if preset_texto:
            preset_textos[aspecto_key] = preset_texto

    preset_id = _to_int_or_none(raw.get("preset_id"))
    preset_label = str(raw.get("preset_label") or "").strip()
    usar_no_laudo = bool(raw.get("usar_no_laudo"))
    modo = str(raw.get("modo") or "teste").strip() or "teste"
    versao = _to_int_or_none(raw.get("versao")) or 1
    updated_at = str(raw.get("updated_at") or "").strip() or datetime.now().isoformat()

    if not textos and preset_id is None and not preset_label:
        return None

    return {
        "versao": versao,
        "modo": modo,
        "usar_no_laudo": usar_no_laudo,
        "preset_id": preset_id,
        "preset_label": preset_label,
        "preset_textos": preset_textos,
        "updated_at": updated_at,
        "textos": textos,
    }


def _montar_bloco_legado_ecocardiograma_estruturado(
    itens: List[Dict[str, str]],
) -> str:
    if not itens:
        return ""
    if len(itens) == 1:
        return itens[0]["texto"]
    linhas: List[str] = []
    for item in itens:
        texto = str(item["texto"] or "").strip().replace("\n", "\n    ")
        linhas.append(f'  - {item["label"]}: {texto}')
    return "\n".join(linhas)


def _derivar_legado_de_ecocardiograma_estruturado(
    data: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    qualitativa = {campo: "" for campo in _listar_campos_qualitativa_ecocardiograma()}
    conclusao = ""

    if not data:
        return {"qualitativa": qualitativa, "conclusao": conclusao}

    textos = data.get("textos") or {}
    if not isinstance(textos, dict):
        textos = {}

    agrupados: Dict[str, List[Dict[str, str]]] = {}
    for aspecto in _get_ecocardiograma_estruturado_aspectos():
        legacy_field = aspecto["legacy_field"]
        if legacy_field == "conclusao":
            conclusao = str(textos.get(aspecto["key"]) or "").strip()
            continue

        if legacy_field not in qualitativa:
            continue

        texto = str(textos.get(aspecto["key"]) or "").strip()
        if not texto:
            continue

        agrupados.setdefault(legacy_field, []).append(
            {"label": aspecto["label"], "texto": texto}
        )

    for legacy_field in qualitativa:
        qualitativa[legacy_field] = _montar_bloco_legado_ecocardiograma_estruturado(
            agrupados.get(legacy_field, [])
        )

    return {"qualitativa": qualitativa, "conclusao": conclusao}


def _extrair_pressao_arterial_de_anexos(anexos_raw: Any) -> Optional[Dict[str, Any]]:
    if not anexos_raw:
        return None
    if isinstance(anexos_raw, dict):
        return _normalizar_pressao_arterial(anexos_raw.get("pressao_arterial"))
    if isinstance(anexos_raw, str):
        try:
            parsed = json.loads(anexos_raw)
            if isinstance(parsed, dict):
                return _normalizar_pressao_arterial(parsed.get("pressao_arterial"))
        except json.JSONDecodeError:
            return None
    return None


def _extrair_ultrassonografia_abdominal_de_anexos(anexos_raw: Any) -> Optional[Dict[str, Any]]:
    if not anexos_raw:
        return None
    if isinstance(anexos_raw, dict):
        return _normalizar_ultrassonografia_abdominal(anexos_raw.get("ultrassonografia_abdominal"))
    if isinstance(anexos_raw, str):
        try:
            parsed = json.loads(anexos_raw)
            if isinstance(parsed, dict):
                return _normalizar_ultrassonografia_abdominal(parsed.get("ultrassonografia_abdominal"))
        except json.JSONDecodeError:
            return None
    return None


def _extrair_ecocardiograma_cabecalho_de_anexos(anexos_raw: Any) -> Optional[Dict[str, Any]]:
    if not anexos_raw:
        return None
    if isinstance(anexos_raw, dict):
        return _normalizar_ecocardiograma_cabecalho(anexos_raw.get("ecocardiograma_cabecalho"))
    if isinstance(anexos_raw, str):
        try:
            parsed = json.loads(anexos_raw)
            if isinstance(parsed, dict):
                return _normalizar_ecocardiograma_cabecalho(parsed.get("ecocardiograma_cabecalho"))
        except json.JSONDecodeError:
            return None
    return None


def _extrair_ecocardiograma_estruturado_de_anexos(anexos_raw: Any) -> Optional[Dict[str, Any]]:
    if not anexos_raw:
        return None
    if isinstance(anexos_raw, dict):
        return _normalizar_ecocardiograma_estruturado(anexos_raw.get("ecocardiograma_estruturado"))
    if isinstance(anexos_raw, str):
        try:
            parsed = json.loads(anexos_raw)
            if isinstance(parsed, dict):
                return _normalizar_ecocardiograma_estruturado(parsed.get("ecocardiograma_estruturado"))
        except json.JSONDecodeError:
            return None
    return None


def _extrair_ultrassonografia_abdominal_do_descricao(descricao_raw: Any) -> Optional[Dict[str, Any]]:
    descricao = str(descricao_raw or "").strip()
    if not descricao:
        return None

    qualitativa: Dict[str, str] = {}
    for key, label in ULTRASSOM_ORGAOS_ABDOMINAIS:
        pattern = rf"-\s*{re.escape(label)}:\s*(.+?)(?=\n-|\n##|\Z)"
        match = re.search(pattern, descricao, re.DOTALL | re.IGNORECASE)
        if match:
            qualitativa[key] = match.group(1).strip()

    observacoes_gerais = ""
    observacoes_match = re.search(r"## Observacoes Gerais\s*(.+)$", descricao, re.DOTALL | re.IGNORECASE)
    if observacoes_match:
        observacoes_gerais = observacoes_match.group(1).strip()

    if not qualitativa and not observacoes_gerais:
        return None

    return {
        "versao": 1,
        "sexo_paciente": "",
        "qualitativa": qualitativa,
        "observacoes_gerais": observacoes_gerais,
    }


def _classificar_pressao_media(pas_media: Optional[int]) -> str:
    if pas_media is None or pas_media <= 0:
        return "Sem classificação (média indisponível)"
    if pas_media <= 140:
        return "Normal (110 a 140 mmHg)"
    if pas_media <= 159:
        return "Levemente elevada (141 a 159 mmHg)"
    if pas_media <= 179:
        return "Moderadamente elevada (160 a 179 mmHg)"
    return "Severamente elevada (>=180 mmHg)"
