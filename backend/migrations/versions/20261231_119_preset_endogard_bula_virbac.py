"""Adiciona ao rascunho de dirofilariose os pontos da bula oficial."""
import json
from pathlib import Path

from sqlalchemy import select

VERSION = "20261231_119"
DESCRIPTION = "Apresentações e doses de Endogard verificadas na bula brasileira"


def upgrade(connection, dialect):
    from app.models.atendimento_clinico import Medicamento
    from app.models.preset_clinico import MedicamentoPresetConfiguracao, PresetClinico, PresetClinicoVersao
    from app.schemas.preset_clinico import DefinicaoPreset
    from app.services.atendimento.preset_clinico_calculo import Apresentacao, ConfigMedicamento

    presets = PresetClinico.__table__
    versoes = PresetClinicoVersao.__table__
    configuracoes = MedicamentoPresetConfiguracao.__table__
    catalogo = Medicamento.__table__
    preset = connection.execute(
        select(presets).where(presets.c.chave_seed == "dirofilariose").with_for_update(),
    ).mappings().one()
    original = connection.execute(
        select(versoes.c.definicao).where(versoes.c.preset_id == preset.id, versoes.c.numero == 1),
    ).scalar_one()
    item_original = next(item for item in original["itens"] if item["nome"] == "Endogard")
    med_id = item_original["medicamento_id"]

    dados = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf-8"))
    fonte = dados["fonte"]
    apresentacoes = [
        Apresentacao.model_validate({**item, "fonte": f"Concentração em mg de ivermectina por comprimido. {fonte}"})
        for item in dados["apresentacoes"]
    ]
    registro = connection.execute(
        select(configuracoes.c.definicao).where(configuracoes.c.medicamento_id == med_id).with_for_update(),
    ).scalar_one_or_none()
    config = ConfigMedicamento.model_validate(registro) if registro is not None else ConfigMedicamento()
    existentes = {item.nome: item for item in config.apresentacoes}
    novas = [item for item in apresentacoes if item.nome not in existentes]
    if novas:
        config.apresentacoes.extend(novas)
        definicao_med = config.model_dump(mode="json")
        if registro is None:
            connection.execute(configuracoes.insert().values(medicamento_id=med_id, definicao=definicao_med))
        else:
            connection.execute(configuracoes.update().where(configuracoes.c.medicamento_id == med_id).values(definicao=definicao_med))

    connection.execute(
        catalogo.update().where(
            catalogo.c.id == med_id,
            catalogo.c.parametrizacao_origem == "preset-clinico",
            catalogo.c.principio_ativo == "Ivermectina",
        ).values(principio_ativo=dados["principios_ativos"]),
    )

    # Preserve edits and published versions. Only extend the original seed.
    if preset.revisao != 1 or preset.versao_ativa is not None:
        return
    # An existing conflicting presentation is kept for manual reconciliation.
    if any(
        (existente.forma, existente.concentracao, existente.passo) != (item.forma, item.concentracao, item.passo)
        for item in apresentacoes if (existente := existentes.get(item.nome)) is not None
    ):
        return

    item_original["posologia"].update(
        dose=None,
        unidade="comprimido/animal",
        faixas=[
            {"acima_kg": ponto["kg"], "ate_kg": ponto["kg"], "dose": ponto["dose"], "apresentacao": ponto["apresentacao"]}
            for ponto in dados["pesos"]
        ],
    )
    item_original["condicao"] = (
        "Confirme a indicação e a apresentação calculada. Verifique que não há administração simultânea de compostos piperazínicos."
    )
    item_original["texto"] = (
        "Referência da bula: 6 microgramas de ivermectina/kg. "
        "Para pesos não tabelados, avalie a posologia individualmente."
    )
    original["fonte"] = f"{original['fonte']} {fonte}"
    definicao = DefinicaoPreset.model_validate(original).model_dump(mode="json")
    connection.execute(versoes.insert().values(
        preset_id=preset.id,
        numero=2,
        status="rascunho",
        definicao=definicao,
        autor_nome="Fort Cordis · revisão da bula Virbac",
    ))
    connection.execute(presets.update().where(presets.c.id == preset.id).values(revisao=2))
