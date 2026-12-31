"""Biblioteca clínica, versões imutáveis e dados iniciais revisáveis."""
import json
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import func, inspect, select, text

VERSION = "20261231_118"
DESCRIPTION = "Biblioteca de presets clínicos e trilha de aplicação"


def upgrade(connection, dialect):
    from app.models.atendimento_clinico import Medicamento
    from app.models.preset_clinico import (
        MedicamentoPresetConfiguracao, PresetClinico, PresetClinicoAplicacao, PresetClinicoFavorito, PresetClinicoVersao,
    )
    from app.schemas.preset_clinico import DefinicaoPreset

    tabelas = [
        PresetClinico.__table__, PresetClinicoVersao.__table__, PresetClinicoFavorito.__table__,
        PresetClinicoAplicacao.__table__, MedicamentoPresetConfiguracao.__table__,
    ]
    for tabela in tabelas:
        tabela.create(connection, checkfirst=True)
        if dialect == "postgresql":
            nome = connection.dialect.identifier_preparer.quote(tabela.name)
            connection.execute(text(f"ALTER TABLE {nome} ENABLE ROW LEVEL SECURITY"))
            connection.execute(text(f"REVOKE ALL ON {nome} FROM PUBLIC"))
            for papel in ("anon", "authenticated"):
                if connection.execute(text("SELECT 1 FROM pg_roles WHERE rolname=:papel"), {"papel": papel}).scalar():
                    connection.execute(text(f'REVOKE ALL ON {nome} FROM "{papel}"'))

    if inspect(connection).has_table("prescricoes_itens"):
        colunas = {c["name"] for c in inspect(connection).get_columns("prescricoes_itens")}
        if "preset_aplicacao_id" not in colunas:
            connection.execute(text("ALTER TABLE prescricoes_itens ADD COLUMN preset_aplicacao_id INTEGER"))

    seeds = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf-8"))
    presets = PresetClinico.__table__
    versoes = PresetClinicoVersao.__table__
    catalogo = Medicamento.__table__
    configuracoes = MedicamentoPresetConfiguracao.__table__
    configurado = {}
    for seed in seeds:
        slug = seed.pop("chave")
        ja_criado = connection.execute(select(presets.c.id).where(presets.c.chave_seed == slug)).scalar()
        if ja_criado:
            configurado[slug] = connection.execute(
                select(versoes.c.definicao).where(versoes.c.preset_id == ja_criado, versoes.c.numero == 1)
            ).scalar_one()["itens"]
            continue

        base = seed.pop("base", None)
        itens = [dict(item) for item in configurado.get(base, [])]
        for i, item in enumerate(seed.pop("itens")):
            item["chave"] = str(uuid5(NAMESPACE_URL, f"fortcordis/preset/{slug}/{i}"))
            medicamento = item.pop("medicamento", None)
            principio_ativo = item.pop("principio_ativo", medicamento)
            if medicamento:
                medicamento_id = connection.execute(
                    select(catalogo.c.id).where(func.lower(catalogo.c.nome) == medicamento.lower()).order_by(catalogo.c.id)
                ).scalars().first()
                if medicamento_id is None:
                    medicamento_id = connection.execute(catalogo.insert().values(
                        nome=medicamento,
                        principio_ativo=principio_ativo,
                        ativo=1,
                        parametrizacao_origem="preset-clinico",
                        updated_at=func.now(),
                    )).inserted_primary_key[0]
                item["medicamento_id"] = medicamento_id
                if item.get("apresentacao") == "Manipulação com forma livre":
                    config = connection.execute(
                        select(configuracoes.c.medicamento_id).where(configuracoes.c.medicamento_id == medicamento_id)
                    ).scalar()
                    if config is None:
                        connection.execute(configuracoes.insert().values(
                            medicamento_id=medicamento_id,
                            definicao={"apresentacoes": [{"nome": item["apresentacao"], "forma": "livre"}]},
                        ))
            itens.append(item)

        # A incorporação inicial copia os itens do rascunho anterior. A origem
        # editorial consta na descrição; a composição via UI aceita publicados.
        seed["itens"] = itens
        definicao = DefinicaoPreset.model_validate(seed).model_dump(mode="json")
        pk = connection.execute(presets.insert().values(chave_seed=slug, revisao=1)).inserted_primary_key[0]
        connection.execute(versoes.insert().values(
            preset_id=pk, numero=1, status="rascunho", definicao=definicao,
            autor_nome="Fort Cordis · protocolo inicial para revisão",
        ))
        configurado[slug] = definicao["itens"]
