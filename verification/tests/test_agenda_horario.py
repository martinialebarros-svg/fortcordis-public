"""Opening hours the agenda enforces before it accepts an appointment."""

from datetime import datetime

from app.core.agenda_config import DEFAULT_AGENDA_SEMANAL, validar_horario_agenda


def check(inicio: datetime, fim: datetime, *, feriados=None, excecoes=None):
    return validar_horario_agenda(
        inicio,
        fim,
        DEFAULT_AGENDA_SEMANAL,
        feriados or [],
        excecoes or [],
    )


def test_segunda_de_manha_cabe_no_expediente():
    ok, _message = check(datetime(2026, 12, 14, 9, 0), datetime(2026, 12, 14, 9, 30))
    assert ok


def test_segunda_depois_das_14_fica_fora():
    ok, message = check(datetime(2026, 12, 14, 15, 0), datetime(2026, 12, 14, 15, 30))
    assert not ok
    assert "fora do funcionamento" in message


def test_domingo_esta_fechado():
    ok, message = check(datetime(2026, 12, 13, 9, 0), datetime(2026, 12, 13, 9, 30))
    assert not ok
    assert "Agenda fechada" in message


def test_feriado_fecha_o_dia():
    ok, message = check(
        datetime(2026, 12, 14, 9, 0),
        datetime(2026, 12, 14, 9, 30),
        feriados=[{"data": "2026-12-14", "descricao": "Feriado sintetico"}],
    )
    assert not ok
    assert "feriado" in message


def test_fim_antes_do_inicio_e_invalido():
    ok, message = check(datetime(2026, 12, 14, 10, 0), datetime(2026, 12, 14, 9, 0))
    assert not ok
    assert "fim precisa ser maior" in message
