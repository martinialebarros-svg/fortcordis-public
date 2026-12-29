"""Orquestração de ofertas, métricas do funil e registro de encerramento."""

import re
from datetime import date, timedelta
from typing import Any, Optional

from fastapi import Depends, HTTPException, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.auditoria_evento import AuditoriaEvento
from app.models.servico import Servico
from app.models.tutor import Tutor
from app.models.user import User

from . import auditoria, destinos, horarios, operacao, relacionados
from .constantes import (
    ASSISTENTE_BUSCA_DIA_VAZIO_EXTRA_MAX_DIAS,
    ASSISTENTE_BUSCA_PROGRESSIVA_MAX_DIAS,
    ASSISTENTE_HIERARQUIA_MAX_DATAS,
    ASSISTENTE_HIERARQUIA_MAX_ITENS_POR_DATA,
    LOCAL_TZ,
    ORIGEM_ATENDIMENTO_DOMICILIAR,
    ORIGEM_ATENDIMENTO_PADRAO,
)
from .modelos import (
    AssistenteEncerramentoPayload,
    AssistenteOfertaPayload,
    SugestaoHorarioPayload,
    SugestaoProximidadePayload,
)


def _classificar_panorama_data_assistente(resposta_panorama: Optional[dict[str, Any]]) -> str:
    if not isinstance(resposta_panorama, dict):
        return "sem_oferta"

    items = resposta_panorama.get("items")
    items_lista = items if isinstance(items, list) else []
    if not items_lista:
        return "sem_oferta"

    tem_ancora_mesma_clinica = bool(resposta_panorama.get("tem_ancora_mesma_clinica_no_dia"))
    if tem_ancora_mesma_clinica and any(
        bool(item.get("adjacente_ancora")) for item in items_lista if isinstance(item, dict)
    ):
        return "ancora"

    if any(bool(item.get("adjacente_regiao")) for item in items_lista if isinstance(item, dict)):
        return "ancora"

    if not bool(resposta_panorama.get("tem_agendamentos_no_dia")):
        return "data_vazia"

    return "operacional"


def _selecionar_items_hierarquia_data_assistente(
    resposta_panorama: Optional[dict[str, Any]],
    *,
    categoria: str,
) -> list[dict[str, Any]]:
    if not isinstance(resposta_panorama, dict):
        return []

    items = resposta_panorama.get("items")
    items_lista = [item for item in items if isinstance(item, dict)] if isinstance(items, list) else []
    if categoria == "ancora":
        adjacentes = [
            item
            for item in items_lista
            if bool(item.get("adjacente_ancora")) or bool(item.get("adjacente_regiao"))
        ]
        if adjacentes:
            return adjacentes
    return items_lista


def orquestrar_ofertas_assistente(
    payload: AssistenteOfertaPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Orquestra politica de oferta + sugestao de proximidade + panorama de horarios em resposta unica."""
    origem_atendimento = relacionados._normalizar_origem_atendimento(payload.origem_atendimento)
    data_referencia = horarios._extract_date_filter(payload.data) if payload.data else horarios._agora(LOCAL_TZ).date().isoformat()
    if not data_referencia:
        raise HTTPException(status_code=422, detail="Data invalida. Use o formato YYYY-MM-DD.")
    try:
        data_referencia_ref = agenda_api.datetime.strptime(data_referencia, "%Y-%m-%d").date()
    except ValueError:
        data_referencia_ref = horarios._agora(LOCAL_TZ).date()
    data_contato = (
        horarios._extract_date_filter(payload.data_contato)
        if payload.data_contato
        else horarios._agora(LOCAL_TZ).date().isoformat()
    )
    if not data_contato:
        data_contato = horarios._agora(LOCAL_TZ).date().isoformat()

    resposta_proximidade = agenda_api.sugerir_agendamento_proximo(
        payload=SugestaoProximidadePayload(
            preferencia=payload.preferencia,
            origem_atendimento=origem_atendimento,
            clinica_id=payload.clinica_id,
            tutor_id=payload.tutor_id,
            data=data_referencia,
            data_contato=data_contato,
            servico_id=payload.servico_id,
            duracao_minutos=payload.duracao_minutos,
            intervalo_minutos=payload.intervalo_minutos,
            limite_sugestoes_operacionais=payload.limite,
            perfil_deslocamento=payload.perfil_deslocamento,
            limite_minutos=payload.limite_minutos,
            ignorar_agendamento_id=payload.ignorar_agendamento_id,
            incluir_mesma_clinica=payload.incluir_mesma_clinica,
            janela_dias_proximidade=payload.janela_dias_proximidade,
        ),
        db=db,
        current_user=current_user,
    )

    politica_oferta = (
        resposta_proximidade.get("politica_oferta")
        if isinstance(resposta_proximidade, dict) and isinstance(resposta_proximidade.get("politica_oferta"), dict)
        else {}
    )
    data_proximidade = (
        str(((resposta_proximidade or {}).get("item") or {}).get("data") or "").strip()
        if isinstance(resposta_proximidade, dict)
        else ""
    )
    datas_preferenciais = [
        str(item).strip()
        for item in (politica_oferta.get("datas_preferenciais") or [])
        if isinstance(item, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", item.strip())
    ]
    politica_distante_baixa = bool(politica_oferta.get("distante_base")) and bool(politica_oferta.get("baixa_frequencia"))
    sugestao_proximidade_aderente = bool((resposta_proximidade or {}).get("sugerir")) and bool(data_proximidade)

    data_base = data_referencia
    origem_data_automatica = "manual"
    candidatos_data_base: list[tuple[str, str]] = []
    datas_tentadas_panorama: list[str] = []

    def _adicionar_candidato_data(data_candidata: Optional[str], origem: str) -> None:
        data_txt = str(data_candidata or "").strip()
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", data_txt):
            return
        if payload.preferencia and not payload.preferencia.permite_data(data_txt):
            return
        if any(data_txt == data_existente for data_existente, _ in candidatos_data_base):
            return
        candidatos_data_base.append((data_txt, origem))

    periodo_explicito = bool(payload.preferencia and payload.preferencia.data_inicio)
    if periodo_explicito:
        cursor_preferencia = date.fromisoformat(payload.preferencia.data_inicio)
        fim_preferencia = date.fromisoformat(payload.preferencia.data_fim)
        while cursor_preferencia <= fim_preferencia:
            _adicionar_candidato_data(cursor_preferencia.isoformat(), "preferencia")
            cursor_preferencia += timedelta(days=1)
    elif politica_distante_baixa and datas_preferenciais:
        if sugestao_proximidade_aderente:
            _adicionar_candidato_data(data_proximidade, "proximidade")
        for data_preferencial in datas_preferenciais:
            _adicionar_candidato_data(data_preferencial, "politica")
        _adicionar_candidato_data(data_referencia, "manual")
    elif sugestao_proximidade_aderente:
        _adicionar_candidato_data(data_proximidade, "proximidade")
        _adicionar_candidato_data(data_referencia, "manual")
    else:
        _adicionar_candidato_data(data_referencia, "manual")

    if not candidatos_data_base:
        _adicionar_candidato_data(data_referencia, "manual")

    resposta_panorama = {"ok": True, "items": [], "motivo": "", "itens_ignorados_janela": 0}
    panoramas_consultados: list[dict[str, Any]] = []
    cache_panorama_por_data: dict[str, dict[str, Any]] = {}
    limite_total = max(1, min(50, int(payload.limite)))

    def _consultar_panorama_data(data_candidata: str, origem_candidata: str) -> dict[str, Any]:
        nonlocal resposta_panorama
        if data_candidata in cache_panorama_por_data:
            return cache_panorama_por_data[data_candidata]

        resposta_tentativa = agenda_api.sugerir_horarios_agenda(
            payload=SugestaoHorarioPayload(
                preferencia=payload.preferencia,
                data=data_candidata,
                origem_atendimento=origem_atendimento,
                clinica_id=payload.clinica_id,
                tutor_id=payload.tutor_id,
                servico_id=payload.servico_id,
                duracao_minutos=payload.duracao_minutos,
                intervalo_minutos=payload.intervalo_minutos,
                limite=payload.limite,
                perfil_deslocamento=payload.perfil_deslocamento,
                ignorar_agendamento_id=payload.ignorar_agendamento_id,
            ),
            db=db,
            current_user=current_user,
        )
        datas_tentadas_panorama.append(data_candidata)
        resposta_panorama = resposta_tentativa if isinstance(resposta_tentativa, dict) else resposta_panorama
        categoria = _classificar_panorama_data_assistente(resposta_panorama)
        registro = {
            "data": data_candidata,
            "origem": origem_candidata,
            "categoria": categoria,
            "resposta": resposta_panorama,
            "items_hierarquia": _selecionar_items_hierarquia_data_assistente(
                resposta_panorama,
                categoria=categoria,
            ),
        }
        cache_panorama_por_data[data_candidata] = registro
        panoramas_consultados.append(registro)
        return registro

    def _selecionar_datas_hierarquia() -> list[dict[str, Any]]:
        selecoes: list[dict[str, Any]] = []
        datas_escolhidas: set[str] = set()

        def _adicionar_registros(categoria_alvo: str, limite_categoria: int) -> None:
            if limite_categoria <= 0:
                return
            adicionados = 0
            for registro in panoramas_consultados:
                if registro.get("categoria") != categoria_alvo:
                    continue
                data_registro = str(registro.get("data") or "").strip()
                if not data_registro or data_registro in datas_escolhidas:
                    continue
                items_hierarquia = registro.get("items_hierarquia")
                if not isinstance(items_hierarquia, list) or not items_hierarquia:
                    continue
                selecoes.append(registro)
                datas_escolhidas.add(data_registro)
                adicionados += 1
                if adicionados >= limite_categoria or len(selecoes) >= ASSISTENTE_HIERARQUIA_MAX_DATAS:
                    break

        possui_data_vazia_disponivel = any(
            registro.get("categoria") == "data_vazia"
            and isinstance(registro.get("items_hierarquia"), list)
            and bool(registro.get("items_hierarquia"))
            for registro in panoramas_consultados
        )

        _adicionar_registros("ancora", 2)
        vagas_restantes = max(0, ASSISTENTE_HIERARQUIA_MAX_DATAS - len(selecoes))
        reserva_data_vazia = 1 if possui_data_vazia_disponivel and vagas_restantes > 0 else 0
        limite_operacional = max(0, vagas_restantes - reserva_data_vazia)
        if limite_operacional > 0:
            _adicionar_registros("operacional", limite_operacional)
        _adicionar_registros("data_vazia", 1)
        if len(selecoes) < ASSISTENTE_HIERARQUIA_MAX_DATAS:
            _adicionar_registros("operacional", ASSISTENTE_HIERARQUIA_MAX_DATAS)
        return selecoes[:ASSISTENTE_HIERARQUIA_MAX_DATAS]

    for data_candidata, origem_candidata in candidatos_data_base:
        _consultar_panorama_data(data_candidata, origem_candidata)

    selecoes_hierarquia = _selecionar_datas_hierarquia()
    hoje_local_ref = horarios._agora(LOCAL_TZ).date()
    datas_tentadas_set = set(datas_tentadas_panorama)
    if not periodo_explicito and data_referencia_ref >= hoje_local_ref:
        datas_candidatas_ref: list[date] = []
        for data_candidata, _origem in candidatos_data_base:
            try:
                datas_candidatas_ref.append(agenda_api.datetime.strptime(data_candidata, "%Y-%m-%d").date())
            except ValueError:
                continue

        data_cursor = max(datas_candidatas_ref) if datas_candidatas_ref else data_referencia_ref
        data_inicio_intervalo = min(datas_candidatas_ref) if datas_candidatas_ref else data_referencia_ref
        if data_inicio_intervalo < data_cursor:
            data_intervalo = data_inicio_intervalo
            while data_intervalo <= data_cursor:
                data_intervalo_iso = data_intervalo.isoformat()
                if data_intervalo_iso not in datas_tentadas_set:
                    _consultar_panorama_data(data_intervalo_iso, "intervalo_candidatos")
                    datas_tentadas_set.add(data_intervalo_iso)
                data_intervalo = data_intervalo + timedelta(days=1)
            selecoes_hierarquia = _selecionar_datas_hierarquia()

        dias_busca_progressiva = 0

        while len(selecoes_hierarquia) < 2 and dias_busca_progressiva < ASSISTENTE_BUSCA_PROGRESSIVA_MAX_DIAS:
            dias_busca_progressiva += 1
            data_cursor = data_cursor + timedelta(days=1)
            data_cursor_iso = data_cursor.isoformat()
            if data_cursor_iso in datas_tentadas_set:
                continue

            _consultar_panorama_data(data_cursor_iso, "progressao_dias")
            datas_tentadas_set.add(data_cursor_iso)
            selecoes_hierarquia = _selecionar_datas_hierarquia()

        possui_data_vazia = any(item.get("categoria") == "data_vazia" for item in selecoes_hierarquia)
        dias_busca_vazio = 0
        while (
            len(selecoes_hierarquia) < ASSISTENTE_HIERARQUIA_MAX_DATAS
            and not possui_data_vazia
            and dias_busca_progressiva < ASSISTENTE_BUSCA_PROGRESSIVA_MAX_DIAS
            and dias_busca_vazio < ASSISTENTE_BUSCA_DIA_VAZIO_EXTRA_MAX_DIAS
        ):
            dias_busca_progressiva += 1
            dias_busca_vazio += 1
            data_cursor = data_cursor + timedelta(days=1)
            data_cursor_iso = data_cursor.isoformat()
            if data_cursor_iso in datas_tentadas_set:
                continue

            _consultar_panorama_data(data_cursor_iso, "progressao_dias")
            datas_tentadas_set.add(data_cursor_iso)
            selecoes_hierarquia = _selecionar_datas_hierarquia()
            possui_data_vazia = any(item.get("categoria") == "data_vazia" for item in selecoes_hierarquia)

    if selecoes_hierarquia:
        data_base = str(selecoes_hierarquia[0].get("data") or data_referencia)
        origem_data_automatica = str(selecoes_hierarquia[0].get("origem") or "manual")

    if origem_data_automatica == "proximidade":
        prefixo_mensagem = "Sugestoes calculadas automaticamente com base no agendamento proximo."
    elif origem_data_automatica == "politica":
        prefixo_mensagem = "Sugestoes calculadas automaticamente conforme politica de oferta (rota/frequencia)."
    elif origem_data_automatica == "progressao_dias":
        prefixo_mensagem = "Sugestoes calculadas automaticamente apos busca progressiva nos dias seguintes."
    else:
        prefixo_mensagem = ""

    items_panorama: list[dict[str, Any]] = []
    datas_hierarquizadas: list[dict[str, Any]] = []
    resposta_panorama_base = resposta_panorama
    itens_ignorados_janela_total = 0
    if selecoes_hierarquia:
        resposta_panorama_base = (
            selecoes_hierarquia[0].get("resposta")
            if isinstance(selecoes_hierarquia[0].get("resposta"), dict)
            else resposta_panorama
        )
        restante_total = limite_total
        for ordem, registro in enumerate(selecoes_hierarquia, start=1):
            if restante_total <= 0:
                break
            resposta_registro = registro.get("resposta")
            if isinstance(resposta_registro, dict):
                itens_ignorados_janela_total += int(resposta_registro.get("itens_ignorados_janela") or 0)
            items_hierarquia = registro.get("items_hierarquia")
            items_lista = items_hierarquia if isinstance(items_hierarquia, list) else []
            limite_data = min(ASSISTENTE_HIERARQUIA_MAX_ITENS_POR_DATA, restante_total)
            selecionados_data: list[dict[str, Any]] = []
            for item in items_lista[:limite_data]:
                if not isinstance(item, dict):
                    continue
                item_saida = dict(item)
                item_saida["hierarquia_data_ordem"] = ordem
                item_saida["hierarquia_data_categoria"] = registro.get("categoria")
                item_saida["hierarquia_data_origem"] = registro.get("origem")
                item_saida["hierarquia_data"] = registro.get("data")
                items_panorama.append(item_saida)
                selecionados_data.append(item_saida)
                restante_total -= 1
                if restante_total <= 0:
                    break
            datas_hierarquizadas.append(
                {
                    "ordem": ordem,
                    "data": registro.get("data"),
                    "categoria": registro.get("categoria"),
                    "origem": registro.get("origem"),
                    "total_itens": len(selecionados_data),
                }
            )

        resposta_panorama = dict(resposta_panorama_base) if isinstance(resposta_panorama_base, dict) else {"ok": True}
        resposta_panorama["data"] = data_base
        resposta_panorama["items"] = items_panorama
        resposta_panorama["total_encontrados"] = len(items_panorama)
        resposta_panorama["itens_ignorados_janela"] = itens_ignorados_janela_total
        resposta_panorama["datas_hierarquizadas"] = datas_hierarquizadas
    else:
        items_panorama = resposta_panorama.get("items") if isinstance(resposta_panorama, dict) else []
        items_panorama = items_panorama if isinstance(items_panorama, list) else []
        if isinstance(resposta_panorama, dict):
            resposta_panorama["datas_hierarquizadas"] = []

    motivo_panorama = str((resposta_panorama or {}).get("motivo") or "").strip() if isinstance(resposta_panorama, dict) else ""
    if not items_panorama and payload.preferencia is not None:
        mensagem_panorama = "Nenhum horario encontrado dentro da preferencia informada. Ajuste a preferencia para consultar outras opcoes."
    elif not items_panorama:
        mensagem_panorama = f"{prefixo_mensagem} {motivo_panorama or 'Nenhum horario operacional encontrado para essa data.'}".strip()
    elif len(datas_hierarquizadas) > 1:
        descricoes_hierarquia = []
        for item in datas_hierarquizadas:
            data_item = str(item.get("data") or "").strip()
            categoria_item = str(item.get("categoria") or "").strip()
            if categoria_item == "ancora":
                sufixo = "encaixe adjacente na rota"
            elif categoria_item == "data_vazia":
                sufixo = "agenda vazia"
            else:
                sufixo = "agenda operacional"
            descricoes_hierarquia.append(f"{int(item.get('ordem') or 0)}) {data_item} - {sufixo}")
        mensagem_panorama = f"{prefixo_mensagem} Panorama priorizado em {len(datas_hierarquizadas)} datas: {'; '.join(descricoes_hierarquia)}.".strip()
    elif all(not item.get("anterior") and not item.get("proximo") for item in items_panorama if isinstance(item, dict)):
        mensagem_panorama = f"{prefixo_mensagem} Nao ha agendamentos vizinhos nesta data; por isso o deslocamento pode aparecer como 0 min.".strip()
    else:
        mensagem_panorama = prefixo_mensagem.strip()

    agenda_api._registrar_evento_funil_assistente(
        current_user=current_user,
        request=request,
        evento="ASSISTENTE_AGENDA_OFERTA_GERADA",
        detalhes={
            "clinica_id": payload.clinica_id,
            "servico_id": payload.servico_id,
            "perfil_usuario": "admin" if operacao._usuario_tem_papel(current_user, "admin") else "nao_admin",
            "data_referencia": data_referencia,
            "data_base": data_base,
            "origem_data_automatica": origem_data_automatica,
            "datas_tentadas_panorama": datas_tentadas_panorama,
            "datas_hierarquizadas": datas_hierarquizadas,
            "total_sugestoes": len(items_panorama),
            "houve_sugestao_proximidade": bool((resposta_proximidade or {}).get("item")),
        },
    )

    return {
        "ok": True,
        "clinica_id": payload.clinica_id,
        "data_referencia": data_referencia,
        "data_contato": data_contato,
        "data_base": data_base,
        "origem_data_automatica": origem_data_automatica,
        "politica_oferta": politica_oferta,
        "sugestao_proximidade": resposta_proximidade,
        "panorama_ofertas": resposta_panorama,
        "mensagem_panorama": mensagem_panorama,
    }


def obter_metricas_funil_assistente(
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Consolida metricas do funil do assistente por etapa, perfil e clinica."""
    if not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(status_code=403, detail="Apenas administradores podem consultar metricas do assistente.")

    data_inicio_iso = horarios._extract_date_filter(data_inicio) if data_inicio else None
    data_fim_iso = horarios._extract_date_filter(data_fim) if data_fim else None
    if data_inicio and not data_inicio_iso:
        raise HTTPException(status_code=422, detail="Data inicial invalida. Use YYYY-MM-DD.")
    if data_fim and not data_fim_iso:
        raise HTTPException(status_code=422, detail="Data final invalida. Use YYYY-MM-DD.")

    acoes_funil = {
        "ASSISTENTE_AGENDA_OFERTA_GERADA": "oferta_gerada",
        "ASSISTENTE_AGENDA_ACEITE": "aceite",
        "ASSISTENTE_AGENDA_SEM_OPCAO": "sem_opcao",
        "ASSISTENTE_AGENDA_SOLICITACAO_EXCECAO": "solicitacao_excecao",
        "ASSISTENTE_AGENDA_EXCECAO_CONCEDIDA": "excecao_concedida",
        "ASSISTENTE_AGENDA_ENCERRADO_SEM_AGENDAMENTO": "encerramento",
    }

    query = db.query(AuditoriaEvento).filter(
        AuditoriaEvento.modulo == "agenda",
        AuditoriaEvento.entidade == "assistente_agendamento",
        AuditoriaEvento.acao.in_(list(acoes_funil.keys())),
    )
    if data_inicio_iso:
        query = query.filter(func.date(AuditoriaEvento.created_at) >= data_inicio_iso)
    if data_fim_iso:
        query = query.filter(func.date(AuditoriaEvento.created_at) <= data_fim_iso)

    eventos = query.order_by(AuditoriaEvento.created_at.asc(), AuditoriaEvento.id.asc()).all()

    totais_por_etapa: dict[str, int] = {etapa: 0 for etapa in acoes_funil.values()}
    por_perfil: dict[str, dict[str, int]] = {}
    por_clinica: dict[str, dict[str, Any]] = {}
    serie_diaria: dict[str, dict[str, int]] = {}

    for row in eventos:
        etapa = acoes_funil.get(str(row.acao or "").strip())
        if not etapa:
            continue
        detalhes = auditoria._parse_detalhes_auditoria(getattr(row, "detalhes_json", None))
        perfil = str(detalhes.get("perfil_usuario") or detalhes.get("perfil") or "nao_informado").strip() or "nao_informado"
        clinica_id_raw = detalhes.get("clinica_id")
        clinica_id = str(clinica_id_raw) if clinica_id_raw not in (None, "", 0, "0") else "nao_informada"
        clinica_nome = str(detalhes.get("clinica_nome") or "Nao informada")
        data_evento = auditoria._extrair_data_evento_local(getattr(row, "created_at", None)) or "sem_data"

        totais_por_etapa[etapa] = int(totais_por_etapa.get(etapa, 0)) + 1

        bucket_perfil = por_perfil.setdefault(perfil, {nome: 0 for nome in acoes_funil.values()})
        bucket_perfil[etapa] = int(bucket_perfil.get(etapa, 0)) + 1

        bucket_clinica = por_clinica.setdefault(
            clinica_id,
            {
                "clinica_id": None if clinica_id == "nao_informada" else clinica_id_raw,
                "clinica_nome": clinica_nome,
                "eventos": {nome: 0 for nome in acoes_funil.values()},
            },
        )
        bucket_clinica["eventos"][etapa] = int(bucket_clinica["eventos"].get(etapa, 0)) + 1

        bucket_dia = serie_diaria.setdefault(data_evento, {nome: 0 for nome in acoes_funil.values()})
        bucket_dia[etapa] = int(bucket_dia.get(etapa, 0)) + 1

    return {
        "ok": True,
        "periodo": {
            "data_inicio": data_inicio_iso,
            "data_fim": data_fim_iso,
        },
        "totais_por_etapa": totais_por_etapa,
        "por_perfil": por_perfil,
        "por_clinica": sorted(por_clinica.values(), key=lambda item: str(item.get("clinica_nome") or "")),
        "serie_diaria": [
            {"data": data_ref, "eventos": serie_diaria[data_ref]}
            for data_ref in sorted(serie_diaria.keys())
        ],
    }


def registrar_encerramento_assistente(
    payload: AssistenteEncerramentoPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Registra desfechos estruturados do assistente guiado sem criar agendamento."""
    motivo = str(payload.motivo or "").strip()
    if len(motivo) < 5:
        raise HTTPException(status_code=422, detail="Motivo deve ter ao menos 5 caracteres.")

    def _parse_data_yyyy_mm_dd(raw_value: Optional[str], field_label: str) -> Optional[str]:
        raw = str(raw_value or "").strip()
        if not raw:
            return None
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
            raise HTTPException(
                status_code=422,
                detail=f"{field_label} invalida. Use o formato YYYY-MM-DD.",
            )
        try:
            return agenda_api.datetime.strptime(raw, "%Y-%m-%d").date().isoformat()
        except ValueError:
            raise HTTPException(
                status_code=422,
                detail=f"{field_label} invalida. Use o formato YYYY-MM-DD.",
            )

    data_referencia = _parse_data_yyyy_mm_dd(payload.data_referencia, "Data de referencia")
    data_contato = _parse_data_yyyy_mm_dd(payload.data_contato, "Data de contato")
    contexto = payload.contexto if isinstance(payload.contexto, dict) else {}
    try:
        total_sugestoes = int(contexto.get("total_sugestoes", 0) or 0)
    except (TypeError, ValueError):
        total_sugestoes = 0
    if total_sugestoes < 1:
        raise HTTPException(
            status_code=422,
            detail="Para registrar recusa sem agendamento, e obrigatorio ter ao menos 1 oferta exibida.",
        )

    origem_atendimento = relacionados._normalizar_origem_atendimento(
        payload.origem_atendimento or (ORIGEM_ATENDIMENTO_DOMICILIAR if payload.tutor_id else ORIGEM_ATENDIMENTO_PADRAO)
    )
    if origem_atendimento == ORIGEM_ATENDIMENTO_DOMICILIAR:
        tutor = db.query(Tutor).filter(Tutor.id == int(payload.tutor_id or 0)).first() if payload.tutor_id else None
        clinica_nome = destinos._rotulo_destino_operacional(
            destinos._criar_destino_operacional_tutor(tutor, fallback_nome=destinos._nome_tutor_por_id(db, payload.tutor_id))
        )
    else:
        clinica_nome = destinos._nome_clinica_por_id(db, payload.clinica_id) if payload.clinica_id else "Nao informada"
    servico_nome = "Nao informado"
    if payload.servico_id:
        servico = db.query(Servico).filter(Servico.id == payload.servico_id).first()
        if servico and servico.nome:
            servico_nome = str(servico.nome).strip()

    eh_admin = bool(current_user.tem_papel("admin"))
    tipo = payload.tipo
    if tipo == "solicitacao_excecao":
        acao = "ASSISTENTE_AGENDA_SOLICITACAO_EXCECAO"
        descricao = (
            "Assistente de agenda sem oferta aderente: solicitacao de excecao registrada "
            f"({clinica_nome} | servico: {servico_nome})."
        )
        mensagem = "Solicitacao de excecao registrada com sucesso."
    else:
        acao = "ASSISTENTE_AGENDA_ENCERRADO_SEM_AGENDAMENTO"
        descricao = (
            "Assistente de agenda encerrado sem agendamento "
            f"({clinica_nome} | servico: {servico_nome})."
        )
        mensagem = "Encerramento sem agendamento registrado com sucesso."

    agenda_api.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="assistente_agendamento",
        acao=acao,
        descricao=descricao,
        detalhes={
            "tipo": tipo,
            "motivo": motivo,
            "origem_atendimento": origem_atendimento,
            "clinica_id": payload.clinica_id,
            "clinica_nome": clinica_nome,
            "tutor_id": payload.tutor_id,
            "destino_operacional": clinica_nome,
            "servico_id": payload.servico_id,
            "servico_nome": servico_nome,
            "data_referencia": data_referencia,
            "data_contato": data_contato,
            "perfil_usuario": "admin" if eh_admin else "nao_admin",
            "contexto": contexto,
        },
        request=request,
    )
    agenda_api._registrar_evento_funil_assistente(
        current_user=current_user,
        request=request,
        evento="ASSISTENTE_AGENDA_SEM_OPCAO",
        detalhes={
            "origem_atendimento": origem_atendimento,
            "clinica_id": payload.clinica_id,
            "tutor_id": payload.tutor_id,
            "destino_operacional": clinica_nome,
            "servico_id": payload.servico_id,
            "perfil_usuario": "admin" if eh_admin else "nao_admin",
            "tipo_desfecho": tipo,
            "motivo": motivo,
            "data_referencia": data_referencia,
            "data_contato": data_contato,
        },
    )

    return {
        "ok": True,
        "tipo": tipo,
        "mensagem": mensagem,
    }
