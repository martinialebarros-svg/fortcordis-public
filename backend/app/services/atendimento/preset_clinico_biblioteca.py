"""Persistência, publicação e composição de definições de presets."""
from fastapi import HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models.atendimento_clinico import Medicamento
from app.models.catalogo_exame import CatalogoExame
from app.models.preset_clinico import MedicamentoPresetConfiguracao, PresetClinico, PresetClinicoVersao
from app.models.user import User
from app.schemas.preset_clinico import DefinicaoPreset, VersaoPublicada
from app.services.atendimento.preset_clinico_calculo import ConfigMedicamento
from app.services.medication_automation import _normalize_token


def especie_chave(value: str | None) -> str:
    token = _normalize_token(value)
    if token in {"canino", "canina", "cachorro", "cao", "cachorra"}:
        return "canina"
    if token in {"felino", "felina", "gato", "gata"}:
        return "felina"
    return token


def obter_preset(db: Session, preset_id: int) -> PresetClinico:
    preset = db.get(PresetClinico, preset_id)
    if preset is None:
        raise HTTPException(404, "Preset clínico não encontrado.")
    return preset


def obter_versao(db: Session, preset_id: int, numero: int) -> PresetClinicoVersao:
    versao = db.get(PresetClinicoVersao, (preset_id, numero))
    if versao is None:
        raise HTTPException(404, "Versão do preset não encontrada.")
    return versao


def versao_json(versao: PresetClinicoVersao) -> dict:
    return {
        "id": versao.preset_id,
        "versao": versao.numero,
        "status": versao.status,
        "autor": versao.autor_nome,
        "criado_em": versao.criado_em,
        "definicao": versao.definicao,
    }


def validar_referencias(db: Session, definicao: DefinicaoPreset) -> None:
    medicamentos = {item.medicamento_id for item in definicao.itens if item.medicamento_id}
    exames = {item.catalogo_exame_id for item in definicao.itens if item.catalogo_exame_id}
    ativos = {m.id for m in db.query(Medicamento).filter(Medicamento.id.in_(medicamentos), Medicamento.ativo == 1)}
    if ativos != medicamentos:
        raise HTTPException(422, "Há medicamentos ausentes ou inativos no catálogo.")
    if any(not (exame := db.get(CatalogoExame, id)) or not exame.ativo for id in exames):
        raise HTTPException(422, "Há exames ausentes ou inativos no catálogo.")
    for origem in definicao.fontes_incorporadas:
        versao = obter_versao(db, origem.id, origem.versao)
        if versao.status != "ativo" or especie_chave(versao.definicao["especie"]) != especie_chave(definicao.especie):
            raise HTTPException(422, "A composição requer versões publicadas para a mesma espécie.")


def snapshot_publicado(db: Session, definicao: DefinicaoPreset) -> VersaoPublicada:
    if not definicao.itens or not definicao.fonte:
        raise HTTPException(422, "Para publicar, informe a fonte e ao menos um item.")
    validar_referencias(db, definicao)
    medicamentos = {}
    for item in definicao.itens:
        if not item.medicamento_id:
            continue
        config = db.get(MedicamentoPresetConfiguracao, item.medicamento_id)
        definicao_med = ConfigMedicamento.model_validate(config.definicao) if config else ConfigMedicamento()
        nomes = {apresentacao.nome for apresentacao in definicao_med.apresentacoes}
        referencias = {faixa.apresentacao for faixa in item.posologia.faixas if faixa.apresentacao}
        if item.exige_faixas and (
            not item.posologia.faixas or any(not faixa.apresentacao for faixa in item.posologia.faixas)
        ):
            raise HTTPException(422, f"{item.nome}: cadastre a tabela por peso e vincule as apresentações confirmadas.")
        if item.apresentacao:
            referencias.add(item.apresentacao)
        if not referencias <= nomes:
            raise HTTPException(422, f"{item.nome}: apresentação ausente do catálogo.")
        medicamentos[item.medicamento_id] = definicao_med
    return VersaoPublicada(**definicao.model_dump(), medicamentos=medicamentos)


def gravar(
    db: Session,
    *,
    definicao: DefinicaoPreset,
    status: str,
    usuario: User,
    preset: PresetClinico | None = None,
    base: int = 0,
) -> dict:
    numero = base + 1
    if preset is None:
        preset = PresetClinico(revisao=numero)
        db.add(preset)
        db.flush()
    else:
        valores = {"revisao": numero}
        if status != "rascunho":
            valores["versao_ativa"] = numero if status == "ativo" else None
        alteracao = db.execute(
            update(PresetClinico)
            .where(PresetClinico.id == preset.id, PresetClinico.revisao == base)
            .values(**valores)
        )
        if alteracao.rowcount != 1:
            raise HTTPException(409, "O preset foi atualizado. Reabra a edição.")
    versao = PresetClinicoVersao(
        preset_id=preset.id,
        numero=numero,
        status=status,
        definicao=definicao.model_dump(mode="json"),
        autor_id=usuario.id,
        autor_nome=usuario.nome,
    )
    db.add(versao)
    db.commit()
    db.refresh(versao)
    return versao_json(versao)
