"""Mudanças de status e reabilitação de reservas expiradas."""

from typing import Optional

from fastapi import Depends, HTTPException, Request
from sqlalchemy import inspect
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.configuracao import ConfiguracaoUsuario
from app.models.user import User
from app.services import auditoria_service
from app.services.precos_service import calcular_preco_servico
from app.services.push_notifications import send_financeiro_push_notification
from app.services.push_scheduler_service import schedule_pending_os_payment_reminder

from . import (
    auditoria,
    conflitos,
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
from .constantes import AGENDA_STATUS_BLOQUEIAM_SLOT, LOCAL_TZ, ORIGEM_ATENDIMENTO_DOMICILIAR
from .modelos import ReabilitarReservaPayload


def atualizar_status(
    agendamento_id: int,
    request: Request,
    status: str,
    tipo_horario: Optional[str] = "comercial",  # 'comercial' ou 'plantao'
    confirmar_slot_reserva_expirada: bool = False,
    confirmar_conflito_deslocamento: bool = False,
    motivo_excecao_deslocamento: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Atualiza apenas o status do agendamento."""
    from decimal import Decimal

    from app.models.ordem_servico import OrdemServico
    operacao._adquirir_lock_escrita_agenda(db)
    reservas._expirar_reservas_vencidas(db)

    def _gerar_numero_os() -> str:
        mes_ano = horarios._agora().strftime("%Y%m")
        ultima_os = (
            db.query(OrdemServico)
            .filter(OrdemServico.numero_os.like(f"OS{mes_ano}%"))
            .order_by(OrdemServico.id.desc())
            .first()
        )

        seq = 1
        if ultima_os and ultima_os.numero_os:
            sufixo = "".join(ch for ch in str(ultima_os.numero_os)[-4:] if ch.isdigit())
            if len(sufixo) == 4:
                seq = int(sufixo) + 1

        while (
            db.query(OrdemServico)
            .filter(OrdemServico.numero_os == f"OS{mes_ano}{seq:04d}")
            .first()
        ):
            seq += 1

        return f"OS{mes_ano}{seq:04d}"

    db_agendamento = db.query(Agendamento).filter(Agendamento.id == agendamento_id).first()
    if not db_agendamento:
        raise HTTPException(status_code=404, detail="Agendamento nao encontrado")

    if confirmar_conflito_deslocamento and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(
            status_code=403,
            detail="Somente administradores podem confirmar excecao de conflito operacional.",
        )

    status_normalizado = relacionados._normalizar_status_agendamento(status)
    transicao_clinica_protegida = status_normalizado == "Realizado" or (
        db_agendamento.status == "Realizado" and status_normalizado == "Em atendimento"
    )
    if (
        transicao_clinica_protegida
        and "atendimentos_clinicos" in inspect(db.connection()).get_table_names()
    ):
        from app.models.atendimento_clinico import AtendimentoClinico

        atendimento_vinculado = (
            db.query(AtendimentoClinico)
            .filter(AtendimentoClinico.agendamento_id == agendamento_id)
            .order_by(AtendimentoClinico.id.asc())
            .first()
        )
        if atendimento_vinculado:
            orientacao = (
                "Finalize pelo modulo Atendimento"
                if status_normalizado == "Realizado"
                else "A reabertura vinculada esta bloqueada nesta etapa"
            )
            raise HTTPException(
                status_code=409,
                detail=(
                    f"O agendamento possui o Atendimento #{atendimento_vinculado.id}. "
                    f"{orientacao} para manter prontuario, Agenda e OS consistentes."
                ),
            )
    status_anterior = str(db_agendamento.status or "").strip() or "Agendado"
    reativando_expirado = reservas._exigir_confirmacao_reativacao_reserva_expirada(
        status_anterior=status_anterior,
        status_novo=status_normalizado,
        confirmado=confirmar_slot_reserva_expirada,
    )
    related_validacao = relacionados._fetch_related_names(db, db_agendamento)
    relacionados._validar_paciente_tutor_para_status(
        db,
        db_agendamento,
        status_destino=status_normalizado,
        related=related_validacao,
    )

    reativando_cancelado = status_anterior == "Cancelado" and status_normalizado != "Cancelado"
    reativando_inativo = reativando_cancelado or reativando_expirado
    baseline_regional = (
        validacao_deslocamento._capturar_baseline_regional_agendamento(db, db_agendamento.inicio)
        if reativando_inativo and status_normalizado in AGENDA_STATUS_BLOQUEIAM_SLOT else None
    )
    db_agendamento.status = status_normalizado
    reservas_expiradas_revisadas: list[Agendamento] = []
    bypass_deslocamento: Optional[dict[str, str]] = None
    if status_normalizado in AGENDA_STATUS_BLOQUEIAM_SLOT:
        operacao._apply_service_duration_if_needed(db, db_agendamento)
        if reativando_inativo:
            funcionamento._validar_agendamento_no_funcionamento(
                db,
                db_agendamento,
                permitir_excecao_agenda_fechada=funcionamento._excecao_agenda_fechada_ativa(db_agendamento),
            )
        reservas_expiradas_revisadas = conflitos._validar_slot_disponivel(
            db,
            db_agendamento,
            agendamento_id_excluir=agendamento_id,
            confirmar_slot_reserva_expirada=(
                confirmar_slot_reserva_expirada or not reativando_inativo
            ),
        )
        if reativando_inativo:
            inicio_local = horarios._to_local_naive(horarios._coerce_datetime(db_agendamento.inicio))
            bypass_deslocamento = validacao_deslocamento._validar_deslocamento_agendamento(
                db,
                db_agendamento,
                agendamento_id_excluir=agendamento_id,
                confirmar_conflito_deslocamento=confirmar_conflito_deslocamento,
                baseline_regional=baseline_regional,
                # Como no PUT, corrigir o status apos o inicio original nao
                # exige uma nova saida da base; os conflitos entre vizinhos
                # continuam sendo validados.
                validar_primeira_saida=not (
                    inicio_local is not None
                    and inicio_local <= horarios._agora(LOCAL_TZ).replace(tzinfo=None)
                ),
            )
            if bypass_deslocamento and bypass_deslocamento.get("origem") == "confirmacao_admin":
                excecoes._conceder_excecao_deslocamento(
                    db_agendamento,
                    current_user=current_user,
                    motivo=motivo_excecao_deslocamento or "",
                )
    db_agendamento.atualizado_em = horarios._agora()
    db_agendamento.updated_at = horarios._agora()

    if status_normalizado == "Confirmado":
        db_agendamento.confirmado_por_id = current_user.id
        db_agendamento.confirmado_por_nome = current_user.nome
        db_agendamento.confirmado_em = horarios._agora()

    os_gerada = None
    os_reutilizada = False
    mensagens_adicionais: list[str] = []

    operacao._commit_agenda_write(db)
    db.refresh(db_agendamento)

    if bypass_deslocamento:
        auditoria._registrar_auditoria_excecao_deslocamento(
            db=db,
            current_user=current_user,
            request=request,
            agendamento=db_agendamento,
            bypass=bypass_deslocamento,
            acao_operacional=f"atualizar_status:{status_normalizado}",
        )

    if status_anterior == "Realizado" and status_normalizado == "Em atendimento":
        from app.models.financeiro import Transacao

        try:
            ordens_vinculadas = (
                db.query(OrdemServico)
                .filter(
                    OrdemServico.agendamento_id == agendamento_id,
                    OrdemServico.status != "Cancelado",
                )
                .order_by(OrdemServico.id.desc())
                .all()
            )

            os_removidas: list[str] = []
            transacoes_canceladas = 0
            momento_desfazer = horarios._agora()

            for os_data in ordens_vinculadas:
                marker = f"OS_ID={os_data.id};TIPO=RECEBIMENTO_OS"
                transacoes = (
                    db.query(Transacao)
                    .filter(
                        Transacao.tipo == "entrada",
                        Transacao.status.in_(["Recebido", "Pago"]),
                        Transacao.observacoes.like(f"%{marker}%"),
                    )
                    .all()
                )

                if not transacoes and os_data.numero_os:
                    transacoes = (
                        db.query(Transacao)
                        .filter(
                            Transacao.tipo == "entrada",
                            Transacao.status.in_(["Recebido", "Pago"]),
                            Transacao.descricao.like(f"%{os_data.numero_os}%"),
                        )
                        .all()
                    )

                for transacao in transacoes:
                    transacao.status = "Cancelado"
                    transacao.data_pagamento = None
                    transacao.updated_at = momento_desfazer
                    observacao_base = (transacao.observacoes or "").strip()
                    observacao_auto = (
                        f"Cancelada automaticamente ao desfazer realizado do agendamento {agendamento_id}"
                    )
                    transacao.observacoes = (
                        f"{observacao_base} | {observacao_auto}" if observacao_base else observacao_auto
                    )
                    transacoes_canceladas += 1

                os_removidas.append(os_data.numero_os or f"ID {os_data.id}")
                db.delete(os_data)

            db.commit()
            mensagens_adicionais.append("Marcacao de realizado desfeita.")
            if os_removidas:
                mensagens_adicionais.append(
                    f"OS removida(s) automaticamente: {', '.join(os_removidas)}."
                )
            if transacoes_canceladas:
                mensagens_adicionais.append(
                    f"Transacao(oes) de recebimento cancelada(s): {transacoes_canceladas}."
                )
        except SQLAlchemyError:
            db.rollback()
            try:
                agendamento_restaurado = (
                    db.query(Agendamento)
                    .filter(Agendamento.id == agendamento_id)
                    .first()
                )
                if agendamento_restaurado:
                    agendamento_restaurado.status = "Realizado"
                    agendamento_restaurado.atualizado_em = horarios._agora()
                    agendamento_restaurado.updated_at = horarios._agora()
                    db.commit()
            except SQLAlchemyError:
                db.rollback()
            raise HTTPException(
                status_code=500,
                detail=(
                    "Nao foi possivel desfazer a ordem de servico automaticamente. "
                    "O status foi restaurado para Realizado."
                ),
            )

    # Se status for "Realizado", tenta gerar Ordem de Servico automaticamente.
    if status_normalizado == "Realizado":
        try:
            origem_os = relacionados._normalizar_origem_atendimento(getattr(db_agendamento, "origem_atendimento", None))
            os_existente = (
                db.query(OrdemServico)
                .filter(
                    OrdemServico.agendamento_id == agendamento_id,
                    OrdemServico.status != "Cancelado",
                )
                .order_by(OrdemServico.id.desc())
                .first()
            )

            if os_existente:
                os_gerada = {
                    "id": os_existente.id,
                    "numero_os": os_existente.numero_os,
                    "valor_final": float(os_existente.valor_final or 0),
                }
                os_reutilizada = True
            elif not (
                db_agendamento.paciente_id
                and db_agendamento.servico_id
                and (
                    origem_os == ORIGEM_ATENDIMENTO_DOMICILIAR
                    or db_agendamento.clinica_id
                )
            ):
                mensagens_adicionais.append(
                    "Status atualizado, mas OS nao foi gerada por falta de paciente, servico ou base operacional."
                )
            else:
                valor_servico = Decimal("0.00")
                pode_gerar_os = True
                try:
                    valor_servico = calcular_preco_servico(
                        db=db,
                        clinica_id=db_agendamento.clinica_id,
                        servico_id=db_agendamento.servico_id,
                        tipo_horario=tipo_horario or "comercial",
                        usar_preco_clinica=True,
                        origem_atendimento=origem_os,
                    )
                except HTTPException as exc:
                    if exc.status_code in (404, 422):
                        mensagens_adicionais.append(
                            f"Status atualizado, mas OS nao foi gerada ({exc.detail})."
                        )
                        pode_gerar_os = False
                    else:
                        raise

                if pode_gerar_os:
                    nova_os = OrdemServico(
                        numero_os=_gerar_numero_os(),
                        agendamento_id=agendamento_id,
                        paciente_id=db_agendamento.paciente_id,
                        clinica_id=db_agendamento.clinica_id,
                        servico_id=db_agendamento.servico_id,
                        origem_atendimento=origem_os,
                        data_atendimento=db_agendamento.inicio,
                        tipo_horario=tipo_horario or "comercial",
                        valor_servico=valor_servico,
                        desconto=Decimal("0.00"),
                        valor_final=valor_servico,
                        status="Pendente",
                        observacoes=f"OS gerada automaticamente do agendamento {agendamento_id}",
                        criado_por_id=current_user.id,
                        criado_por_nome=current_user.nome,
                    )
                    db.add(nova_os)
                    db.commit()
                    db.refresh(nova_os)

                    os_gerada = {
                        "id": nova_os.id,
                        "numero_os": nova_os.numero_os,
                        "valor_final": float(nova_os.valor_final),
                    }
        except SQLAlchemyError:
            db.rollback()
            mensagens_adicionais.append("Status atualizado, mas houve erro ao processar a OS.")

    related_status = relacionados._fetch_related_names(db, db_agendamento)
    contexto_status = auditoria._contexto_agendamento_auditoria(db_agendamento, related_status)
    clinica_label_status = destinos._rotulo_clinica_agendamento(
        db_agendamento,
        related_status.get("clinica_nome"),
    )

    resposta = {
        "id": db_agendamento.id,
        "status": db_agendamento.status,
        "paciente": related_status.get("paciente_nome") or "",
        "clinica": clinica_label_status,
        "servico": related_status.get("servico_nome") or "",
        "mensagem": f"Status atualizado para {status_normalizado}",
        "excecao_deslocamento_ativa": excecoes._excecao_deslocamento_ativa(db_agendamento),
    }

    if os_gerada:
        resposta["os_gerada"] = os_gerada
        if os_reutilizada:
            resposta["mensagem"] += f". OS {os_gerada['numero_os']} ja vinculada"
        else:
            resposta["mensagem"] += f". OS {os_gerada['numero_os']} gerada com valor R$ {os_gerada['valor_final']:.2f}"
    if mensagens_adicionais:
        resposta["mensagem"] += ". " + " ".join(mensagens_adicionais)

    if os_gerada and not os_reutilizada:
        try:
            send_financeiro_push_notification(
                db,
                action="os_generated",
                os_id=int(os_gerada["id"]),
                data={
                    "numero_os": os_gerada.get("numero_os"),
                    "valor_final": f"{float(os_gerada.get('valor_final') or 0):.2f}",
                    "paciente_nome": related_status.get("paciente_nome"),
                    "clinica_nome": clinica_label_status,
                    "servico_nome": related_status.get("servico_nome"),
                },
            )
        except Exception as exc:
            print(f"[financeiro-push] Falha ao enviar push de OS gerada: {exc}")

        try:
            lembrete_horas = 6
            preferencias_push = (
                db.query(
                    ConfiguracaoUsuario.notificacoes_push_lembrete_pendencias,
                    ConfiguracaoUsuario.notificacoes_push_lembrete_horas,
                )
                .filter(ConfiguracaoUsuario.user_id == current_user.id)
                .first()
            )
            lembrete_habilitado = True
            if preferencias_push:
                lembrete_habilitado = bool(
                    True
                    if preferencias_push.notificacoes_push_lembrete_pendencias is None
                    else preferencias_push.notificacoes_push_lembrete_pendencias
                )
                lembrete_horas = int(preferencias_push.notificacoes_push_lembrete_horas or 6)
            if lembrete_habilitado:
                if lembrete_horas < 1:
                    lembrete_horas = 1
                if lembrete_horas > 168:
                    lembrete_horas = 168
                schedule_pending_os_payment_reminder(
                    db,
                    os_id=int(os_gerada["id"]),
                    reminder_hours=lembrete_horas,
                    data={
                        "numero_os": os_gerada.get("numero_os"),
                        "valor_final": f"{float(os_gerada.get('valor_final') or 0):.2f}",
                        "paciente_nome": related_status.get("paciente_nome"),
                        "clinica_nome": clinica_label_status,
                        "servico_nome": related_status.get("servico_nome"),
                        "lembrete_horas": str(lembrete_horas),
                    },
                    commit=True,
                )
        except Exception as exc:
            print(f"[financeiro-push] Falha ao agendar lembrete de pendencia da OS: {exc}")

    if status_normalizado == "Cancelado":
        acao_log = "AGENDAMENTO_CANCELADO"
    elif status_anterior == "Realizado" and status_normalizado == "Em atendimento":
        acao_log = "AGENDAMENTO_REALIZADO_DESFEITO"
    else:
        acao_log = "AGENDAMENTO_STATUS_ALTERADO"

    auditoria_service.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="agendamento",
        entidade_id=db_agendamento.id,
        acao=acao_log,
        descricao=(
            f"Status do agendamento alterado de {status_anterior} para {status_normalizado}"
            f" - {auditoria._descricao_contexto_agendamento(contexto_status)}"
        ),
        detalhes={
            "status_anterior": status_anterior,
            "status_novo": status_normalizado,
            "tipo_horario": tipo_horario,
            "os_gerada": os_gerada,
            "mensagens_adicionais": mensagens_adicionais,
            "confirmou_revisao_slot_reserva_expirada": bool(reservas_expiradas_revisadas),
            "confirmou_reativacao_reserva_expirada": bool(
                reativando_expirado and confirmar_slot_reserva_expirada
            ),
            "reservas_expiradas_revisadas_ids": [
                item.id for item in reservas_expiradas_revisadas
            ],
            "contexto_agendamento": contexto_status,
        },
        request=request,
    )

    acao_push_status = "cancelled" if status_normalizado == "Cancelado" else "status_changed"

    realtime._notificar_agenda_update(
        db=db,
        action=acao_push_status,
        agendamento_id=db_agendamento.id,
        data=realtime._montar_payload_realtime(
            agendamento=db_agendamento,
            related=related_status,
            usuario=current_user,
            base={
                "status_anterior": status_anterior,
                "status_novo": db_agendamento.status,
            },
        ),
    )

    return resposta


def reabilitar_reserva_expirada(
    agendamento_id: int,
    payload: ReabilitarReservaPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Devolve uma reserva expirada ao status Reservado com um novo prazo.

    Caso de uso: o prazo venceu sem os dados do paciente, mas depois disso a
    clinica voltou a querer o mesmo horario. Se o slot continua livre e sem
    conflito com outros agendamentos, a reserva volta a segurar o horario por
    mais um periodo, ate a clinica enviar os dados do paciente e do tutor.
    """
    operacao._adquirir_lock_escrita_agenda(db)
    reservas._expirar_reservas_vencidas(db)

    db_agendamento = db.query(Agendamento).filter(Agendamento.id == agendamento_id).first()
    if not db_agendamento:
        raise HTTPException(status_code=404, detail="Agendamento nao encontrado")

    if payload.confirmar_conflito_deslocamento and not operacao._usuario_tem_papel(current_user, "admin"):
        raise HTTPException(
            status_code=403,
            detail="Somente administradores podem confirmar excecao de conflito operacional.",
        )

    status_anterior = str(db_agendamento.status or "").strip() or "Agendado"
    if status_anterior != "Expirado":
        raise HTTPException(
            status_code=409,
            detail=(
                "Somente reservas expiradas podem ser reabilitadas "
                f"(status atual: {status_anterior})."
            ),
        )

    prazo_anterior = horarios._to_local_naive(
        horarios._coerce_datetime(getattr(db_agendamento, "reserva_expira_em", None))
    )
    novo_prazo, prazo_encurtado = reservas._calcular_prazo_reabilitacao_reserva(
        db_agendamento,
        horas=payload.prazo_confirmacao_horas,
        prazo_explicito=payload.reserva_expira_em,
    )

    baseline_regional = validacao_deslocamento._capturar_baseline_regional_agendamento(db, db_agendamento.inicio)
    db_agendamento.status = "Reservado"
    db_agendamento.reserva_expira_em = novo_prazo
    operacao._apply_service_duration_if_needed(db, db_agendamento)
    destinos._validar_regras_origem_agendamento(db, db_agendamento, contexto="reabilitar a reserva")
    reservas._validar_prazo_reserva(db_agendamento)
    funcionamento._validar_agendamento_no_funcionamento(
        db,
        db_agendamento,
        permitir_excecao_agenda_fechada=funcionamento._excecao_agenda_fechada_ativa(db_agendamento),
    )
    reservas_expiradas_revisadas = conflitos._validar_slot_disponivel(
        db,
        db_agendamento,
        agendamento_id_excluir=agendamento_id,
        confirmar_slot_reserva_expirada=payload.confirmar_slot_reserva_expirada,
    )
    bypass_deslocamento = validacao_deslocamento._validar_deslocamento_agendamento(
        db,
        db_agendamento,
        agendamento_id_excluir=agendamento_id,
        confirmar_conflito_deslocamento=payload.confirmar_conflito_deslocamento,
        baseline_regional=baseline_regional,
    )
    if bypass_deslocamento and bypass_deslocamento.get("origem") == "confirmacao_admin":
        excecoes._conceder_excecao_deslocamento(
            db_agendamento,
            current_user=current_user,
            motivo=payload.motivo_excecao_deslocamento or "",
        )

    related = relacionados._fetch_related_names(db, db_agendamento)
    relacionados._sync_denormalized_fields(db_agendamento, related)
    db_agendamento.atualizado_em = horarios._agora()
    db_agendamento.updated_at = horarios._agora()

    operacao._commit_agenda_write(db)
    db.refresh(db_agendamento)

    if bypass_deslocamento:
        auditoria._registrar_auditoria_excecao_deslocamento(
            db=db,
            current_user=current_user,
            request=request,
            agendamento=db_agendamento,
            bypass=bypass_deslocamento,
            acao_operacional="reabilitar_reserva",
        )

    related = relacionados._fetch_related_names(db, db_agendamento)
    contexto = auditoria._contexto_agendamento_auditoria(db_agendamento, related)
    prazo_final = horarios._to_local_naive(horarios._coerce_datetime(db_agendamento.reserva_expira_em)) or novo_prazo

    auditoria_service.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="agendamento",
        entidade_id=db_agendamento.id,
        acao="AGENDAMENTO_RESERVA_REABILITADA",
        descricao=(
            "Reserva expirada reabilitada com novo prazo de confirmacao "
            f"{prazo_final.strftime('%d/%m/%Y %H:%M')} - "
            f"{auditoria._descricao_contexto_agendamento(contexto)}"
        ),
        detalhes={
            "status_anterior": status_anterior,
            "status_novo": db_agendamento.status,
            "prazo_anterior": prazo_anterior.isoformat() if prazo_anterior else None,
            "prazo_novo": prazo_final.isoformat(),
            "prazo_confirmacao_horas": payload.prazo_confirmacao_horas,
            "prazo_encurtado_para_caber_antes_do_atendimento": prazo_encurtado,
            "confirmou_revisao_slot_reserva_expirada": bool(reservas_expiradas_revisadas),
            "reservas_expiradas_revisadas_ids": [item.id for item in reservas_expiradas_revisadas],
            "override_conflito_deslocamento": bool(payload.confirmar_conflito_deslocamento),
            "contexto_agendamento": contexto,
        },
        request=request,
    )

    realtime._notificar_agenda_update(
        db=db,
        action="status_changed",
        agendamento_id=db_agendamento.id,
        data=realtime._montar_payload_realtime(
            agendamento=db_agendamento,
            related=related,
            usuario=current_user,
            base={
                "status_anterior": status_anterior,
                "status_novo": db_agendamento.status,
            },
        ),
    )

    mensagem = (
        "Reserva reabilitada. A clinica tem ate "
        f"{prazo_final.strftime('%d/%m/%Y %H:%M')} para enviar os dados do paciente."
    )
    if prazo_encurtado:
        mensagem += " O prazo foi encurtado para terminar antes do horario reservado."

    return {
        **consultas._serialize_agendamento(db_agendamento, **related),
        "mensagem": mensagem,
        "prazo_encurtado": prazo_encurtado,
    }
