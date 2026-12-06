"""Fronteira de periodo dos filtros financeiros.

Um periodo `data_inicio..data_fim` informado em dias do calendario local
(America/Fortaleza) vira o intervalo semiaberto

    inicio_do_dia(data_inicio) <= coluna < inicio_do_dia(data_fim + 1 dia)

Assim o ultimo dia entra inteiro, inclusive lancamentos com horario depois de
00:00, e o primeiro instante do dia seguinte fica de fora.

As colunas financeiras sao `DateTime(timezone=True)`:

- PostgreSQL (producao) guarda o instante; os limites sao enviados em UTC.
- SQLite (testes e desenvolvimento local) descarta o offset e guarda a hora de
  parede recebida, que no sistema e a hora local. Os limites vao como hora local
  sem offset, a mesma convencao de `gestao_financeira._day`.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from typing import Optional, Union
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy.orm import Session

TZ_NEGOCIO = ZoneInfo("America/Fortaleza")

DataEntrada = Union[str, date, None]


@dataclass(frozen=True)
class IntervaloPeriodo:
    """Limites em UTC (aware). `None` significa periodo aberto naquele lado."""

    inicio: Optional[datetime]
    fim_exclusivo: Optional[datetime]


def _parse_dia(valor: DataEntrada, campo: str) -> Optional[date]:
    if valor is None:
        return None
    if isinstance(valor, datetime):
        return valor.date()
    if isinstance(valor, date):
        return valor
    texto = str(valor).strip()
    if not texto:
        return None
    try:
        return datetime.strptime(texto, "%Y-%m-%d").date()
    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=f"{campo} invalida. Use o formato YYYY-MM-DD.",
        ) from exc


def inicio_do_dia(dia: date) -> datetime:
    """00:00 do dia em America/Fortaleza, convertido para UTC."""
    return datetime.combine(dia, time.min, tzinfo=TZ_NEGOCIO).astimezone(timezone.utc)


def periodo_para_intervalo(data_inicio: DataEntrada, data_fim: DataEntrada) -> IntervaloPeriodo:
    """Converte datas locais (inclusivas) no intervalo semiaberto em UTC."""
    dia_inicio = _parse_dia(data_inicio, "data_inicio")
    dia_fim = _parse_dia(data_fim, "data_fim")
    return IntervaloPeriodo(
        inicio=inicio_do_dia(dia_inicio) if dia_inicio else None,
        fim_exclusivo=inicio_do_dia(dia_fim + timedelta(days=1)) if dia_fim else None,
    )


def _limite_para_banco(limite: datetime, db: Session) -> datetime:
    if db.get_bind().dialect.name == "sqlite":
        return limite.astimezone(TZ_NEGOCIO).replace(tzinfo=None)
    return limite


def filtros_periodo(coluna, intervalo: IntervaloPeriodo, db: Session) -> list:
    """Condicoes SQLAlchemy `coluna >= inicio` e `coluna < fim_exclusivo`."""
    condicoes = []
    if intervalo.inicio is not None:
        condicoes.append(coluna >= _limite_para_banco(intervalo.inicio, db))
    if intervalo.fim_exclusivo is not None:
        condicoes.append(coluna < _limite_para_banco(intervalo.fim_exclusivo, db))
    return condicoes
