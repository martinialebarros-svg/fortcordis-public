"""Criação, edição e exclusão de agendamentos."""

from typing import Optional

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.core.agenda_permissions import usuario_pode_excluir_agendamento
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.laudo import Laudo
from app.models.user import User
from app.schemas.agendamento import AgendamentoCreate, AgendamentoUpdate
from app.services.agenda_sobreposicao import (
    ler_concessao as ler_concessao_sobreposicao,
)
from app.services.agenda_sobreposicao import (
    validar_pedido as validar_pedido_sobreposicao,
)

from . import (
    auditoria,
    consultas,
    destinos,
    excecoes,
    funcionamento,
    horarios,
    operacao,
    realtime,
    relacionados,
    reservas,
    validacao_deslocamento,
)
from .constantes import LOCAL_TZ, ORIGEM_ATENDIMENTO_DOMICILIAR


def criar_agendamento(
    agendamento: AgendamentoCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cria novo agendamento"""
    agenda_api._adquirir_lock_escrita_agenda(db)
    from app.services.whatsapp_bot_pedido_agenda import iniciar, vincular
    pedido, existente = iniciar(db, agendamento, current_user)
    if existente is not None:
        return consultas._serialize_agendamento(existente, **relacionados._fetch_related_names(db, existente))

    confirmacao_sobreposicao = validar_pedido_sobreposicao(agendamento, current_user)
    override_conflito_deslocamento = bool(agendamento.confirmar_conflito_deslocamento)
    confirmou_slot_reserva_expirada = bool(
        getattr(agendamento, "confirmar_slot_reserva_expirada", False)
    )
    confirmar_agenda_fechada = bool(getattr(agendamento, "confirmar_agenda_fechada", False))
    excecao_operacional_concedida = bool(getattr(agendamento, "excecao_operacional_concedida", False))
    motivo_excecao_operacional = str(getattr(agendamento, "motivo_excecao_operacional", "") or "").strip()
    motivo_excecao_deslocamento = str(getattr(agendamento, "motivo_excecao_deslocamento", "") or "").strip()
    if override_conflito_deslocamento and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(
            status_code=403,
            detail="Somente administradores podem confirmar excecao de conflito operacional.",
        )
    if confirmar_agenda_fechada and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(
            status_code=403,
            detail="Somente administradores podem confirmar agendamento com a agenda fechada.",
        )
    if excecao_operacional_concedida and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(
            status_code=403,
            detail="Somente administradores podem conceder excecao operacional da agenda.",
        )
    if excecao_operacional_concedida and not motivo_excecao_operacional:
        raise HTTPException(
            status_code=422,
            detail="Informe o motivo da excecao operacional concedida.",
        )

    now = horarios._agora()
    db_agendamento = Agendamento(
        **agendamento.model_dump(
            exclude={
                "pedido_whatsapp_id", "pedido_whatsapp_versao", "pedido_whatsapp_divergencia_confirmada",
                "confirmar_sobreposicao", "escopo_sobreposicao_confirmado", "motivo_excecao_sobreposicao",
                "confirmar_conflito_deslocamento",
                "confirmar_slot_reserva_expirada",
                "confirmar_agenda_fechada",
                "excecao_operacional_concedida",
                "motivo_excecao_operacional",
                "motivo_excecao_deslocamento",
            }
        )
    )
    db_agendamento.status = relacionados._normalizar_status_agendamento(db_agendamento.status)
    if db_agendamento.status == "Reservado" and not db_agendamento.paciente_id:
        # Reservas podem existir antes da identificacao do paciente. Persista
        # NULL: o sentinela 0 viola a FK fk_agenda_paciente no PostgreSQL.
        db_agendamento.paciente_id = None
    db_agendamento.inicio = horarios._coerce_datetime(db_agendamento.inicio)
    db_agendamento.fim = horarios._coerce_datetime(db_agendamento.fim)
    db_agendamento.reserva_expira_em = horarios._coerce_datetime(db_agendamento.reserva_expira_em)
    db_agendamento.criado_por_id = current_user.id
    db_agendamento.criado_por_nome = current_user.nome
    db_agendamento.criado_em = now
    db_agendamento.created_at = now
    db_agendamento.updated_at = now
    destinos._validar_regras_origem_agendamento(db, db_agendamento, contexto="salvar o agendamento")

    operacao._apply_service_duration_if_needed(db, db_agendamento, force_from_service=True)
    reservas._validar_prazo_reserva(db_agendamento)
    motivo_agenda_fechada = agenda_api._validar_agendamento_no_funcionamento(
        db,
        db_agendamento,
        permitir_excecao_agenda_fechada=confirmar_agenda_fechada,
    )
    if motivo_agenda_fechada:
        db_agendamento.excecao_agenda_fechada_escopo = funcionamento._escopo_excecao_agenda_fechada(db_agendamento)
    reservas_expiradas_revisadas = agenda_api._validar_slot_disponivel(
        db,
        db_agendamento,
        confirmar_slot_reserva_expirada=confirmou_slot_reserva_expirada,
        **confirmacao_sobreposicao,
    )
    bypass_deslocamento = agenda_api._validar_deslocamento_agendamento(
        db,
        db_agendamento,
        confirmar_conflito_deslocamento=override_conflito_deslocamento,
    )
    if bypass_deslocamento and bypass_deslocamento.get("origem") == "confirmacao_admin":
        excecoes._conceder_excecao_deslocamento(
            db_agendamento,
            current_user=current_user,
            motivo=motivo_excecao_deslocamento or motivo_excecao_operacional,
        )
    operacao._fill_data_hora_from_inicio(db_agendamento)
    related = relacionados._fetch_related_names(db, db_agendamento)
    relacionados._sync_denormalized_fields(db_agendamento, related)
    agenda_api._validar_paciente_tutor_para_status(
        db,
        db_agendamento,
        status_destino=db_agendamento.status,
        related=related,
    )

    db.add(db_agendamento)
    vincular(db, pedido, db_agendamento, current_user)
    agenda_api._commit_agenda_write(db)
    db.refresh(db_agendamento)
    contexto = auditoria._contexto_agendamento_auditoria(db_agendamento, related)

    agenda_api.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="agendamento",
        entidade_id=db_agendamento.id,
        acao="AGENDAMENTO_CRIADO",
        descricao=f"Agendamento criado - {auditoria._descricao_contexto_agendamento(contexto)}",
        detalhes={
            "paciente_id": db_agendamento.paciente_id,
            "tutor_id": getattr(db_agendamento, "tutor_id", None),
            "clinica_id": db_agendamento.clinica_id,
            "servico_id": db_agendamento.servico_id,
            "status": db_agendamento.status,
            "origem_atendimento": relacionados._normalizar_origem_atendimento(getattr(db_agendamento, "origem_atendimento", None)),
            "excecao_sobreposicao": ler_concessao_sobreposicao(db_agendamento) or None,
            "override_conflito_deslocamento": override_conflito_deslocamento,
            "confirmou_revisao_slot_reserva_expirada": bool(reservas_expiradas_revisadas),
            "reservas_expiradas_revisadas_ids": [
                item.id for item in reservas_expiradas_revisadas
            ],
            "confirmacao_agenda_fechada": bool(motivo_agenda_fechada),
            "motivo_agenda_fechada": motivo_agenda_fechada,
            "contexto_agendamento": contexto,
        },
        request=request,
    )
    if motivo_agenda_fechada:
        agenda_api.registrar_auditoria(
            current_user=current_user,
            modulo="agenda",
            entidade="agendamento",
            entidade_id=db_agendamento.id,
            acao="AGENDAMENTO_AGENDA_FECHADA_CONFIRMADO",
            descricao=(
                "Administrador confirmou agendamento fora do funcionamento da agenda - "
                f"{auditoria._descricao_contexto_agendamento(contexto)}"
            ),
            detalhes={
                "motivo_validacao": motivo_agenda_fechada,
                "confirmado_por_admin": True,
                "agendamento_id": db_agendamento.id,
                "contexto_agendamento": contexto,
            },
            request=request,
        )
    observacoes_agendamento = str(db_agendamento.observacoes or "")
    if "[Assistente agenda] sugestao aceita" in observacoes_agendamento:
        agenda_api._registrar_evento_funil_assistente(
            current_user=current_user,
            request=request,
            evento="ASSISTENTE_AGENDA_ACEITE",
            detalhes={
                "agendamento_id": db_agendamento.id,
                "clinica_id": db_agendamento.clinica_id,
                "servico_id": db_agendamento.servico_id,
                "perfil_usuario": "admin" if operacao._usuario_tem_papel(current_user, "admin") else "nao_admin",
            },
        )
    if excecao_operacional_concedida:
        auditoria._registrar_auditoria_excecao_operacional_concedida(
            db=db,
            current_user=current_user,
            request=request,
            agendamento=db_agendamento,
            related=related,
            motivo=motivo_excecao_operacional,
        )
    if bypass_deslocamento:
        auditoria._registrar_auditoria_excecao_deslocamento(
            db=db,
            current_user=current_user,
            request=request,
            agendamento=db_agendamento,
            bypass=bypass_deslocamento,
            acao_operacional="criar_agendamento",
        )

    agenda_api._notificar_agenda_update(
        db=db,
        action="created",
        agendamento_id=db_agendamento.id,
        data=realtime._montar_payload_realtime(
            agendamento=db_agendamento,
            related=related,
            usuario=current_user,
        ),
    )

    return consultas._serialize_agendamento(db_agendamento, **related)


def atualizar_agendamento(
    agendamento_id: int,
    agendamento: AgendamentoUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Atualiza agendamento"""
    agenda_api._adquirir_lock_escrita_agenda(db)
    agenda_api._expirar_reservas_vencidas(db)

    db_agendamento = db.query(Agendamento).filter(Agendamento.id == agendamento_id).first()
    if not db_agendamento:
        raise HTTPException(status_code=404, detail="Agendamento nao encontrado")

    dados_anteriores = {
        "inicio": str(db_agendamento.inicio) if db_agendamento.inicio else None,
        "fim": str(db_agendamento.fim) if db_agendamento.fim else None,
        "status": db_agendamento.status,
        "paciente_id": db_agendamento.paciente_id,
        "tutor_id": getattr(db_agendamento, "tutor_id", None),
        "clinica_id": db_agendamento.clinica_id,
        "servico_id": db_agendamento.servico_id,
        "origem_atendimento": relacionados._normalizar_origem_atendimento(getattr(db_agendamento, "origem_atendimento", None)),
    }

    inicio_original = horarios._coerce_datetime(db_agendamento.inicio)
    fim_original = horarios._coerce_datetime(db_agendamento.fim)
    servico_original = db_agendamento.servico_id
    clinica_original = db_agendamento.clinica_id
    tutor_original = getattr(db_agendamento, "tutor_id", None)
    origem_original = relacionados._normalizar_origem_atendimento(getattr(db_agendamento, "origem_atendimento", None))
    status_anterior = str(db_agendamento.status or "").strip() or "Agendado"

    confirmacao_sobreposicao = validar_pedido_sobreposicao(agendamento, current_user)
    override_conflito_deslocamento = bool(agendamento.confirmar_conflito_deslocamento)
    confirmou_slot_reserva_expirada = bool(
        getattr(agendamento, "confirmar_slot_reserva_expirada", False)
    )
    confirmar_agenda_fechada = bool(getattr(agendamento, "confirmar_agenda_fechada", False))
    if confirmar_agenda_fechada and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(status_code=403, detail="Somente administradores podem confirmar agendamento com a agenda fechada.")
    excecao_operacional_concedida = bool(getattr(agendamento, "excecao_operacional_concedida", False))
    motivo_excecao_operacional = str(getattr(agendamento, "motivo_excecao_operacional", "") or "").strip()
    motivo_excecao_deslocamento = str(getattr(agendamento, "motivo_excecao_deslocamento", "") or "").strip()
    # O nome do campo diz "hoje" por compatibilidade: e contrato com o frontend e
    # renomear quebraria cliente antigo. O criterio que ele confirma e
    # "atendimento ja iniciado", nao "agendado para hoje" -- ver
    # `alterando_servico_ja_iniciado` abaixo.
    confirmar_alteracao_servico_hoje = bool(
        getattr(agendamento, "confirmar_alteracao_servico_hoje", False)
    )
    if override_conflito_deslocamento and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(
            status_code=403,
            detail="Somente administradores podem confirmar excecao de conflito operacional.",
        )
    if excecao_operacional_concedida and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(
            status_code=403,
            detail="Somente administradores podem conceder excecao operacional da agenda.",
        )
    if excecao_operacional_concedida and not motivo_excecao_operacional:
        raise HTTPException(
            status_code=422,
            detail="Informe o motivo da excecao operacional concedida.",
        )

    update_data = agendamento.model_dump(exclude_unset=True)
    for campo in ("confirmar_sobreposicao", "escopo_sobreposicao_confirmado", "motivo_excecao_sobreposicao"):
        update_data.pop(campo, None)
    update_data.pop("confirmar_conflito_deslocamento", None)
    update_data.pop("confirmar_slot_reserva_expirada", None)
    update_data.pop("confirmar_agenda_fechada", None)
    update_data.pop("excecao_operacional_concedida", None)
    update_data.pop("motivo_excecao_operacional", None)
    update_data.pop("motivo_excecao_deslocamento", None)
    update_data.pop("confirmar_alteracao_servico_hoje", None)

    novo_servico_id = update_data.get("servico_id", servico_original)
    alterando_servico = novo_servico_id != servico_original
    inicio_original_local = horarios._to_local_naive(inicio_original)
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    atendimento_ja_iniciado = bool(
        inicio_original_local is not None and inicio_original_local <= agora_local
    )
    alterando_servico_ja_iniciado = bool(alterando_servico and atendimento_ja_iniciado)
    if alterando_servico_ja_iniciado:
        if not operacao._usuario_tem_papel(current_user, "admin"):
            raise HTTPException(
                status_code=403,
                detail="Somente administradores podem alterar o servico de um atendimento ja iniciado.",
            )
        if not confirmar_alteracao_servico_hoje:
            raise HTTPException(
                status_code=409,
                detail={
                    "codigo": "CONFIRMACAO_ALTERACAO_SERVICO_HOJE",
                    "mensagem": (
                        "Confirme a alteracao administrativa do servico deste atendimento ja iniciado."
                    ),
                    "confirmavel": True,
                },
            )

    baseline_regional = None
    altera_rota = any(campo in update_data for campo in (
        "inicio", "fim", "servico_id", "clinica_id", "origem_atendimento", "tutor_id",
    )) or (
        status_anterior in {"Cancelado", "Expirado"}
        and update_data.get("status", status_anterior) not in {"Cancelado", "Expirado"}
    )
    if altera_rota:
        baseline_regional = validacao_deslocamento._capturar_baseline_regional_agendamento(
            db, update_data.get("inicio", inicio_original),
        )

    for field, value in update_data.items():
        setattr(db_agendamento, field, value)

    if dados_anteriores["paciente_id"] and db_agendamento.paciente_id != dados_anteriores["paciente_id"]:
        # A substituição do animal não deve compartilhar a equipe do anterior.
        db_agendamento.cirurgiao_id = None
        db_agendamento.anestesista_id = None
        db_agendamento.equipe_versao = (db_agendamento.equipe_versao or 0) + 1

    if "inicio" in update_data:
        db_agendamento.inicio = horarios._coerce_datetime(db_agendamento.inicio)
        # A validacao de slot usa data/hora para compatibilidade com registros
        # legados. Sincronize esses campos antes de validar uma remarcacao.
        operacao._fill_data_hora_from_inicio(db_agendamento)
    if "fim" in update_data:
        db_agendamento.fim = horarios._coerce_datetime(db_agendamento.fim)
    if "reserva_expira_em" in update_data:
        db_agendamento.reserva_expira_em = horarios._coerce_datetime(db_agendamento.reserva_expira_em)
    if "status" in update_data:
        db_agendamento.status = relacionados._normalizar_status_agendamento(db_agendamento.status, fallback=status_anterior)
    else:
        db_agendamento.status = status_anterior
    reativando_expirado = reservas._exigir_confirmacao_reativacao_reserva_expirada(
        status_anterior=status_anterior,
        status_novo=db_agendamento.status,
        confirmado=confirmou_slot_reserva_expirada,
    )
    if db_agendamento.status == "Reservado" and not db_agendamento.paciente_id:
        # Tambem remove o sentinela legado 0 ao editar uma reserva sem paciente.
        db_agendamento.paciente_id = None
    destinos._validar_regras_origem_agendamento(db, db_agendamento, contexto="salvar o agendamento")
    reservas._validar_prazo_reserva(db_agendamento)

    origem_atual = relacionados._normalizar_origem_atendimento(getattr(db_agendamento, "origem_atendimento", None))
    campos_horario = (
        "inicio" in update_data or "fim" in update_data or "servico_id" in update_data
        or "clinica_id" in update_data or "origem_atendimento" in update_data
        or (origem_atual == ORIGEM_ATENDIMENTO_DOMICILIAR and "tutor_id" in update_data)
    )
    reativando_cancelado = status_anterior == "Cancelado" and db_agendamento.status != "Cancelado"
    reativando_inativo = reativando_cancelado or reativando_expirado
    inicio_atual_antes_duracao = horarios._to_local_naive(horarios._coerce_datetime(db_agendamento.inicio))
    preservar_intervalo_servico_iniciado = bool(
        alterando_servico_ja_iniciado
        and inicio_original_local is not None
        and inicio_atual_antes_duracao == inicio_original_local
        and inicio_original_local <= horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    )
    reservas_expiradas_revisadas: list[Agendamento] = []
    bypass_deslocamento: Optional[dict[str, str]] = None
    slot_ja_validado = False
    if campos_horario:
        if preservar_intervalo_servico_iniciado:
            db_agendamento.inicio = inicio_original
            db_agendamento.fim = fim_original
            operacao._fill_data_hora_from_inicio(db_agendamento)
        else:
            operacao._apply_service_duration_if_needed(db, db_agendamento)

        inicio_atual = horarios._coerce_datetime(db_agendamento.inicio)
        fim_atual = horarios._coerce_datetime(db_agendamento.fim)
        servico_atual = db_agendamento.servico_id
        clinica_atual = db_agendamento.clinica_id

        alterou_horario = False
        if "inicio" in update_data:
            alterou_horario = alterou_horario or (horarios._to_local_naive(inicio_original) != horarios._to_local_naive(inicio_atual))
        if "fim" in update_data:
            alterou_horario = alterou_horario or (horarios._to_local_naive(fim_original) != horarios._to_local_naive(fim_atual))
        if "servico_id" in update_data:
            alterou_horario = alterou_horario or (
                servico_original != servico_atual
                and not preservar_intervalo_servico_iniciado
            )
        if "clinica_id" in update_data:
            alterou_horario = alterou_horario or (clinica_original != clinica_atual)
        if "origem_atendimento" in update_data:
            alterou_horario = alterou_horario or (origem_original != origem_atual)
        if origem_atual == ORIGEM_ATENDIMENTO_DOMICILIAR and "tutor_id" in update_data:
            alterou_horario = alterou_horario or (tutor_original != getattr(db_agendamento, "tutor_id", None))

        if alterou_horario or reativando_inativo:
            motivo_agenda_fechada = agenda_api._validar_agendamento_no_funcionamento(
                db, db_agendamento,
                permitir_excecao_agenda_fechada=(confirmar_agenda_fechada or funcionamento._excecao_agenda_fechada_ativa(db_agendamento)),
            )
            if motivo_agenda_fechada and confirmar_agenda_fechada:
                db_agendamento.excecao_agenda_fechada_escopo = funcionamento._escopo_excecao_agenda_fechada(db_agendamento)
            reservas_expiradas_revisadas = agenda_api._validar_slot_disponivel(
                db,
                db_agendamento,
                agendamento_id_excluir=agendamento_id,
                confirmar_slot_reserva_expirada=confirmou_slot_reserva_expirada,
                **confirmacao_sobreposicao,
            )
            slot_ja_validado = True
            bypass_deslocamento = agenda_api._validar_deslocamento_agendamento(
                db,
                db_agendamento,
                agendamento_id_excluir=agendamento_id,
                confirmar_conflito_deslocamento=override_conflito_deslocamento,
                baseline_regional=baseline_regional,
                validar_primeira_saida=not (
                    inicio_original_local is not None
                    and inicio_original_local <= agora_local
                    and horarios._to_local_naive(inicio_atual) == inicio_original_local
                ),
            )
    elif reativando_inativo:
        operacao._apply_service_duration_if_needed(db, db_agendamento)
        motivo_agenda_fechada = agenda_api._validar_agendamento_no_funcionamento(
            db, db_agendamento,
            permitir_excecao_agenda_fechada=(confirmar_agenda_fechada or funcionamento._excecao_agenda_fechada_ativa(db_agendamento)),
        )
        if motivo_agenda_fechada and confirmar_agenda_fechada:
            db_agendamento.excecao_agenda_fechada_escopo = funcionamento._escopo_excecao_agenda_fechada(db_agendamento)
        reservas_expiradas_revisadas = agenda_api._validar_slot_disponivel(
            db,
            db_agendamento,
            agendamento_id_excluir=agendamento_id,
            confirmar_slot_reserva_expirada=confirmou_slot_reserva_expirada,
            **confirmacao_sobreposicao,
        )
        slot_ja_validado = True
        bypass_deslocamento = agenda_api._validar_deslocamento_agendamento(
            db,
            db_agendamento,
            agendamento_id_excluir=agendamento_id,
            confirmar_conflito_deslocamento=override_conflito_deslocamento,
            baseline_regional=baseline_regional,
            validar_primeira_saida=not atendimento_ja_iniciado,
        )
    if (
        not slot_ja_validado
        and (confirmacao_sobreposicao["confirmar_sobreposicao"] or db_agendamento.excecao_sobreposicao)
    ):
        agenda_api._validar_slot_disponivel(
            db, db_agendamento, agendamento_id_excluir=agendamento_id,
            confirmar_slot_reserva_expirada=confirmou_slot_reserva_expirada or not reativando_inativo,
            **confirmacao_sobreposicao,
        )
    if bypass_deslocamento and bypass_deslocamento.get("origem") == "confirmacao_admin":
        excecoes._conceder_excecao_deslocamento(
            db_agendamento,
            current_user=current_user,
            motivo=motivo_excecao_deslocamento or motivo_excecao_operacional,
        )
    else:
        # Horario/destino/servico podem ter mudado: uma concessao anterior que
        # nao corresponde mais a rota atual e descartada.
        excecoes._descartar_excecao_deslocamento_obsoleta(db_agendamento)
    related = relacionados._fetch_related_names(db, db_agendamento)
    relacionados._sync_denormalized_fields(db_agendamento, related)
    if status_anterior == "Reservado" or "status" in update_data or "paciente_id" in update_data:
        agenda_api._validar_paciente_tutor_para_status(
            db,
            db_agendamento,
            status_destino=db_agendamento.status,
            related=related,
        )

    db_agendamento.atualizado_em = horarios._agora()
    db_agendamento.updated_at = horarios._agora()

    agenda_api._commit_agenda_write(db)
    db.refresh(db_agendamento)
    contexto = auditoria._contexto_agendamento_auditoria(db_agendamento, related)

    agenda_api.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="agendamento",
        entidade_id=db_agendamento.id,
        acao="AGENDAMENTO_ATUALIZADO",
        descricao=f"Agendamento atualizado - {auditoria._descricao_contexto_agendamento(contexto)}",
        detalhes={
            "antes": dados_anteriores,
            "campos_alterados": list(update_data.keys()),
            "depois": {
                "inicio": str(db_agendamento.inicio) if db_agendamento.inicio else None,
                "fim": str(db_agendamento.fim) if db_agendamento.fim else None,
                "status": db_agendamento.status,
                "paciente_id": db_agendamento.paciente_id,
                "tutor_id": getattr(db_agendamento, "tutor_id", None),
                "clinica_id": db_agendamento.clinica_id,
                "servico_id": db_agendamento.servico_id,
                "origem_atendimento": relacionados._normalizar_origem_atendimento(getattr(db_agendamento, "origem_atendimento", None)),
            },
            "excecao_sobreposicao": ler_concessao_sobreposicao(db_agendamento) or None,
            "override_conflito_deslocamento": override_conflito_deslocamento,
            "excecao_agenda_fechada_reutilizada": bool(
                not confirmar_agenda_fechada and funcionamento._excecao_agenda_fechada_ativa(db_agendamento)
            ),
            "confirmou_revisao_slot_reserva_expirada": bool(reservas_expiradas_revisadas),
            "confirmou_reativacao_reserva_expirada": bool(
                reativando_expirado and confirmou_slot_reserva_expirada
            ),
            "reservas_expiradas_revisadas_ids": [
                item.id for item in reservas_expiradas_revisadas
            ],
            "confirmou_alteracao_servico_hoje": (
                alterando_servico_ja_iniciado and confirmar_alteracao_servico_hoje
            ),
            "intervalo_original_preservado": preservar_intervalo_servico_iniciado,
            "contexto_agendamento": contexto,
        },
        request=request,
    )
    if confirmar_agenda_fechada and funcionamento._excecao_agenda_fechada_ativa(db_agendamento):
        agenda_api.registrar_auditoria(
            current_user=current_user, modulo="agenda", entidade="agendamento",
            entidade_id=db_agendamento.id, acao="AGENDAMENTO_AGENDA_FECHADA_CONFIRMADO",
            descricao=f"Administrador confirmou edicao fora do funcionamento - {auditoria._descricao_contexto_agendamento(contexto)}",
            detalhes={"escopo": db_agendamento.excecao_agenda_fechada_escopo,
                      "contexto_agendamento": contexto}, request=request,
        )
    observacoes_atualizadas = str(db_agendamento.observacoes or "")
    if "[Assistente agenda] sugestao aceita" in observacoes_atualizadas:
        agenda_api._registrar_evento_funil_assistente(
            current_user=current_user,
            request=request,
            evento="ASSISTENTE_AGENDA_ACEITE",
            detalhes={
                "agendamento_id": db_agendamento.id,
                "clinica_id": db_agendamento.clinica_id,
                "servico_id": db_agendamento.servico_id,
                "perfil_usuario": "admin" if operacao._usuario_tem_papel(current_user, "admin") else "nao_admin",
            },
        )
    if excecao_operacional_concedida:
        auditoria._registrar_auditoria_excecao_operacional_concedida(
            db=db,
            current_user=current_user,
            request=request,
            agendamento=db_agendamento,
            related=related,
            motivo=motivo_excecao_operacional,
        )
    if bypass_deslocamento:
        auditoria._registrar_auditoria_excecao_deslocamento(
            db=db,
            current_user=current_user,
            request=request,
            agendamento=db_agendamento,
            bypass=bypass_deslocamento,
            acao_operacional="editar_agendamento",
        )

    acao_push_update = "updated"
    base_push_update: Optional[dict] = None
    if status_anterior != db_agendamento.status:
        base_push_update = {
            "status_anterior": status_anterior,
            "status_novo": db_agendamento.status,
        }
        acao_push_update = "cancelled" if db_agendamento.status == "Cancelado" else "status_changed"

    agenda_api._notificar_agenda_update(
        db=db,
        action=acao_push_update,
        agendamento_id=db_agendamento.id,
        data=realtime._montar_payload_realtime(
            agendamento=db_agendamento,
            related=related,
            usuario=current_user,
            base=base_push_update,
        ),
    )

    return consultas._serialize_agendamento(db_agendamento, **related)


def deletar_agendamento(
    agendamento_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Deleta agendamento quando o usuario e admin ou da recepcao."""
    if not usuario_pode_excluir_agendamento(current_user):
        raise HTTPException(
            status_code=403,
            detail="Apenas administradores e a equipe de recepcao podem excluir agendamentos",
        )

    db_agendamento = db.query(Agendamento).filter(Agendamento.id == agendamento_id).first()
    if not db_agendamento:
        raise HTTPException(status_code=404, detail="Agendamento nao encontrado")

    related_delete = relacionados._fetch_related_names(db, db_agendamento)
    contexto_delete = auditoria._contexto_agendamento_auditoria(db_agendamento, related_delete)

    snapshot = {
        "paciente_id": db_agendamento.paciente_id,
        "tutor_id": getattr(db_agendamento, "tutor_id", None),
        "clinica_id": db_agendamento.clinica_id,
        "servico_id": db_agendamento.servico_id,
        "status": db_agendamento.status,
        "data": db_agendamento.data,
        "hora": db_agendamento.hora,
        "origem_atendimento": relacionados._normalizar_origem_atendimento(getattr(db_agendamento, "origem_atendimento", None)),
        "contexto_agendamento": contexto_delete,
    }
    realtime_delete_payload = realtime._montar_payload_realtime(
        agendamento=db_agendamento,
        related=related_delete,
        usuario=current_user,
        base={
            "status": snapshot.get("status"),
            "data": snapshot.get("data"),
            "hora": snapshot.get("hora"),
        },
    )

    laudos_vinculados = (
        db.query(Laudo)
        .filter(Laudo.agendamento_id == agendamento_id)
        .all()
    )
    laudos_desvinculados: list[int] = []
    for laudo in laudos_vinculados:
        laudo.agendamento_id = None
        laudo.updated_at = horarios._agora()
        laudos_desvinculados.append(laudo.id)
    snapshot["laudos_desvinculados"] = laudos_desvinculados

    db.delete(db_agendamento)
    db.commit()

    agenda_api.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="agendamento",
        entidade_id=agendamento_id,
        acao="AGENDAMENTO_EXCLUIDO",
        descricao=f"Agendamento excluido - {auditoria._descricao_contexto_agendamento(contexto_delete)}",
        detalhes=snapshot,
        request=request,
    )

    agenda_api._notificar_agenda_update(
        db=db,
        action="deleted",
        agendamento_id=agendamento_id,
        data=realtime_delete_payload,
    )

    return {"message": "Agendamento deletado com sucesso"}
