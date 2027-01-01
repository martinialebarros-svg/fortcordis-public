"""API da biblioteca clínica, sob as permissões do Atendimento."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_any_papel, require_papel
from app.db.database import get_db
from app.models.atendimento_clinico import Medicamento
from app.models.preset_clinico import (
    MedicamentoPresetConfiguracao, PresetClinico, PresetClinicoAplicacao, PresetClinicoFavorito, PresetClinicoVersao,
)
from app.models.user import User
from app.schemas.preset_clinico import AplicarPreset, DefinicaoPreset, RevisarAplicacao, SalvarPreset, TransicaoPreset
from app.services.atendimento import preset_clinico_aplicacao as aplicacao
from app.services.atendimento import preset_clinico_biblioteca as biblioteca
from app.services.atendimento.preset_clinico_calculo import ConfigMedicamento
from app.services.medication_automation import _normalize_token

router = APIRouter(prefix="/api/v1/atendimentos/presets-clinicos", tags=["presets clínicos"])
admin = require_papel("admin")
veterinario = require_any_papel("admin", "veterinario")


@router.get("")
def listar(
    administrar: bool = False,
    busca: str = Query("", max_length=180),
    especie: str = Query("", max_length=180),
    categoria: str = Query("", max_length=180),
    indicacao: str = Query("", max_length=180),
    favoritos: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    pode_administrar = user.tem_papel("admin")
    if administrar and not pode_administrar:
        raise HTTPException(403, "A administração de presets requer papel de administrador.")
    numero = PresetClinico.revisao if administrar else PresetClinico.versao_ativa
    consulta = db.query(PresetClinico, PresetClinicoVersao, PresetClinicoFavorito.preset_id).join(
        PresetClinicoVersao,
        and_(PresetClinicoVersao.preset_id == PresetClinico.id, PresetClinicoVersao.numero == numero),
    ).outerjoin(
        PresetClinicoFavorito,
        and_(PresetClinicoFavorito.preset_id == PresetClinico.id, PresetClinicoFavorito.usuario_id == user.id),
    )
    resposta = []
    for preset, versao, favorito in consulta:
        d = versao.definicao
        if favoritos and favorito is None:
            continue
        if especie and biblioteca.especie_chave(especie) != biblioteca.especie_chave(d["especie"]):
            continue
        if categoria and _normalize_token(categoria) != _normalize_token(d["categoria"]):
            continue
        if _normalize_token(indicacao) not in _normalize_token(d["indicacao"]):
            continue
        busca_em = " ".join([d["nome"], d["indicacao"], d["categoria"], d.get("subcategoria", ""), *d.get("tags", [])])
        if _normalize_token(busca) not in _normalize_token(busca_em):
            continue
        resposta.append({
            **biblioteca.versao_json(versao), "favorito": favorito is not None,
            "versao_ativa": preset.versao_ativa,
        })
    resposta.sort(key=lambda item: _normalize_token(item["definicao"]["nome"]))
    return {"itens": resposta, "pode_administrar": pode_administrar}


@router.post("", status_code=201)
def criar(payload: SalvarPreset, db: Session = Depends(get_db), user: User = Depends(admin)):
    biblioteca.validar_referencias(db, payload.definicao)
    return biblioteca.gravar(db, definicao=payload.definicao, status="rascunho", usuario=user)


@router.put("/modelos/{id}")
def editar(id: int, payload: SalvarPreset, db: Session = Depends(get_db), user: User = Depends(admin)):
    preset = biblioteca.obter_preset(db, id)
    biblioteca.validar_referencias(db, payload.definicao)
    return biblioteca.gravar(
        db, definicao=payload.definicao, status="rascunho", usuario=user, preset=preset, base=payload.revisao,
    )


@router.get("/modelos/{id}/historico")
def historico(id: int, db: Session = Depends(get_db), user: User = Depends(admin)):
    biblioteca.obter_preset(db, id)
    versoes = db.query(PresetClinicoVersao).filter_by(preset_id=id).order_by(PresetClinicoVersao.numero.desc())
    return [biblioteca.versao_json(versao) for versao in versoes]


@router.post("/modelos/{id}/{acao}")
def transicao(
    id: int, acao: str, payload: TransicaoPreset,
    db: Session = Depends(get_db), user: User = Depends(admin),
):
    preset = biblioteca.obter_preset(db, id)
    ultima = biblioteca.obter_versao(db, id, preset.revisao)
    if ultima.numero != payload.revisao:
        raise HTTPException(409, "O preset foi atualizado. Reabra a edição.")
    base = DefinicaoPreset.model_validate({k: v for k, v in ultima.definicao.items() if k != "medicamentos"})
    if acao == "duplicar":
        base.nome = f"{base.nome[:228]} (cópia)"
        return biblioteca.gravar(db, definicao=base, status="rascunho", usuario=user)
    if acao == "publicar":
        if ultima.status == "ativo":
            raise HTTPException(409, "A versão já está publicada.")
        publicavel = biblioteca.snapshot_publicado(db, base)
        return biblioteca.gravar(db, definicao=publicavel, status="ativo", usuario=user, preset=preset, base=ultima.numero)
    if acao == "desativar":
        return biblioteca.gravar(db, definicao=base, status="inativo", usuario=user, preset=preset, base=ultima.numero)
    raise HTTPException(404, "Ação desconhecida.")


@router.put("/modelos/{id}/favorito")
def favorito(id: int, marcado: bool, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    preset = biblioteca.obter_preset(db, id)
    if preset.versao_ativa is None and marcado:
        raise HTTPException(409, "O preset precisa estar ativo.")
    registro = db.get(PresetClinicoFavorito, (id, user.id))
    if marcado and registro is None:
        db.add(PresetClinicoFavorito(preset_id=id, usuario_id=user.id))
    if not marcado and registro is not None:
        db.delete(registro)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if not marcado or db.get(PresetClinicoFavorito, (id, user.id)) is None:
            raise
    return {"favorito": marcado}


@router.get("/medicamentos/{id}")
def ler_config(id: int, db: Session = Depends(get_db), user: User = Depends(veterinario)):
    if not db.get(Medicamento, id):
        raise HTTPException(404, "Medicamento não encontrado.")
    registro = db.get(MedicamentoPresetConfiguracao, id)
    return ConfigMedicamento.model_validate(registro.definicao) if registro else ConfigMedicamento()


@router.put("/medicamentos/{id}")
def salvar_config(id: int, payload: ConfigMedicamento, db: Session = Depends(get_db), user: User = Depends(admin)):
    med = db.query(Medicamento).filter_by(id=id, ativo=1).with_for_update().first()
    if not med:
        raise HTTPException(404, "Medicamento ativo não encontrado.")
    db.merge(MedicamentoPresetConfiguracao(medicamento_id=id, definicao=payload.model_dump(mode="json")))
    db.commit()
    return payload


@router.get("/atendimento/{id}/contexto")
def consultar_contexto(id: int, db: Session = Depends(get_db), user: User = Depends(veterinario)):
    return aplicacao.contexto(db, aplicacao.carregar_atendimento(db, id))


@router.post("/atendimento/{id}/revisar")
def revisar(id: int, payload: RevisarAplicacao, db: Session = Depends(get_db), user: User = Depends(veterinario)):
    atendimento = aplicacao.carregar_atendimento(db, id)
    return aplicacao.revisar(db, atendimento, payload)


@router.post("/atendimento/{id}/aplicar")
def aplicar(id: int, payload: AplicarPreset, db: Session = Depends(get_db), user: User = Depends(veterinario)):
    atendimento = aplicacao.carregar_atendimento(db, id, lock=True)
    revisao_id = str(payload.revisao_id)
    anterior = db.query(PresetClinicoAplicacao).filter_by(atendimento_id=id, revisao_id=revisao_id).first()
    if anterior:
        if anterior.veterinario_id != user.id or anterior.dados["revisao"] != payload.revisao:
            raise HTTPException(409, "Identificador de revisão já utilizado.")
        return {"aplicacao_id": anterior.id}

    revisado = aplicacao.revisar(db, atendimento, payload, lock=True)
    if revisado["revisao"] != payload.revisao:
        raise HTTPException(409, "Recalcule e revise a prévia atual antes de aplicar.")
    if revisado["pendencias"] or (revisado["alertas"] and not payload.revisar_alertas):
        raise HTTPException(422, "Resolva as pendências e confirme os avisos clínicos.")
    registro = PresetClinicoAplicacao(
        atendimento_id=id, revisao_id=revisao_id, veterinario_id=user.id,
        veterinario_nome=user.nome,
        dados={**revisado, "confirmacoes": {
            "peso": payload.peso_confirmado, "especie": payload.especie_confirmada, "alertas": payload.revisar_alertas,
        }},
    )
    try:
        db.add(registro)
        db.flush()
        vinculados = aplicacao.inserir_rascunho(db, atendimento, revisado, user, registro.id)
        registro.dados = {**registro.dados, "prescricao_itens_vinculados": vinculados}
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "O atendimento foi atualizado. Revise novamente antes de aplicar.") from exc
    return {"aplicacao_id": registro.id}
