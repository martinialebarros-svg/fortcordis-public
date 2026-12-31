"""Posologia declarativa da biblioteca. O resultado sempre representa uma administração."""
from datetime import date, timedelta
from decimal import Decimal, ROUND_CEILING
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Positivo = Annotated[Decimal, Field(gt=0, le=1000000, max_digits=15, decimal_places=8)]
Texto = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=240)]
Unidade = Literal["mg/kg/dose", "mg/kg/dia", "mg/animal", "mcg/kg", "mL/kg", "mL/animal", "comprimido/animal"]
Selecao = Literal["padrao", "opcional", "condicional"]


class Contrato(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Apresentacao(Contrato):
    nome: Texto
    forma: Literal["livre", "capsula", "liquido", "comprimido"]
    concentracao: Positivo | None = None
    passo: Positivo | None = None
    fonte: str = Field(default="", max_length=1000)

    @model_validator(mode="after")
    def verificar(self):
        if self.forma == "comprimido" and (not self.passo or self.passo > 1):
            raise ValueError("Informe a fração mínima permitida do comprimido.")
        if self.forma in {"liquido", "comprimido"} and not self.concentracao:
            raise ValueError("Informe a concentração confirmada.")
        if self.forma in {"livre", "capsula"} and (self.concentracao or self.passo):
            raise ValueError("Esta forma dispensa parâmetros de conversão.")
        return self


class Faixa(Contrato):
    acima_kg: Decimal = Field(ge=0, le=1000000, decimal_places=8)
    ate_kg: Positivo
    dose: Positivo
    apresentacao: Texto | None = None

    @model_validator(mode="after")
    def verificar(self):
        if self.acima_kg > self.ate_kg:
            raise ValueError("O limite superior de peso deve ser maior ou igual ao inferior.")
        return self

    def corresponde(self, peso: Decimal) -> bool:
        return self.acima_kg < peso <= self.ate_kg or self.acima_kg == self.ate_kg == peso


class Posologia(Contrato):
    unidade: Unidade
    dose: Positivo | None = None
    faixas: list[Faixa] = Field(default_factory=list, max_length=100)
    via: Texto
    intervalo_horas: int = Field(gt=0, le=8760)
    duracao_dias: int | None = Field(None, gt=0, le=3650)
    quantidade_doses: int | None = Field(None, gt=0, le=10000)
    continuo: bool = False
    dias_do_evento: int | None = Field(None, ge=-365, le=365)
    ciclos: int = Field(1, ge=1, le=24)
    intervalo_ciclos_dias: int | None = Field(None, gt=0, le=3650)

    @model_validator(mode="after")
    def verificar(self):
        if bool(self.faixas) == bool(self.dose):
            raise ValueError("Informe uma dose direta ou faixas de peso.")
        ordenadas = sorted(self.faixas, key=lambda faixa: (faixa.acima_kg, faixa.ate_kg))
        if any(
            a.ate_kg > b.acima_kg or (b.acima_kg == b.ate_kg and a.corresponde(b.acima_kg))
            for a, b in zip(ordenadas, ordenadas[1:])
        ):
            raise ValueError("As faixas de peso não podem se sobrepor.")
        if self.unidade == "mg/kg/dia" and 24 % self.intervalo_horas:
            raise ValueError("A dose diária exige intervalo que divida 24 horas.")
        if self.ciclos > 1 and (
            not self.duracao_dias or not self.intervalo_ciclos_dias
            or self.intervalo_ciclos_dias < self.duracao_dias or self.continuo
        ):
            raise ValueError("Informe a duração e o intervalo entre os inícios dos ciclos.")
        if self.duracao_dias and self.quantidade_doses and self.doses_por_ciclo != self.quantidade_doses:
            raise ValueError("A quantidade de doses não corresponde à duração e ao intervalo.")
        return self

    @property
    def doses_por_ciclo(self) -> int | None:
        if self.duracao_dias:
            horas = self.duracao_dias * 24
            return (horas + self.intervalo_horas - 1) // self.intervalo_horas
        return self.quantidade_doses


class Regra(Contrato):
    aviso: Texto
    especie: Texto | None = None
    indicacao: Texto | None = None
    peso_min: Positivo | None = None
    peso_max: Positivo | None = None
    mg_min: Positivo | None = None
    mg_max: Positivo | None = None
    interage_com_id: int | None = Field(None, gt=0)
    bloquear: bool = False

    @model_validator(mode="after")
    def verificar_limites(self):
        for minimo, maximo in [(self.peso_min, self.peso_max), (self.mg_min, self.mg_max)]:
            if minimo is not None and maximo is not None and minimo > maximo:
                raise ValueError("O mínimo deve ser menor ou igual ao máximo.")
        return self


class ConfigMedicamento(Contrato):
    apresentacoes: list[Apresentacao] = Field(default_factory=list, max_length=100)
    regras: list[Regra] = Field(default_factory=list, max_length=100)

    @model_validator(mode="after")
    def verificar_nomes(self):
        if len({a.nome for a in self.apresentacoes}) != len(self.apresentacoes):
            raise ValueError("Os nomes das apresentações devem ser únicos por medicamento.")
        return self


def decimal_texto(value: Decimal) -> str:
    return format(value.normalize(), "f")


def calcular(
    posologia: Posologia,
    peso: Decimal,
    apresentacoes: list[Apresentacao],
    nome_apresentacao: str | None,
    prescrita: Decimal | None,
    data_evento: date | None,
) -> dict:
    dose = posologia.dose
    if posologia.faixas:
        faixa = next((f for f in posologia.faixas if f.corresponde(peso)), None)
        if faixa is None:
            raise ValueError("Peso sem correspondência na tabela cadastrada. Avalie a posologia individualmente.")
        dose = faixa.dose
        if faixa.apresentacao:
            if nome_apresentacao and faixa.apresentacao != nome_apresentacao:
                raise ValueError("A apresentação escolhida não corresponde à faixa de peso.")
            nome_apresentacao = faixa.apresentacao

    apresentacao = next((a for a in apresentacoes if a.nome == nome_apresentacao), None)
    if apresentacao is None:
        raise ValueError("Selecione uma apresentação ou a opção de manipulação com forma livre.")
    unidade = posologia.unidade
    teor = None
    if unidade in {"mL/kg", "mL/animal"}:
        if apresentacao.forma != "liquido":
            raise ValueError("Uma dose em volume exige uma apresentação líquida.")
        calculada = dose * peso if unidade == "mL/kg" else dose
        unidade_final = "mL"
        teor = apresentacao.concentracao
    elif unidade == "comprimido/animal":
        if apresentacao.forma != "comprimido":
            raise ValueError("A dose exige uma apresentação em comprimido.")
        calculada = dose
        unidade_final = "comprimido"
        teor = apresentacao.concentracao
    else:
        mg = dose if unidade == "mg/animal" else dose * peso
        if unidade == "mcg/kg":
            mg /= 1000
        elif unidade == "mg/kg/dia":
            mg = mg * posologia.intervalo_horas / 24
        calculada = mg
        unidade_final = "mg"
        if apresentacao.forma in {"liquido", "comprimido"}:
            teor = apresentacao.concentracao
            calculada = mg / teor
            unidade_final = "mL" if apresentacao.forma == "liquido" else "comprimido"

    passo = apresentacao.passo
    if prescrita is None:
        if passo and calculada % passo:
            raise ValueError(f"Dose calculada de {decimal_texto(calculada)} {unidade_final}. "
                             f"Informe a dose prescrita em múltiplos de {decimal_texto(passo)}.")
        prescrita = calculada
    if passo and prescrita % passo:
        raise ValueError("A dose prescrita não respeita a fração cadastrada.")
    if posologia.doses_por_ciclo is None:
        raise ValueError("Informe a duração ou a quantidade de doses a dispensar.")
    doses = posologia.doses_por_ciclo * posologia.ciclos
    inicio = None
    if posologia.dias_do_evento is not None:
        if data_evento is None:
            raise ValueError("Informe a data do evento para definir o início.")
        try:
            inicio = data_evento + timedelta(days=posologia.dias_do_evento)
        except OverflowError as exc:
            raise ValueError("A data de início está fora do intervalo permitido.") from exc

    dispensar = prescrita * doses
    if unidade_final == "comprimido":
        dispensar = dispensar.to_integral_value(rounding=ROUND_CEILING)
    elif unidade_final == "mg":
        dispensar = Decimal(doses)
    return {
        "calculada": decimal_texto(calculada),
        "prescrita": decimal_texto(prescrita),
        "diferenca": decimal_texto(prescrita - calculada),
        "unidade": unidade_final,
        "mg": decimal_texto(prescrita * teor if teor else prescrita),
        "apresentacao": apresentacao.nome,
        "forma": apresentacao.forma,
        "doses": doses,
        "quantidade": decimal_texto(dispensar),
        "inicio": inicio.isoformat() if inicio else None,
    }
