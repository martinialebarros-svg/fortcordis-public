from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import Field, model_validator

from app.services.atendimento.preset_clinico_calculo import ConfigMedicamento, Contrato, Positivo, Posologia, Selecao, Texto


class ItemPreset(Contrato):
    chave: UUID
    grupo: Literal["medicamento", "exame", "orientacao", "retorno"]
    nome: Texto
    selecao: Selecao = "padrao"
    condicao: str = Field(default="", max_length=2000)
    texto: str = Field(default="", max_length=4000)
    medicamento_id: int | None = Field(None, gt=0)
    catalogo_exame_id: int | None = Field(None, gt=0)
    posologia: Posologia | None = None
    apresentacao: Texto | None = None
    retorno_dias: int | None = Field(None, gt=0, le=3650)
    exige_faixas: bool = False
    referencia_mcg_kg: Positivo | None = None

    @model_validator(mode="after")
    def verificar_grupo(self):
        if self.selecao == "condicional" and not self.condicao:
            raise ValueError("Informe a condição clínica do item.")
        if self.grupo == "medicamento" and (not self.medicamento_id or not self.posologia):
            raise ValueError("Informe o medicamento do catálogo e a posologia.")
        if self.grupo != "medicamento" and (self.medicamento_id or self.posologia or self.apresentacao or self.referencia_mcg_kg):
            raise ValueError("A posologia pertence a itens de medicamento.")
        if self.grupo != "exame" and self.catalogo_exame_id:
            raise ValueError("O catálogo de exames só pode ser vinculado a um exame.")
        if self.grupo == "orientacao" and not self.texto:
            raise ValueError("Preencha o texto de orientação.")
        if self.grupo == "retorno" and not (self.retorno_dias or self.texto):
            raise ValueError("Informe o prazo ou a orientação de retorno.")
        return self


class Origem(Contrato):
    id: int = Field(gt=0)
    versao: int = Field(gt=0)


class DefinicaoPreset(Contrato):
    nome: Texto
    especie: Texto
    indicacao: Texto
    categoria: Texto
    subcategoria: str = Field(default="", max_length=240)
    tags: list[Texto] = Field(default_factory=list, max_length=30)
    estagio: str = Field(default="", max_length=240)
    descricao: str = Field(default="", max_length=4000)
    observacoes: str = Field(default="", max_length=4000)
    contraindicacoes: str = Field(default="", max_length=4000)
    fonte: str = Field(default="", max_length=2000)
    fontes_incorporadas: list[Origem] = Field(default_factory=list, max_length=25)
    itens: list[ItemPreset] = Field(default_factory=list, max_length=150)

    @model_validator(mode="after")
    def verificar_itens(self):
        if len({item.chave for item in self.itens}) != len(self.itens):
            raise ValueError("Cada item precisa de uma chave única.")
        medicamentos = [item.medicamento_id for item in self.itens if item.medicamento_id]
        if len(set(medicamentos)) != len(medicamentos):
            raise ValueError("Um medicamento só pode aparecer uma vez por preset.")
        return self


class SalvarPreset(Contrato):
    revisao: int = Field(0, ge=0)
    definicao: DefinicaoPreset


class TransicaoPreset(Contrato):
    revisao: int = Field(gt=0)


class VersaoPublicada(DefinicaoPreset):
    medicamentos: dict[int, ConfigMedicamento] = Field(default_factory=dict)


class EscolhaItem(Contrato):
    preset_id: int = Field(gt=0)
    versao: int = Field(gt=0)
    chave: UUID
    indicacao_confirmada: bool = False
    medicamento_alternativo_id: int | None = Field(None, gt=0)
    apresentacao: Texto | None = None
    dose_prescrita: Positivo | None = None
    data_evento: date | None = None
    ajuste_posologia: Posologia | None = None
    exame_nome: Texto | None = None
    texto: str | None = Field(None, max_length=4000)
    retorno_dias: int | None = Field(None, gt=0, le=3650)


class RevisarAplicacao(Contrato):
    contexto: str = Field(min_length=1, max_length=64)
    peso_confirmado: bool = False
    especie_confirmada: bool = False
    itens: list[EscolhaItem] = Field(min_length=1, max_length=150)


class AplicarPreset(RevisarAplicacao):
    revisao_id: UUID
    revisao: str = Field(min_length=64, max_length=64)
    revisar_alertas: bool = False
