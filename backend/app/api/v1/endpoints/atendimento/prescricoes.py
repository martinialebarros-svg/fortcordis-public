"""Itens de receita, sincronização, histórico de ajustes, emissão e receitas complementares."""

from collections import defaultdict
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import (
    AtendimentoClinico,
    Medicamento,
    PrescricaoClinica,
    PrescricaoItem,
    PrescricaoItemAjuste,
)
from app.models.paciente import Paciente
from app.models.user import User
from app.schemas.atendimento import (
    PrescricaoComplementarPayload,
    PrescricaoPayload,
    PrescricaoSyncPayload,
)
from app.services.medication_automation import analyze_prescription_items

from . import adendos, datas
from . import medicamentos as banco_medicamentos
from .datas import ATENDIMENTO_LOCAL_TZ


def _resolver_peso_referencia(
    atendimento: Optional[AtendimentoClinico],
    paciente: Optional[Paciente],
) -> Optional[float]:
    if atendimento and atendimento.peso is not None:
        return float(atendimento.peso)
    if paciente and paciente.peso_kg is not None:
        return float(paciente.peso_kg)
    return None


def _registrar_ajuste_prescricao(
    db: Session,
    *,
    item: PrescricaoItem,
    atendimento_id: int,
    campo: str,
    valor_anterior: Any,
    valor_novo: Any,
    current_user: User,
    motivo: str = "Atualizacao manual da prescricao",
) -> None:
    anterior = "" if valor_anterior is None else str(valor_anterior).strip()
    novo = "" if valor_novo is None else str(valor_novo).strip()
    if anterior == novo:
        return

    db.add(
        PrescricaoItemAjuste(
            prescricao_item_id=item.id,
            atendimento_id=atendimento_id,
            campo=campo,
            valor_anterior=anterior,
            valor_novo=novo,
            motivo=motivo,
            responsavel_id=current_user.id,
            responsavel_nome=current_user.nome,
        )
    )


def _map_ajustes_por_item(
    db: Session,
    item_ids: List[int],
) -> Dict[int, List[dict]]:
    if not item_ids:
        return {}

    ajustes = (
        db.query(PrescricaoItemAjuste)
        .filter(PrescricaoItemAjuste.prescricao_item_id.in_(item_ids))
        .order_by(PrescricaoItemAjuste.created_at.desc(), PrescricaoItemAjuste.id.desc())
        .all()
    )
    grouped: Dict[int, List[dict]] = defaultdict(list)
    for ajuste in ajustes:
        grouped[ajuste.prescricao_item_id].append(
            {
                "id": ajuste.id,
                "campo": ajuste.campo,
                "valor_anterior": ajuste.valor_anterior or "",
                "valor_novo": ajuste.valor_novo or "",
                "motivo": ajuste.motivo or "",
                "responsavel_id": ajuste.responsavel_id,
                "responsavel_nome": ajuste.responsavel_nome or "",
                "created_at": datas._to_iso(ajuste.created_at),
            }
        )
    return grouped


def _map_prescricao_item(item: PrescricaoItem) -> dict:
    return {
        "id": item.id,
        "medicamento_id": item.medicamento_id,
        "medicamento_nome": item.medicamento_nome,
        "apresentacao_selecionada": item.apresentacao_selecionada or "",
        "dose": item.dose or "",
        "frequencia": item.frequencia or "",
        "duracao": item.duracao or "",
        "via": item.via or "",
        "posologia_texto": item.posologia_texto,
        "instrucoes": item.instrucoes or "",
        "ordem": item.ordem or 0,
        "dose_mg_kg": item.dose_mg_kg or "",
        "peso_referencia_kg": item.peso_referencia_kg or "",
        "unidade_dose_calculo": item.unidade_dose_calculo or "",
        "concentracao_personalizada": item.concentracao_personalizada or "",
        **({"preset_aplicacao_id": item.preset_aplicacao_id} if getattr(item, "preset_aplicacao_id", None) else {}),
    }


def _obter_nome_medicamento(
    medicamento_id: Optional[int],
    medicamento_nome: Optional[str],
    medicamentos_por_id: Dict[int, "Medicamento"],
) -> str:
    nome_limpo = (medicamento_nome or "").strip()
    if nome_limpo:
        return nome_limpo
    if medicamento_id:
        medicamento = medicamentos_por_id.get(medicamento_id)
        if medicamento:
            return medicamento.nome
    raise HTTPException(status_code=422, detail="Informe o nome do medicamento.")


def _sequencia_prescricao(prescricao: PrescricaoClinica) -> int:
    return int(getattr(prescricao, "sequencia", 1) or 1)


def _proxima_sequencia_prescricao(db: Session, atendimento_id: int) -> int:
    maior = (
        db.query(func.max(PrescricaoClinica.sequencia))
        .filter(PrescricaoClinica.atendimento_id == atendimento_id)
        .scalar()
    )
    return int(maior or 0) + 1


def _buscar_prescricao_principal(db: Session, atendimento_id: int) -> Optional[PrescricaoClinica]:
    """Receita do dia da consulta (`sequencia = 1`).

    A ordenacao por sequencia (e nao por id) mantem o alvo estavel depois que
    o atendimento passa a ter receitas complementares, e o fallback pela menor
    sequencia cobre bases anteriores a migracao 20260910_83."""
    return (
        db.query(PrescricaoClinica)
        .filter(PrescricaoClinica.atendimento_id == atendimento_id)
        .order_by(PrescricaoClinica.sequencia.asc(), PrescricaoClinica.id.asc())
        .first()
    )


def _carregar_prescricao_do_atendimento(
    db: Session,
    *,
    atendimento_id: int,
    prescricao_id: int,
) -> PrescricaoClinica:
    prescricao = (
        db.query(PrescricaoClinica)
        .filter(
            PrescricaoClinica.id == prescricao_id,
            PrescricaoClinica.atendimento_id == atendimento_id,
        )
        .first()
    )
    if not prescricao:
        raise HTTPException(status_code=404, detail="Receita nao encontrada para este atendimento.")
    return prescricao


def _snapshot_prescricao(db: Session, prescricao: Optional[PrescricaoClinica], *, reler: bool = False) -> dict:
    if prescricao is None:
        return {"orientacoes_gerais": "", "retorno_dias": None, "itens": []}
    if reler:
        db.refresh(prescricao)
    itens = (db.query(PrescricaoItem).filter(PrescricaoItem.prescricao_id == prescricao.id)
             .populate_existing().order_by(PrescricaoItem.ordem.asc(), PrescricaoItem.id.asc()).all())
    return {
        "orientacoes_gerais": prescricao.orientacoes_gerais or "",
        "retorno_dias": prescricao.retorno_dias,
        "itens": [_map_prescricao_item(item) for item in itens],
    }


def _auditar_edicao_prescricao(
    db: Session, *, current_user: User, atendimento: AtendimentoClinico,
    prescricao: PrescricaoClinica, antes: dict, request: Optional[Request] = None,
) -> None:
    db.flush()
    depois = _snapshot_prescricao(db, prescricao)
    alteracoes = {campo: {"antes": antes[campo], "depois": depois[campo]}
                  for campo in antes if antes[campo] != depois[campo]}
    if not alteracoes:
        return
    atendimento_api.registrar_auditoria(
        db=db, current_user=current_user, modulo="atendimento", entidade="prescricao_clinica",
        entidade_id=prescricao.id,
        acao="EDITAR_RECEITA_EMITIDA" if prescricao.emitida_em else "PRESCRICAO_ATUALIZADA",
        descricao=f"Receita {_sequencia_prescricao(prescricao)} do atendimento #{atendimento.id} atualizada.",
        detalhes={"atendimento_id": atendimento.id, "prescricao_id": prescricao.id,
                  "sequencia": _sequencia_prescricao(prescricao),
                  "emitida_em": datas._to_operational_iso(prescricao.emitida_em),
                  "alteracoes": alteracoes},
        request=request,
    )


def _marcar_receita_emitida(db: Session, prescricao: PrescricaoClinica) -> None:
    """Primeira geracao do PDF congela a receita como documento entregue."""
    if prescricao.emitida_em:
        return
    prescricao.emitida_em = datetime.now(ATENDIMENTO_LOCAL_TZ)
    db.commit()


def _sync_prescricao(
    db: Session,
    atendimento: AtendimentoClinico,
    prescricao_payload: Optional[PrescricaoPayload],
    current_user: User,
    *,
    prescricao: Optional[PrescricaoClinica] = None,
) -> Optional[PrescricaoClinica]:
    """Sincroniza uma receita do atendimento.

    Sem `prescricao`, o alvo e a receita do dia da consulta (`sequencia = 1`),
    que e o que o `PUT /atendimentos/{id}` continua editando. As receitas
    complementares passam o alvo explicitamente."""
    if prescricao_payload is None:
        if prescricao is not None:
            return prescricao
        return _buscar_prescricao_principal(db, atendimento.id)

    if prescricao is None:
        prescricao = _buscar_prescricao_principal(db, atendimento.id)
    if prescricao is None:
        prescricao = PrescricaoClinica(atendimento_id=atendimento.id, sequencia=1)
        db.add(prescricao)
        db.flush()

    prescricao.orientacoes_gerais = prescricao_payload.orientacoes_gerais or ""
    prescricao.retorno_dias = prescricao_payload.retorno_dias
    prescricao.updated_at = datetime.now()

    itens_existentes = {
        item.id: item
        for item in db.query(PrescricaoItem).filter(PrescricaoItem.prescricao_id == prescricao.id).all()
    }
    itens_recebidos_ids: set[int] = set()

    # Uma query para todos os medicamentos referenciados sem nome no payload,
    # em vez de uma por item de prescricao (mesmo motivo do batching de
    # catalogo/painel em _sync_exames).
    medicamento_ids_sem_nome = {
        item_payload.medicamento_id
        for item_payload in prescricao_payload.itens
        if item_payload.medicamento_id and not (item_payload.medicamento_nome or "").strip()
    }
    medicamentos_por_id = (
        {m.id: m for m in db.query(Medicamento).filter(Medicamento.id.in_(medicamento_ids_sem_nome)).all()}
        if medicamento_ids_sem_nome
        else {}
    )

    for index, item_payload in enumerate(prescricao_payload.itens):
        item = None
        if item_payload.id and item_payload.id in itens_existentes:
            item = itens_existentes[item_payload.id]
            itens_recebidos_ids.add(item_payload.id)

        if item is None:
            item = PrescricaoItem(prescricao_id=prescricao.id)
            db.add(item)

        previous_values = {
            "medicamento_nome": item.medicamento_nome,
            "apresentacao_selecionada": item.apresentacao_selecionada,
            "dose": item.dose,
            "frequencia": item.frequencia,
            "duracao": item.duracao,
            "via": item.via,
            "posologia_texto": item.posologia_texto,
            "instrucoes": item.instrucoes,
            "dose_mg_kg": item.dose_mg_kg,
            "peso_referencia_kg": item.peso_referencia_kg,
            "unidade_dose_calculo": item.unidade_dose_calculo,
            "concentracao_personalizada": item.concentracao_personalizada,
        }
        item.prescricao_id = prescricao.id
        item.medicamento_id = item_payload.medicamento_id
        item.medicamento_nome = _obter_nome_medicamento(
            item_payload.medicamento_id,
            item_payload.medicamento_nome,
            medicamentos_por_id,
        )
        item.apresentacao_selecionada = item_payload.apresentacao_selecionada or ""
        item.dose = item_payload.dose or ""
        item.frequencia = item_payload.frequencia or ""
        item.duracao = item_payload.duracao or ""
        item.via = item_payload.via or ""
        if "posologia_texto" in item_payload.model_fields_set:
            item.posologia_texto = item_payload.posologia_texto
        item.instrucoes = item_payload.instrucoes or ""
        item.ordem = item_payload.ordem if item_payload.ordem is not None else index
        item.dose_mg_kg = item_payload.dose_mg_kg or ""
        item.peso_referencia_kg = item_payload.peso_referencia_kg or ""
        item.unidade_dose_calculo = item_payload.unidade_dose_calculo or ""
        item.concentracao_personalizada = item_payload.concentracao_personalizada or ""
        item.updated_at = datetime.now()

        if item_payload.id and item.id:
            for field_name, previous in previous_values.items():
                _registrar_ajuste_prescricao(
                    db,
                    item=item,
                    atendimento_id=atendimento.id,
                    campo=field_name,
                    valor_anterior=previous,
                    valor_novo=getattr(item, field_name),
                    current_user=current_user,
                )

    for item_id, item in itens_existentes.items():
        if item_id not in itens_recebidos_ids:
            db.delete(item)

    return prescricao


def _montar_prescricao_dict(
    db: Session,
    prescricao: PrescricaoClinica,
    itens_dict: List[dict],
    *,
    peso_referencia: Any,
    medicamentos_map: Optional[Dict[int, dict]] = None,
) -> dict:
    if medicamentos_map is None:
        medicamentos_ids = [
            item.get("medicamento_id") for item in itens_dict if item.get("medicamento_id")
        ]
        medicamentos = (
            db.query(Medicamento).filter(Medicamento.id.in_(medicamentos_ids)).all()
            if medicamentos_ids
            else []
        )
        medicamentos_map = {med.id: banco_medicamentos._serialize_medicamento(med) for med in medicamentos}

    apoio_prescricao = analyze_prescription_items(
        peso_kg=peso_referencia,
        medicamentos=medicamentos_map,
        itens=itens_dict,
    )
    return {
        "id": prescricao.id,
        "sequencia": _sequencia_prescricao(prescricao),
        "emitida_em": datas._to_operational_iso(prescricao.emitida_em),
        "adendo_id": getattr(prescricao, "adendo_id", None),
        "orientacoes_gerais": prescricao.orientacoes_gerais or "",
        "retorno_dias": prescricao.retorno_dias,
        "peso_referencia_kg": peso_referencia,
        "itens": itens_dict,
        "apoio_clinico": apoio_prescricao,
        "created_at": datas._to_iso(prescricao.created_at),
        "updated_at": datas._to_iso(prescricao.updated_at),
    }


def _serializar_prescricao(
    db: Session,
    atendimento: AtendimentoClinico,
    prescricao: PrescricaoClinica,
) -> dict:
    itens = (
        db.query(PrescricaoItem)
        .filter(PrescricaoItem.prescricao_id == prescricao.id)
        .order_by(PrescricaoItem.ordem.asc(), PrescricaoItem.id.asc())
        .all()
    )
    historico_por_item = _map_ajustes_por_item(db, [item.id for item in itens if item.id])
    itens_dict = []
    for item in itens:
        mapped_item = _map_prescricao_item(item)
        mapped_item["historico_ajustes"] = historico_por_item.get(item.id, [])
        itens_dict.append(mapped_item)

    paciente = db.query(Paciente).filter(Paciente.id == atendimento.paciente_id).first()
    peso_referencia = _resolver_peso_referencia(atendimento, paciente)
    return _montar_prescricao_dict(
        db,
        prescricao,
        itens_dict,
        peso_referencia=peso_referencia,
    )


def criar_prescricao_complementar(
    atendimento_id: int,
    payload: PrescricaoComplementarPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cria a proxima receita do atendimento, sem tocar nas anteriores."""
    atendimento = (db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id)
                   .with_for_update().first())
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    adendo = adendos._carregar_adendo_do_atendimento(
        db,
        atendimento_id=atendimento.id,
        adendo_id=payload.adendo_id,
    )
    origem = None
    if payload.copiar_de_prescricao_id:
        origem = _carregar_prescricao_do_atendimento(
            db,
            atendimento_id=atendimento.id,
            prescricao_id=int(payload.copiar_de_prescricao_id),
        )

    prescricao = PrescricaoClinica(
        atendimento_id=atendimento.id,
        sequencia=_proxima_sequencia_prescricao(db, atendimento.id),
        adendo_id=adendo.id if adendo else None,
        orientacoes_gerais=(origem.orientacoes_gerais if origem else "") or "",
        retorno_dias=origem.retorno_dias if origem else None,
    )
    db.add(prescricao)
    try:
        if origem:
            db.flush()
            itens_origem = (
                db.query(PrescricaoItem)
                .filter(PrescricaoItem.prescricao_id == origem.id)
                .order_by(PrescricaoItem.ordem.asc(), PrescricaoItem.id.asc())
                .all()
            )
            # Copia como registros novos: a receita de origem nao empresta ids,
            # entao editar a copia nunca alcanca o documento ja emitido.
            for index, item in enumerate(itens_origem):
                db.add(
                    PrescricaoItem(
                        prescricao_id=prescricao.id,
                        medicamento_id=item.medicamento_id,
                        medicamento_nome=item.medicamento_nome,
                        apresentacao_selecionada=item.apresentacao_selecionada,
                        dose=item.dose,
                        frequencia=item.frequencia,
                        duracao=item.duracao,
                        via=item.via,
                        posologia_texto=item.posologia_texto,
                        instrucoes=item.instrucoes,
                        ordem=index,
                        dose_mg_kg=item.dose_mg_kg,
                        peso_referencia_kg=item.peso_referencia_kg,
                        unidade_dose_calculo=item.unidade_dose_calculo,
                        concentracao_personalizada=item.concentracao_personalizada,
                    )
                )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Outra receita foi criada para este atendimento ao mesmo tempo. Recarregue e tente de novo.",
        ) from exc

    db.refresh(prescricao)

    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="prescricao_clinica",
        entidade_id=prescricao.id,
        acao="CRIAR_RECEITA_COMPLEMENTAR",
        descricao=(
            f"Receita {_sequencia_prescricao(prescricao)} criada no atendimento "
            f"#{atendimento.id}"
            + (f", copiada da receita #{origem.id}." if origem else ".")
        ),
        detalhes={
            "atendimento_id": atendimento.id,
            "prescricao_id": prescricao.id,
            "sequencia": _sequencia_prescricao(prescricao),
            "adendo_id": adendo.id if adendo else None,
            "copiada_de": origem.id if origem else None,
        },
        request=request,
    )

    return {"prescricao": _serializar_prescricao(db, atendimento, prescricao)}


def atualizar_prescricao(
    atendimento_id: int,
    prescricao_id: int,
    payload: PrescricaoSyncPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    atendimento = (db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id)
                   .populate_existing().with_for_update().first())
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    prescricao = _carregar_prescricao_do_atendimento(
        db,
        atendimento_id=atendimento.id,
        prescricao_id=prescricao_id,
    )

    antes = _snapshot_prescricao(db, prescricao, reler=True)
    try:
        atendimento_api._sync_prescricao(db, atendimento, payload, current_user, prescricao=prescricao)
        _auditar_edicao_prescricao(
            db, current_user=current_user, atendimento=atendimento,
            prescricao=prescricao, antes=antes, request=request,
        )
        db.commit()
    except Exception:
        db.rollback()
        raise
    db.refresh(prescricao)

    return {"prescricao": _serializar_prescricao(db, atendimento, prescricao)}
