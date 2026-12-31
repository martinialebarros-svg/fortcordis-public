"""Prévia clínica e aplicação de itens ao prontuário existente."""
import hashlib
import json
import re
from datetime import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.api.v1.endpoints.atendimento import conclusao, exames, prescricoes
from app.models.atendimento_clinico import AtendimentoClinico, Medicamento, PrescricaoClinica, PrescricaoItem
from app.models.laudo import Exame
from app.models.paciente import Paciente
from app.models.preset_clinico import MedicamentoPresetConfiguracao, PresetClinico
from app.schemas.atendimento import ExameSolicitacaoPayload, PrescricaoItemPayload, PrescricaoPayload
from app.schemas.preset_clinico import RevisarAplicacao, VersaoPublicada
from app.services.atendimento.preset_clinico_biblioteca import especie_chave, obter_versao
from app.services.atendimento.preset_clinico_calculo import ConfigMedicamento, calcular, decimal_texto
from app.services.atendimento.preset_clinico_emissao import snapshot_item
from app.services.medication_automation import _normalize_token, medication_to_dict


def resumo_hash(value: dict) -> str:
    data = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(data.encode()).hexdigest()


def carregar_atendimento(db: Session, id: int, *, lock: bool = False) -> AtendimentoClinico:
    query = db.query(AtendimentoClinico).filter_by(id=id)
    if lock:
        if db.get_bind().dialect.name == "sqlite":
            # Acquire the write transaction before reading the draft in SQLite,
            # where SELECT FOR UPDATE has no effect.
            db.execute(
                update(AtendimentoClinico).where(AtendimentoClinico.id == id)
                .values(updated_at=AtendimentoClinico.updated_at)
            )
        query = query.with_for_update()
    atendimento = query.first()
    if not atendimento:
        raise HTTPException(404, "Atendimento não encontrado.")
    if conclusao._status_atendimento_concluido(atendimento.status):
        raise HTTPException(409, "Use um atendimento em andamento para aplicar presets.")
    return atendimento


def contexto(db: Session, atendimento: AtendimentoClinico) -> dict:
    local = ZoneInfo("America/Fortaleza")
    paciente = db.get(Paciente, atendimento.paciente_id)
    data = atendimento.data_atendimento
    dia = data.astimezone(local).date() if data.tzinfo else data.date()
    peso = Decimal(str(atendimento.peso)) if atendimento.peso is not None else None
    peso_valido = peso is not None and peso.is_finite() and peso > 0
    especie = especie_chave(paciente.especie if paciente else None)
    dados = {
        "atendimento_id": atendimento.id,
        "paciente_id": atendimento.paciente_id,
        "especie": especie,
        "peso_kg": decimal_texto(peso) if peso_valido else None,
        "peso_data": dia.isoformat(),
        "peso_origem": "Triagem do atendimento",
        "peso_desatualizado": dia != datetime.now(local).date(),
        "atualizado_em": atendimento.updated_at.isoformat() if atendimento.updated_at else None,
    }
    return {**dados, "contexto": resumo_hash(dados)}


def _principios(med: Medicamento) -> set:
    principios = set(re.split(r"[,;+/]", med.principio_ativo or ""))
    return {med.id, _normalize_token(med.nome), *map(_normalize_token, principios)} - {""}


def _med_keys(item, catalogo: dict[int, Medicamento]) -> set:
    med = catalogo.get(item.medicamento_id)
    nome = _normalize_token(item.medicamento_nome)
    nome_base = re.sub(r"\b(manipulad[ao]|formula manipulada)\b", "", nome).strip()
    return ({nome, nome_base} - {""}) | (_principios(med) if med else set())

def _avisos(med, config, *, defn, peso, mg, ativos):
    avisos = []
    for aviso in [med.contraindicacoes, med.observacao_seguranca]:
        if aviso:
            avisos.append(aviso)
    for interacao in medication_to_dict(med)["interacoes"]:
        avisos.append(f"Interação cadastrada: {interacao}")
    for regra in config.regras:
        if regra.especie and especie_chave(regra.especie) != especie_chave(defn.especie):
            continue
        if regra.indicacao and _normalize_token(regra.indicacao) not in _normalize_token(defn.indicacao):
            continue
        limites = (
            (regra.peso_min, regra.peso_max, peso),
            (regra.mg_min, regra.mg_max, mg),
        )
        fora = any(
            (minimo is not None and atual < minimo) or (maximo is not None and atual > maximo)
            for minimo, maximo, atual in limites
        )
        tem_limites = any(a is not None or b is not None for a, b, _ in limites)
        dispara = fora or (regra.interage_com_id in ativos) or not (tem_limites or regra.interage_com_id)
        if dispara and regra.bloquear:
            raise ValueError(regra.aviso)
        if dispara:
            avisos.append(regra.aviso)
    return avisos


def revisar(db: Session, atendimento: AtendimentoClinico, payload: RevisarAplicacao, *, lock: bool = False) -> dict:
    ctx = contexto(db, atendimento)
    if payload.contexto != ctx["contexto"]:
        raise HTTPException(409, "Os dados do atendimento mudaram. Atualize a prévia.")
    if not ctx["especie"] or not payload.especie_confirmada:
        raise HTTPException(422, "Confirme a espécie cadastrada do paciente.")
    if not ctx["peso_kg"] or (ctx["peso_desatualizado"] and not payload.peso_confirmado):
        raise HTTPException(422, "Registre um peso válido na triagem ou confirme a medição anterior.")
    peso = Decimal(ctx["peso_kg"])

    ids = {item.preset_id for item in payload.itens}
    query = db.query(PresetClinico).filter(PresetClinico.id.in_(ids)).order_by(PresetClinico.id)
    if lock:
        query = query.with_for_update()
    registros = {item.id: item for item in query}
    definicoes = {}
    for item in payload.itens:
        registro = registros.get(item.preset_id)
        if registro is None or registro.versao_ativa != item.versao:
            raise HTTPException(409, "Há um preset que mudou de versão ou foi desativado.")
        if item.preset_id not in definicoes:
            versao = obter_versao(db, item.preset_id, item.versao)
            defn = VersaoPublicada.model_validate(versao.definicao)
            if especie_chave(defn.especie) != ctx["especie"]:
                raise HTTPException(422, f"{defn.nome}: espécie incompatível com o paciente.")
            definicoes[item.preset_id] = (defn, {i.chave: i for i in defn.itens})

    origens = []
    selecionados = set()
    for escolha in payload.itens:
        defn, itens = definicoes[escolha.preset_id]
        item = itens.get(escolha.chave)
        chave = (escolha.preset_id, escolha.chave)
        if item is None or chave in selecionados:
            raise HTTPException(422, "Há um item inválido ou duplicado na seleção.")
        selecionados.add(chave)
        origens.append((escolha, defn, item))

    existentes = db.query(PrescricaoItem).join(
        PrescricaoClinica, PrescricaoClinica.id == PrescricaoItem.prescricao_id,
    ).filter(PrescricaoClinica.atendimento_id == atendimento.id).all()
    ids_selecionados = {
        escolha.medicamento_alternativo_id or item.medicamento_id
        for escolha, _, item in origens if item.medicamento_id
    }
    ids_medicamentos = ids_selecionados | {item.medicamento_id for item in existentes if item.medicamento_id}
    catalogo = {item.id: item for item in db.query(Medicamento).filter(Medicamento.id.in_(ids_medicamentos))}
    ativos = set(ids_medicamentos)
    substancias = set().union(*(_med_keys(item, catalogo) for item in existentes))
    exames_atuais = db.query(Exame).filter_by(atendimento_id=atendimento.id).all()
    nomes_exames = {_normalize_token(item.tipo_exame) for item in exames_atuais}
    ids_exames = {item.catalogo_exame_id for item in exames_atuais if item.catalogo_exame_id}

    resultados = []
    alertas = list(dict.fromkeys(
        aviso for defn, _ in definicoes.values() for aviso in (defn.observacoes, defn.contraindicacoes) if aviso
    ))
    pendencias = []
    for escolha, defn, item in origens:
        resultado = {
            "preset_id": escolha.preset_id,
            "versao": escolha.versao,
            "chave": str(item.chave),
            "grupo": item.grupo,
            "nome": item.nome,
            "ajustes": escolha.model_dump(mode="json", exclude_unset=True),
            "texto": escolha.texto if escolha.texto is not None else item.texto,
        }
        try:
            if item.selecao == "condicional" and not escolha.indicacao_confirmada:
                raise ValueError(f"Confirme a indicação clínica. {item.condicao}")
            if item.grupo == "medicamento":
                alternativo = escolha.medicamento_alternativo_id
                if alternativo and (item.exige_faixas or not escolha.ajuste_posologia):
                    raise ValueError("Cadastre a posologia do medicamento alternativo. Itens com tabela obrigatória exigem a revisão do modelo.")
                med = catalogo.get(alternativo or item.medicamento_id)
                if not med or not med.ativo:
                    raise ValueError("O medicamento está indisponível no catálogo.")
                chaves = _principios(med)
                if substancias & chaves:
                    raise ValueError("O medicamento ou princípio ativo já consta na seleção ou no atendimento.")
                substancias.update(chaves)
                if alternativo:
                    cadastrado = db.get(MedicamentoPresetConfiguracao, alternativo)
                    config = ConfigMedicamento.model_validate(cadastrado.definicao) if cadastrado else ConfigMedicamento()
                    resultado["nome"] = med.nome
                    if med.especie_alvo and ctx["especie"] not in {
                        especie_chave(especie) for especie in med.especie_alvo.split(",")
                    }:
                        raise ValueError("A espécie não consta no cadastro do medicamento alternativo.")
                    alertas.append(f"{item.nome}: substituição manual por {med.nome}.")
                else:
                    config = defn.medicamentos[item.medicamento_id]
                posologia = escolha.ajuste_posologia or item.posologia
                if not alternativo and item.posologia.faixas and (
                    posologia.faixas != item.posologia.faixas or posologia.unidade != item.posologia.unidade
                ):
                    raise ValueError("A regra de dose por faixa deve ser preservada durante a aplicação.")
                calculo = calcular(
                    posologia, peso, config.apresentacoes, escolha.apresentacao or (None if alternativo else item.apresentacao),
                    escolha.dose_prescrita, escolha.data_evento,
                )
                if item.exige_faixas and all(f.acima_kg == f.ate_kg for f in posologia.faixas) and calculo["diferenca"] != "0":
                    raise ValueError("A dose deste item deve corresponder à tabela cadastrada para o peso.")
                if not alternativo and item.referencia_mcg_kg is not None:
                    calculo["referencia_mcg_kg"] = decimal_texto(item.referencia_mcg_kg)
                    calculo["prescrita_mcg_kg"] = decimal_texto(Decimal(calculo["mg"]) * 1000 / peso)
                for aviso in _avisos(med, config, defn=defn, peso=peso, mg=Decimal(calculo["mg"]), ativos=ativos):
                    alertas.append(f"{item.nome}: {aviso}")
                if calculo["diferenca"] != "0":
                    alertas.append(f"{item.nome}: confirme a diferença entre a dose calculada e a prescrita.")
                resultado.update(calculo=calculo, posologia=posologia.model_dump(mode="json"), medicamento_id=med.id)
            elif item.grupo == "exame":
                nome = escolha.exame_nome or item.nome
                if _normalize_token(nome) in nomes_exames or item.catalogo_exame_id in ids_exames:
                    raise ValueError("O exame já consta na seleção ou no atendimento.")
                nomes_exames.add(_normalize_token(nome))
                if item.catalogo_exame_id:
                    ids_exames.add(item.catalogo_exame_id)
                resultado.update(nome=nome, catalogo_exame_id=item.catalogo_exame_id)
            elif item.grupo == "retorno":
                resultado["retorno_dias"] = escolha.retorno_dias or item.retorno_dias
            resultados.append(resultado)
        except ValueError as exc:
            pendencias.append({"chave": str(item.chave), "nome": item.nome, "mensagem": str(exc)})

    prescricao = prescricoes._buscar_prescricao_principal(db, atendimento.id)
    if prescricao and prescricao.emitida_em and any(r["grupo"] in {"medicamento", "orientacao"} for r in resultados):
        pendencias.append({"nome": "Receita", "mensagem": "A receita principal já foi emitida."})
    dados = {"contexto": ctx, "itens": resultados, "alertas": list(dict.fromkeys(alertas)), "pendencias": pendencias}
    return {**dados, "revisao": resumo_hash(dados)}


def _item_prescricao(item: dict, ordem: int, peso: str) -> PrescricaoItemPayload:
    pos = item["posologia"]
    dose = item["calculo"]
    unidade = dose["unidade"]
    nome = dose["apresentacao"]
    intervalo = pos["intervalo_horas"]
    frequencia = f"A cada {intervalo} horas" if intervalo % 24 else f"A cada {intervalo // 24} dia(s)"
    duracao = f"{pos['duracao_dias']} dia(s)" if pos["duracao_dias"] else ""
    if pos["continuo"]:
        duracao = "Uso contínuo conforme avaliação veterinária"
    unidade_dispensa = "comprimidos" if unidade == "comprimido" and dose["quantidade"] != "1" else unidade
    quantidade = f"Dispensar {dose['quantidade']} {unidade_dispensa}." if unidade != "mg" else f"Dispensar {dose['doses']} doses."
    if dose["forma"] == "livre":
        quantidade += " Forma farmacêutica à escolha do tutor e da farmácia."
    instrucoes = [item["texto"], quantidade]
    if dose["inicio"]:
        instrucoes.append(f"Iniciar em {dose['inicio']}.")
    if pos["ciclos"] > 1:
        instrucoes.append(f"{pos['ciclos']} ciclos de {duracao}, com {pos['intervalo_ciclos_dias']} dias entre os inícios.")
    if not duracao:
        duracao = f"{dose['doses']} administrações"
    return PrescricaoItemPayload(
        medicamento_id=item["medicamento_id"], medicamento_nome=item["nome"],
        apresentacao_selecionada=nome, dose=f"{dose['prescrita']} {unidade}", frequencia=frequencia,
        duracao=duracao, via=pos["via"], instrucoes=" ".join(filter(None, instrucoes)),
        ordem=ordem, peso_referencia_kg=peso,
    )


def inserir_rascunho(db: Session, atendimento, resultado: dict, usuario, aplicacao_id: int) -> dict:
    itens = resultado["itens"]
    solicitacoes = [
        ExameSolicitacaoPayload(tipo_exame=item["nome"], catalogo_exame_id=item["catalogo_exame_id"], observacoes=item["texto"])
        for item in itens if item["grupo"] == "exame"
    ]
    if solicitacoes:
        exames._sync_exames(db, atendimento, solicitacoes, usuario)

    meds = [item for item in itens if item["grupo"] == "medicamento"]
    orientacoes = [item["texto"] for item in itens if item["grupo"] == "orientacao"]
    retornos = [
        "\n".join(filter(None, [item["nome"], f"Prazo: {item['retorno_dias']} dia(s)." if item["retorno_dias"] else "", item["texto"]]))
        for item in itens if item["grupo"] == "retorno"
    ]
    if retornos:
        atendimento.motivo_retorno = "\n\n".join(filter(None, [atendimento.motivo_retorno, *retornos]))

    vinculados = {}
    if meds or orientacoes:
        receita = prescricoes._buscar_prescricao_principal(db, atendimento.id)
        existentes = db.query(PrescricaoItem).filter_by(prescricao_id=receita.id).order_by(PrescricaoItem.ordem, PrescricaoItem.id).all() if receita else []
        posicao = max((item.ordem for item in existentes), default=-1) + 1
        novos = [_item_prescricao(item, i, resultado["contexto"]["peso_kg"]) for i, item in enumerate(meds, posicao)]
        campos = PrescricaoItemPayload.model_fields.keys()
        anteriores = [PrescricaoItemPayload(**{campo: getattr(item, campo) for campo in campos}) for item in existentes]
        receita = prescricoes._sync_prescricao(
            db, atendimento, PrescricaoPayload(
                orientacoes_gerais="\n\n".join(filter(None, [receita.orientacoes_gerais if receita else "", *orientacoes])),
                retorno_dias=receita.retorno_dias if receita else None, itens=anteriores + novos,
            ), usuario, prescricao=receita,
        )
        if novos:
            db.flush()
            criados = db.query(PrescricaoItem).filter(
                PrescricaoItem.prescricao_id == receita.id, PrescricaoItem.ordem >= posicao,
            )
            for item in criados:
                item.preset_aplicacao_id = aplicacao_id
                vinculados[str(item.id)] = snapshot_item(item)
    atendimento.updated_at = datetime.now()
    return vinculados
