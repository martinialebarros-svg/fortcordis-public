"""Agenda ativa por período, janelas operacionais, vizinhos, âncoras e preferências."""

from datetime import datetime, timedelta
from typing import Any, Optional

from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.core.agenda_config import DEFAULT_AGENDA_SEMANAL, obter_excecao_data, obter_feriado
from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.schemas.agenda_preferencia import AgendaPreferencia

from . import destinos, funcionamento, horarios, relacionados, reservas
from .constantes import JANELA_OPERACIONAL_ADJACENCIA_ANCORA_MIN


def _obter_janela_funcionamento_data(
    db: Session,
    data_iso: str,
) -> tuple[Optional[datetime], Optional[datetime], Optional[str]]:
    try:
        data_ref = agenda_api.datetime.strptime(data_iso, "%Y-%m-%d").date()
    except ValueError:
        return None, None, "Data invalida. Use o formato YYYY-MM-DD."

    agenda_semanal, agenda_feriados, agenda_excecoes = funcionamento._obter_regras_agenda(db)

    excecao = obter_excecao_data(data_ref, agenda_excecoes)
    if excecao is not None:
        if not bool(excecao.get("ativo", False)):
            motivo = str(excecao.get("motivo") or "").strip()
            detalhe = f" ({motivo})" if motivo else ""
            return None, None, f"Agenda fechada por excecao de data{detalhe}."
        hora_inicio = horarios._parse_hora_hhmm(str(excecao.get("inicio") or ""), "08:00")
        hora_fim = horarios._parse_hora_hhmm(str(excecao.get("fim") or ""), "18:00")
    else:
        feriado = obter_feriado(data_ref, agenda_feriados)
        if feriado:
            descricao = str(feriado.get("descricao") or "").strip()
            detalhe = f" ({descricao})" if descricao else ""
            return None, None, f"Agenda fechada em feriado{detalhe}."

        dia_key = str(data_ref.isoweekday())
        dia_cfg = agenda_semanal.get(dia_key) or DEFAULT_AGENDA_SEMANAL[dia_key]
        if not bool(dia_cfg.get("ativo", False)):
            return None, None, "Agenda fechada para este dia."
        fallback_dia = DEFAULT_AGENDA_SEMANAL.get(dia_key, {"inicio": "08:00", "fim": "14:00"})
        hora_inicio = horarios._parse_hora_hhmm(str(dia_cfg.get("inicio") or ""), str(fallback_dia["inicio"]))
        hora_fim = horarios._parse_hora_hhmm(str(dia_cfg.get("fim") or ""), str(fallback_dia["fim"]))

    if horarios._hora_para_minutos(hora_inicio) >= horarios._hora_para_minutos(hora_fim):
        return None, None, "Configuracao de agenda invalida para esta data."

    inicio = horarios._combine_date_hhmm(data_ref, hora_inicio)
    fim = horarios._combine_date_hhmm(data_ref, hora_fim)
    return inicio, fim, None


def _listar_agendamentos_ativos_periodo(
    db: Session,
    data_inicio_iso: str,
    data_fim_iso: str,
    *,
    agendamento_id_excluir: Optional[int] = None,
) -> list[dict]:
    data_sem_vazio = func.nullif(func.trim(Agendamento.data), "")
    query = (
        db.query(Agendamento)
        .filter(Agendamento.status.notin_(["Cancelado", "Expirado"]))
        .filter(
            or_(
                and_(
                    data_sem_vazio.isnot(None),
                    data_sem_vazio >= data_inicio_iso,
                    data_sem_vazio <= data_fim_iso,
                ),
                and_(
                    func.date(Agendamento.inicio) >= data_inicio_iso,
                    func.date(Agendamento.inicio) <= data_fim_iso,
                ),
            )
        )
    )
    if agendamento_id_excluir is not None:
        query = query.filter(Agendamento.id != agendamento_id_excluir)

    cache_clinicas: dict[int, Optional[Clinica]] = {}
    cache_tutores: dict[int, Optional[Tutor]] = {}
    cache_pacientes: dict[int, Optional[Paciente]] = {}
    registros: list[dict] = []
    for item in query.order_by(Agendamento.inicio.asc(), Agendamento.id.asc()).all():
        if reservas._status_efetivo_agendamento(item) == "Expirado":
            continue
        inicio_dt, fim_dt = horarios._intervalo_local_agendamento(item)
        if inicio_dt is None:
            continue

        if fim_dt is None or fim_dt <= inicio_dt:
            fim_dt = inicio_dt + timedelta(minutes=30)

        destino_operacional = destinos._resolver_destino_operacional_agendamento(
            db,
            item,
            cache_clinicas=cache_clinicas,
            cache_tutores=cache_tutores,
            cache_pacientes=cache_pacientes,
        )

        registros.append(
            {
                "id": item.id,
                "inicio": inicio_dt,
                "fim": fim_dt,
                "origem_atendimento": relacionados._normalizar_origem_atendimento(getattr(item, "origem_atendimento", None)),
                "clinica_id": item.clinica_id,
                "clinica_nome": (str(item.clinica or "").strip() or None),
                "tutor_id": getattr(item, "tutor_id", None),
                "servico_id": item.servico_id,
                "status": item.status,
                "destino_operacional": destino_operacional,
                "destino_operacional_label": destinos._rotulo_destino_operacional(destino_operacional),
            }
        )

    return registros


def _listar_agendamentos_ativos_do_dia(
    db: Session,
    data_iso: str,
    *,
    agendamento_id_excluir: Optional[int] = None,
) -> list[dict]:
    return _listar_agendamentos_ativos_periodo(
        db,
        data_iso,
        data_iso,
        agendamento_id_excluir=agendamento_id_excluir,
    )


def _obter_janela_funcionamento_cacheada(
    db: Session,
    data_iso: str,
    *,
    cache_janelas: Optional[dict[str, tuple[Optional[datetime], Optional[datetime], Optional[str]]]] = None,
) -> tuple[Optional[datetime], Optional[datetime], Optional[str]]:
    if cache_janelas is not None and data_iso in cache_janelas:
        return cache_janelas[data_iso]
    janela = _obter_janela_funcionamento_data(db, data_iso)
    if cache_janelas is not None:
        cache_janelas[data_iso] = janela
    return janela


def _filtrar_agendamentos_por_janela_funcionamento(
    db: Session,
    agendamentos: list[dict],
    *,
    cache_janelas: Optional[dict[str, tuple[Optional[datetime], Optional[datetime], Optional[str]]]] = None,
) -> list[dict]:
    filtrados: list[dict] = []
    for item in agendamentos:
        inicio_item = item.get("inicio")
        fim_item = item.get("fim")
        if not isinstance(inicio_item, agenda_api.datetime):
            continue
        if not isinstance(fim_item, agenda_api.datetime) or fim_item <= inicio_item:
            fim_item = inicio_item + timedelta(minutes=30)
        data_item_iso = inicio_item.date().isoformat()
        janela_inicio, janela_fim, _motivo = _obter_janela_funcionamento_cacheada(
            db,
            data_item_iso,
            cache_janelas=cache_janelas,
        )
        if janela_inicio is None or janela_fim is None:
            continue
        # Ignora legados fora da janela operacional ativa para evitar ancoras invalidas.
        if inicio_item < janela_inicio or fim_item > janela_fim:
            continue
        filtrados.append(item)
    return filtrados


def _obter_vizinhos_horario(
    agendamentos_dia: list[dict],
    inicio: datetime,
    fim: datetime,
) -> tuple[Optional[dict], Optional[dict]]:
    anterior = None
    proximo = None

    for item in agendamentos_dia:
        if item["fim"] <= inicio:
            anterior = item
            continue
        if item["inicio"] >= fim:
            proximo = item
            break
    return anterior, proximo


def _folga_cobre_deslocamento(
    folga_min: Optional[int],
    duracao_min: int,
    *,
    margem_min: int = 0,
) -> bool:
    if folga_min is None:
        return False
    return int(folga_min) >= int(duracao_min) + max(0, int(margem_min))


def _folga_necessaria_entre_destinos(
    origem: Optional[dict[str, Any]],
    destino: Optional[dict[str, Any]],
    *,
    deslocamento_min: int,
    margem_segura_min: int,
    transicao_mesmo_local_min: int,
    ancora_adjacente: bool,
) -> int:
    if destinos._destinos_operacionais_mesma_referencia(origem, destino):
        return max(0, transicao_mesmo_local_min)
    return max(0, deslocamento_min) + (0 if ancora_adjacente else max(0, margem_segura_min))


def _janela_preferencia(
    preferencia: Optional[AgendaPreferencia],
    inicio: datetime,
    fim: datetime,
) -> tuple[Optional[datetime], Optional[datetime]]:
    if preferencia is None:
        return inicio, fim
    if not preferencia.permite_data(inicio.date()):
        return None, None
    minuto_inicio, minuto_fim = preferencia.limites_horarios()
    meia_noite = inicio.replace(hour=0, minute=0, second=0, microsecond=0)
    inicio_restrito = max(inicio, meia_noite + timedelta(minutes=minuto_inicio))
    fim_restrito = min(fim, meia_noite + timedelta(minutes=minuto_fim))
    if inicio_restrito >= fim_restrito:
        return None, None
    return inicio_restrito, fim_restrito


def _destinos_mesma_regiao_ou_rota(
    destino_a: Optional[dict[str, Any]],
    destino_b: Optional[dict[str, Any]],
    *,
    tempo_deslocamento_min: Optional[int] = None,
    limite_rota_min: int = 0,
) -> bool:
    """Mesma região (cadastro/cidade/bairro/coordenadas) ou trecho curto da rota."""
    if not isinstance(destino_a, dict) or not isinstance(destino_b, dict):
        return False
    if destinos._destinos_operacionais_mesma_referencia(destino_a, destino_b):
        return True

    regiao_a = destinos._normalizar_localidade(destino_a.get("regiao_operacional"))
    regiao_b = destinos._normalizar_localidade(destino_b.get("regiao_operacional"))
    if regiao_a and regiao_b:
        if regiao_a == regiao_b:
            return True
    else:
        bairro_a = destinos._normalizar_localidade(destino_a.get("bairro"))
        bairro_b = destinos._normalizar_localidade(destino_b.get("bairro"))
        cidade_a = destinos._normalizar_localidade(destino_a.get("cidade"))
        cidade_b = destinos._normalizar_localidade(destino_b.get("cidade"))
        if bairro_a and bairro_b and bairro_a == bairro_b and (not cidade_a or not cidade_b or cidade_a == cidade_b):
            return True
        if destinos._destinos_operacionais_mesma_regiao(destino_a, destino_b):
            return True
        if cidade_a and cidade_b and cidade_a == cidade_b:
            estado_a = destinos._normalizar_localidade(destino_a.get("estado"))
            estado_b = destinos._normalizar_localidade(destino_b.get("estado"))
            if not estado_a or not estado_b or estado_a == estado_b:
                return True

    if (
        limite_rota_min > 0
        and tempo_deslocamento_min is not None
        and int(tempo_deslocamento_min) <= int(limite_rota_min)
    ):
        return True
    return False


def _prioridade_encaixe_sugestao(
    *,
    destino_base: Optional[dict[str, Any]],
    destino_anterior: Optional[dict[str, Any]],
    destino_proximo: Optional[dict[str, Any]],
    mesmo_local_prev: bool,
    mesmo_local_next: bool,
    folga_prev: Optional[int],
    folga_next: Optional[int],
    tempo_prev: int,
    tempo_next: int,
    transicao_mesmo_local_min: int,
    limite_rota_min: int,
) -> tuple[int, int]:
    """0 = mesma clínica, 1 = mesma região/rota, 2 = demais. Folga menor encaixa melhor."""
    melhor_prioridade = 2
    melhor_folga = 999999

    def _considerar(prioridade: int, folga: Optional[int], *, descontar_transicao: bool) -> None:
        nonlocal melhor_prioridade, melhor_folga
        if folga is None:
            return
        aperto = max(0, int(folga) - (max(0, int(transicao_mesmo_local_min)) if descontar_transicao else 0))
        if prioridade < melhor_prioridade or (prioridade == melhor_prioridade and aperto < melhor_folga):
            melhor_prioridade = prioridade
            melhor_folga = aperto

    if mesmo_local_prev:
        _considerar(0, folga_prev, descontar_transicao=True)
    if mesmo_local_next:
        _considerar(0, folga_next, descontar_transicao=True)
    if melhor_prioridade == 0:
        return melhor_prioridade, melhor_folga

    if isinstance(destino_anterior, dict) and _destinos_mesma_regiao_ou_rota(
        destino_anterior,
        destino_base,
        tempo_deslocamento_min=tempo_prev,
        limite_rota_min=limite_rota_min,
    ):
        _considerar(1, folga_prev, descontar_transicao=False)
    if isinstance(destino_proximo, dict) and _destinos_mesma_regiao_ou_rota(
        destino_base,
        destino_proximo,
        tempo_deslocamento_min=tempo_next,
        limite_rota_min=limite_rota_min,
    ):
        _considerar(1, folga_next, descontar_transicao=False)
    return melhor_prioridade, melhor_folga


def _ordenar_sugestoes_horario(
    sugestoes: list[dict[str, Any]],
    *,
    tem_agendamentos_no_dia: bool,
) -> None:
    if not tem_agendamentos_no_dia:
        sugestoes.sort(
            key=lambda item: (
                int(item.get("preferencia_ancora_ordem", 1)),
                (
                    int(item.get("espera_ancora_min"))
                    if item.get("espera_ancora_min") is not None
                    else 999999
                ),
                int(item.get("preferencia_ancora_adjacente_ordem", 1)),
                (
                    int(item.get("folga_ancora_adjacente_min"))
                    if item.get("folga_ancora_adjacente_min") is not None
                    else 999999
                ),
                item["score"],
                item["risco"],
                item["inicio"],
            )
        )
        return

    sugestoes.sort(
        key=lambda item: (
            int(item.get("prioridade_encaixe", 2)),
            (
                int(item.get("folga_encaixe_min"))
                if item.get("folga_encaixe_min") is not None
                else 999999
            ),
            item["inicio"],
        )
    )


def _vizinho_e_ancora_adjacente(
    vizinho: Optional[dict],
    destino_vizinho: Optional[dict[str, Any]],
    *,
    duracao_deslocamento_min: int,
    folga_min: Optional[int],
    limite_ancora_min: int,
    margem_segura_min: int,
) -> bool:
    if not isinstance(vizinho, dict) or not isinstance(destino_vizinho, dict):
        return False
    if not relacionados._status_conta_como_ancora(vizinho.get("status")):
        return False
    if not bool(destino_vizinho.get("localizacao_confiavel")):
        return False

    duracao = max(0, int(duracao_deslocamento_min or 0))
    if limite_ancora_min > 0 and duracao > int(limite_ancora_min):
        return False
    if not _folga_cobre_deslocamento(folga_min, duracao):
        return False

    # A mesma janela estreita vale na oferta e na escrita. Mudar a grade de
    # exibicao/busca nunca amplia uma excecao de rota.
    janela_adjacencia = JANELA_OPERACIONAL_ADJACENCIA_ANCORA_MIN + max(0, int(margem_segura_min))
    if janela_adjacencia > 0 and int(folga_min or 0) > janela_adjacencia:
        return False
    return True


def _marcar_slots_adjacentes_ancora(
    sugestoes: list[dict[str, Any]],
    ancoras_mesma_clinica: list[dict[str, Any]],
    *,
    margem_segura_min: int,
) -> None:
    # Here the margin is the configured transition at the same location.
    for sugestao in sugestoes:
        if isinstance(sugestao, dict):
            sugestao["adjacente_ancora"] = False
            sugestao["adjacencia_tipo"] = None

    if not sugestoes or not ancoras_mesma_clinica:
        return

    sugestoes_ordenadas: list[tuple[int, agenda_api.datetime, agenda_api.datetime]] = []
    for idx, sugestao in enumerate(sugestoes):
        if not isinstance(sugestao, dict):
            continue
        inicio_sugestao = horarios._to_local_naive(horarios._coerce_datetime(sugestao.get("inicio")))
        fim_sugestao = horarios._to_local_naive(horarios._coerce_datetime(sugestao.get("fim")))
        if inicio_sugestao is None or fim_sugestao is None:
            continue
        sugestoes_ordenadas.append((idx, inicio_sugestao, fim_sugestao))

    if not sugestoes_ordenadas:
        return

    sugestoes_ordenadas.sort(key=lambda item: item[1])
    marcacoes: dict[int, str] = {}

    for ancora in sorted(
        ancoras_mesma_clinica,
        key=lambda item: horarios._to_local_naive(horarios._coerce_datetime(item.get("inicio"))) or agenda_api.datetime.min,
    ):
        inicio_ancora = horarios._to_local_naive(horarios._coerce_datetime(ancora.get("inicio")))
        fim_ancora = horarios._to_local_naive(horarios._coerce_datetime(ancora.get("fim")))
        if inicio_ancora is None or fim_ancora is None:
            continue

        liberacao_ancora = fim_ancora + timedelta(minutes=max(0, int(margem_segura_min)))

        candidato_apos = next(
            (idx for idx, inicio_sugestao, _fim_sugestao in sugestoes_ordenadas if inicio_sugestao >= liberacao_ancora),
            None,
        )
        if candidato_apos is not None:
            marcacoes[candidato_apos] = "apos_ancora"

        for idx, _inicio_sugestao, fim_sugestao in reversed(sugestoes_ordenadas):
            if fim_sugestao <= inicio_ancora - timedelta(minutes=max(0, int(margem_segura_min))):
                marcacoes.setdefault(idx, "antes_ancora")
                break

    for idx, tipo in marcacoes.items():
        if idx < 0 or idx >= len(sugestoes):
            continue
        sugestao = sugestoes[idx]
        if not isinstance(sugestao, dict):
            continue
        sugestao["adjacente_ancora"] = True
        sugestao["adjacencia_tipo"] = tipo
