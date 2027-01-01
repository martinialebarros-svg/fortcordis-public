"""Dados de apoio dos laudos: localizar ou criar o paciente, a origem do
atendimento (clínica ou domiciliar) e o agendamento ligado ao laudo, os anexos
guardados no laudo (inclusive o PDF externo do eletrocardiograma) e a leitura
de datas e filtros.

Antes ficavam em app/api/v1/endpoints/laudos.py, que continua reexportando
todos os nomes; o texto de cada função é o mesmo.
"""

import json
import re
import unicodedata
from datetime import date, datetime
from typing import Any, Dict, Optional
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.services.laudo_portal_liberacao import _to_optional_int
from app.utils.paciente_helpers import normalizar_sexo_paciente
from app.utils.paciente_idade import alteracoes_idade


_ANEXOS_UNSET = object()


ELETROCARDIOGRAMA_EXTERNAL_PDF_KEY = "eletrocardiograma_pdf"


OPERATIONAL_TIME_ZONE = ZoneInfo("America/Fortaleza")


DATE_ONLY_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _gerar_nome_key(nome: Optional[str]) -> str:
    """Gera chave normalizada para compatibilidade com schema legado."""
    if not nome:
        return ""
    texto = unicodedata.normalize("NFKD", nome)
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    texto = texto.lower().strip()
    texto = re.sub(r"[^a-z0-9\s]", "", texto)
    texto = re.sub(r"\s+", " ", texto)
    return texto


def _legacy_now_dt() -> datetime:
    return datetime.utcnow()


def _to_float_or_none(value: Any) -> Optional[float]:
    if value in (None, ""):
        return None
    try:
        if isinstance(value, str):
            value = value.replace(",", ".").strip()
        return float(value)
    except (TypeError, ValueError):
        return None


def _parse_data_exame(value: Any) -> Optional[datetime]:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return datetime(value.year, value.month, value.day, tzinfo=OPERATIONAL_TIME_ZONE)
    if isinstance(value, str):
        value = value.strip()
        if not value:
            return None
        if DATE_ONLY_PATTERN.fullmatch(value):
            try:
                parsed_date = datetime.strptime(value, "%Y-%m-%d")
            except ValueError:
                return None
            return parsed_date.replace(tzinfo=OPERATIONAL_TIME_ZONE)
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
    return None


def _parse_filtro_data(value: Optional[str]) -> Optional[date]:
    if value is None:
        return None

    texto = str(value).strip()
    if not texto:
        return None

    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(texto, fmt).date()
        except ValueError:
            continue

    return None


def _extrair_clinic_id(clinica: Any) -> Optional[int]:
    if isinstance(clinica, dict):
        clinic_id = clinica.get("id")
        try:
            return int(clinic_id) if clinic_id not in (None, "") else None
        except (TypeError, ValueError):
            return None
    if isinstance(clinica, (int, str)):
        try:
            return int(clinica)
        except (TypeError, ValueError):
            return None
    return None


def _carregar_anexos_dict(anexos_raw: Any) -> Dict[str, Any]:
    anexos_data: Dict[str, Any] = {}
    if isinstance(anexos_raw, dict):
        anexos_data = dict(anexos_raw)
    elif isinstance(anexos_raw, str) and anexos_raw.strip():
        try:
            parsed = json.loads(anexos_raw)
            if isinstance(parsed, dict):
                anexos_data = parsed
        except json.JSONDecodeError:
            anexos_data = {}
    return anexos_data


def _serializar_pdf_externo_laudo(
    anexos_raw: Any,
    payload: Dict[str, Any],
) -> str:
    anexos_data = _carregar_anexos_dict(anexos_raw)
    anexos_data[ELETROCARDIOGRAMA_EXTERNAL_PDF_KEY] = payload
    return json.dumps(anexos_data, ensure_ascii=False)


def _extrair_pdf_externo_laudo(anexos_raw: Any) -> Optional[Dict[str, Any]]:
    anexos_data = _carregar_anexos_dict(anexos_raw)
    pdf_data = anexos_data.get(ELETROCARDIOGRAMA_EXTERNAL_PDF_KEY)
    return pdf_data if isinstance(pdf_data, dict) else None


ORIGEM_ATENDIMENTO_DOMICILIAR = "domiciliar"


ORIGEM_ATENDIMENTO_CLINICA = "clinica_parceira"


def _normalizar_origem_laudo(value: Any) -> Optional[str]:
    if value is None or not isinstance(value, str):
        return None
    raw = value.strip().lower()
    if not raw:
        return None
    aliases = {
        "clinica": ORIGEM_ATENDIMENTO_CLINICA,
        "clinica_parceira": ORIGEM_ATENDIMENTO_CLINICA,
        "parceira": ORIGEM_ATENDIMENTO_CLINICA,
        "domiciliar": ORIGEM_ATENDIMENTO_DOMICILIAR,
    }
    origem = aliases.get(raw)
    if origem is None:
        raise HTTPException(
            status_code=422,
            detail="Origem de atendimento invalida. Use clinica_parceira ou domiciliar.",
        )
    return origem


def _origem_agendamento(agendamento: Any) -> Optional[str]:
    if agendamento is None:
        return None
    raw = str(getattr(agendamento, "origem_atendimento", None) or "").strip().lower()
    if raw == ORIGEM_ATENDIMENTO_DOMICILIAR:
        return ORIGEM_ATENDIMENTO_DOMICILIAR
    if raw:
        return ORIGEM_ATENDIMENTO_CLINICA
    return None


def _resolver_origem_laudo(*, origem_informada: Any = None, agendamento: Any = None) -> Optional[str]:
    origem_form = _normalizar_origem_laudo(origem_informada)
    origem_agenda = _origem_agendamento(agendamento)
    if origem_form == ORIGEM_ATENDIMENTO_DOMICILIAR or origem_agenda == ORIGEM_ATENDIMENTO_DOMICILIAR:
        return ORIGEM_ATENDIMENTO_DOMICILIAR
    return origem_form or origem_agenda


def _laudo_e_domiciliar(laudo: Any, agendamento: Any = None) -> bool:
    if str(getattr(laudo, "origem_atendimento", None) or "").strip().lower() == ORIGEM_ATENDIMENTO_DOMICILIAR:
        return True
    return _origem_agendamento(agendamento) == ORIGEM_ATENDIMENTO_DOMICILIAR


def _carregar_agendamento_laudo(db: Session, laudo: Any):
    agendamento_id = _to_optional_int(getattr(laudo, "agendamento_id", None))
    if agendamento_id is None:
        return None
    from app.models.agendamento import Agendamento
    return db.query(Agendamento).filter(Agendamento.id == agendamento_id).first()


def _carregar_agendamento_por_id(db: Session, agendamento_id: Any):
    resolved = _to_optional_int(agendamento_id)
    if resolved is None:
        return None
    from app.models.agendamento import Agendamento
    return db.query(Agendamento).filter(Agendamento.id == resolved).first()


def _serializar_anexos(
    anexos_raw: Any,
    pressao_arterial: Any = _ANEXOS_UNSET,
    ultrassonografia_abdominal: Any = _ANEXOS_UNSET,
    ecocardiograma_cabecalho: Any = _ANEXOS_UNSET,
    ecocardiograma_estruturado: Any = _ANEXOS_UNSET,
) -> Optional[str]:
    anexos_data = _carregar_anexos_dict(anexos_raw)

    if pressao_arterial is not _ANEXOS_UNSET:
        if pressao_arterial:
            anexos_data["pressao_arterial"] = pressao_arterial
        else:
            anexos_data.pop("pressao_arterial", None)

    if ultrassonografia_abdominal is not _ANEXOS_UNSET:
        if ultrassonografia_abdominal:
            anexos_data["ultrassonografia_abdominal"] = ultrassonografia_abdominal
        else:
            anexos_data.pop("ultrassonografia_abdominal", None)

    if ecocardiograma_cabecalho is not _ANEXOS_UNSET:
        if ecocardiograma_cabecalho:
            anexos_data["ecocardiograma_cabecalho"] = ecocardiograma_cabecalho
        else:
            anexos_data.pop("ecocardiograma_cabecalho", None)

    if ecocardiograma_estruturado is not _ANEXOS_UNSET:
        if ecocardiograma_estruturado:
            anexos_data["ecocardiograma_estruturado"] = ecocardiograma_estruturado
        else:
            anexos_data.pop("ecocardiograma_estruturado", None)

    if not anexos_data:
        return None
    return json.dumps(anexos_data, ensure_ascii=False)


def _resolver_ou_criar_paciente(paciente: Dict[str, Any], db: Session) -> int:
    from app.models.paciente import Paciente
    from app.models.tutor import Tutor

    from app.services.tutor_identidade_service import exigir_tutor_utilizavel

    try:
        raw_tutor_id = paciente.get("tutor_id")
        tutor_id = int(raw_tutor_id) if raw_tutor_id not in (None, "") else None
    except (TypeError, ValueError):
        raise HTTPException(422, "ID do tutor invalido.")
    if tutor_id is not None and tutor_id <= 0:
        raise HTTPException(422, "ID do tutor invalido.")
    paciente_existente_por_id = None
    if paciente.get("id") not in (None, ""):
        try:
            paciente_existente_por_id = db.get(Paciente, int(paciente["id"]))
        except (TypeError, ValueError):
            raise HTTPException(422, "ID do paciente invalido.")
        if not paciente_existente_por_id:
            raise HTTPException(404, "Paciente informado nao encontrado.")
        if tutor_id and tutor_id != paciente_existente_por_id.tutor_id:
            raise HTTPException(409, "Tutor diferente do paciente selecionado. Corrija o vinculo no cadastro do paciente.")
        tutor_id = paciente_existente_por_id.tutor_id

    if tutor_id:
        tutor_id = exigir_tutor_utilizavel(db, tutor_id).id
    elif (paciente.get("tutor") or "").strip():
        # Um nome digitado nao e uma selecao de identidade, mesmo se unico.
        tutor = Tutor(
            nome=paciente["tutor"].strip(),
            nome_key=_gerar_nome_key(paciente["tutor"]),
            telefone=paciente.get("telefone", ""),
            identificacao_pendente=True,
            origem_cadastro="Cadastro pelo laudo",
            ativo=1,
            created_at=_legacy_now_dt(),
        )
        db.add(tutor)
        db.flush()
        tutor_id = tutor.id

    def _atualizar_paciente_existente_sem_limpar_campos(db_paciente: Any) -> None:
        houve_alteracao = False

        nome_payload = (paciente.get("nome") or "").strip()
        if nome_payload and nome_payload != (db_paciente.nome or ""):
            db_paciente.nome = nome_payload
            db_paciente.nome_key = _gerar_nome_key(nome_payload)
            houve_alteracao = True

        especie_payload = (paciente.get("especie") or "").strip()
        if especie_payload and especie_payload != (db_paciente.especie or ""):
            db_paciente.especie = especie_payload
            houve_alteracao = True

        raca_payload = (paciente.get("raca") or "").strip()
        if raca_payload and raca_payload != (db_paciente.raca or ""):
            db_paciente.raca = raca_payload
            houve_alteracao = True

        sexo_payload = normalizar_sexo_paciente(paciente.get("sexo"))
        if sexo_payload and sexo_payload != (db_paciente.sexo or ""):
            db_paciente.sexo = sexo_payload
            houve_alteracao = True

        peso_payload = _to_float_or_none(paciente.get("peso"))
        if peso_payload is not None:
            peso_atual = _to_float_or_none(db_paciente.peso_kg)
            if peso_atual is None or abs(peso_atual - peso_payload) > 0.000001:
                db_paciente.peso_kg = peso_payload
                houve_alteracao = True

        if tutor_id is not None and tutor_id != db_paciente.tutor_id:
            db_paciente.tutor_id = tutor_id
            houve_alteracao = True

        for key, value in alteracoes_idade(db_paciente, paciente,
                data_referencia=paciente.get("data_exame") or paciente.get("data")).items():
            setattr(db_paciente, key, value)
            houve_alteracao = True

        if db_paciente.ativo != 1:
            db_paciente.ativo = 1
            houve_alteracao = True

        if houve_alteracao:
            db_paciente.updated_at = _legacy_now_dt()

    paciente_id = paciente.get("id")
    if paciente_id not in (None, ""):
        try:
            paciente_id = int(paciente_id)
        except (TypeError, ValueError):
            raise HTTPException(status_code=422, detail="ID do paciente invalido.")

        paciente_existente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
        if not paciente_existente:
            raise HTTPException(status_code=404, detail="Paciente informado nao encontrado.")

        if paciente_existente.mesclado_em_id:
            raise HTTPException(409, f"Paciente mesclado. Selecione o cadastro principal #{paciente_existente.mesclado_em_id}.")
        _atualizar_paciente_existente_sem_limpar_campos(paciente_existente)
        return paciente_existente.id

    paciente_nome_input = (paciente.get("nome") or "").strip()
    if not paciente_nome_input:
        raise HTTPException(status_code=422, detail="Nome do paciente e obrigatorio para salvar o laudo.")

    if tutor_id is None:
        raise HTTPException(
            status_code=422,
            detail="Informe o tutor do paciente antes de salvar o laudo.",
        )

    paciente_nome = paciente_nome_input or "Paciente sem nome"
    paciente_nome_key = _gerar_nome_key(paciente_nome)
    paciente_especie = (paciente.get("especie") or "Canina").strip() or "Canina"

    paciente_query = db.query(Paciente).filter(Paciente.nome_key == paciente_nome_key, Paciente.mesclado_em_id.is_(None))
    if tutor_id is None:
        paciente_query = paciente_query.filter(Paciente.tutor_id.is_(None))
    else:
        paciente_query = paciente_query.filter(Paciente.tutor_id == tutor_id)
    paciente_query = paciente_query.filter(Paciente.especie.ilike(paciente_especie))

    paciente_existente = paciente_query.order_by(Paciente.id.desc()).first()
    if paciente_existente:
        _atualizar_paciente_existente_sem_limpar_campos(paciente_existente)
        return paciente_existente.id

    novo_paciente = Paciente(
        nome=paciente_nome,
        nome_key=paciente_nome_key,
        especie=paciente_especie,
        raca=paciente.get("raca", ""),
        sexo=normalizar_sexo_paciente(paciente.get("sexo", "")),
        peso_kg=_to_float_or_none(paciente.get("peso")),
        tutor_id=tutor_id,
        observacoes=None,
        ativo=1,
        created_at=_legacy_now_dt(),
    )
    for key, value in alteracoes_idade(novo_paciente, paciente,
            data_referencia=paciente.get("data_exame") or paciente.get("data")).items():
        setattr(novo_paciente, key, value)
    db.add(novo_paciente)
    try:
        db.commit()
        db.refresh(novo_paciente)
        return novo_paciente.id
    except IntegrityError:
        db.rollback()
        paciente_query = db.query(Paciente).filter(Paciente.nome_key == paciente_nome_key, Paciente.mesclado_em_id.is_(None))
        if tutor_id is None:
            paciente_query = paciente_query.filter(Paciente.tutor_id.is_(None))
        else:
            paciente_query = paciente_query.filter(Paciente.tutor_id == tutor_id)
        paciente_query = paciente_query.filter(Paciente.especie.ilike(paciente_especie))
        paciente_existente = paciente_query.order_by(Paciente.id.desc()).first()
        if not paciente_existente:
            raise
        return paciente_existente.id


def _naive_datetime(valor):
    if valor is None:
        return None
    return valor.replace(tzinfo=None) if valor.tzinfo else valor
