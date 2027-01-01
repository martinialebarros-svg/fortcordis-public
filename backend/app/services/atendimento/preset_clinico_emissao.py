"""Invalidação da revisão quando uma receita ainda em rascunho muda."""
from decimal import Decimal

from fastapi import HTTPException

from app.models.preset_clinico import PresetClinicoAplicacao

CAMPOS_REVISADOS = (
    "medicamento_id", "medicamento_nome", "apresentacao_selecionada", "dose",
    "frequencia", "duracao", "via", "posologia_texto", "instrucoes",
)


def snapshot_item(item) -> dict:
    return {
        campo: getattr(item, campo) if campo == "medicamento_id" else getattr(item, campo) or ""
        for campo in CAMPOS_REVISADOS
    }


def exigir_revisao_atual(db, atendimento, prescricao, itens) -> None:
    if prescricao.emitida_em:
        return
    vinculados = [item for item in itens if item.preset_aplicacao_id is not None]
    if not vinculados:
        return
    ids = {item.preset_aplicacao_id for item in vinculados}
    aplicacoes = {
        aplicacao.id: aplicacao for aplicacao in db.query(PresetClinicoAplicacao)
        .filter(PresetClinicoAplicacao.atendimento_id == atendimento.id, PresetClinicoAplicacao.id.in_(ids))
    }
    peso = Decimal(str(atendimento.peso)) if atendimento.peso is not None else None
    for item in vinculados:
        aplicacao = aplicacoes.get(item.preset_aplicacao_id)
        dados = aplicacao.dados if aplicacao else {}
        esperado = dados.get("contexto", {}).get("peso_kg")
        anterior = dados.get("prescricao_itens_vinculados", {}).get(str(item.id))
        if not (
            esperado and peso is not None and peso.is_finite() and peso == Decimal(esperado)
            and snapshot_item(item) == anterior
        ):
            raise HTTPException(
                409, "Um item de preset mudou após a revisão. Remova o item do rascunho e reaplique o preset para recalcular e revisar.",
            )
