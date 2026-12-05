"""Finalização e exclusão do atendimento, ordem de serviço, reversões e notificações."""

import logging
from datetime import datetime
from decimal import Decimal
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.api.v1.endpoints.ordens_servico import (
    _bloquear_os_para_escrita,
    desfazer_recebimento_ordem,
)
from app.core.agenda_realtime import agenda_realtime_manager
from app.core.portal_release import is_portal_released_status
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.atendimento_clinico import (
    AtendimentoClinico,
    DocumentoAtendimento,
    EvolucaoClinica,
    PrescricaoClinica,
    PrescricaoItem,
    PrescricaoItemAjuste,
)
from app.models.laudo import Exame
from app.models.ordem_servico import OrdemServico
from app.models.user import User
from app.schemas.atendimento import AtendimentoFinalizarPayload
from app.services.precos_service import calcular_preco_servico
from app.services.push_notifications import (
    send_agenda_push_notification,
    send_financeiro_push_notification,
)

from . import arquivos_anexos, conclusao
from .conclusao import ATENDIMENTO_AGENDA_STATUS_TERMINAIS, ORIGEM_ATENDIMENTO_DOMICILIAR

logger = logging.getLogger(__package__)


def _emitir_efeitos_finalizacao(
    *,
    db: Session,
    request: Request,
    current_user: User,
    atendimento: AtendimentoClinico,
    agendamento: Optional[Agendamento],
    ordem_servico: Optional[OrdemServico],
    atendimento_status_anterior: str,
    agenda_status_anterior: Optional[str],
    os_reutilizada: bool,
    tipo_horario: str,
) -> None:
    detalhes = {
        "atendimento_id": atendimento.id,
        "agendamento_id": agendamento.id if agendamento else None,
        "atendimento_status_anterior": atendimento_status_anterior,
        "atendimento_status_novo": atendimento.status,
        "agenda_status_anterior": agenda_status_anterior,
        "agenda_status_novo": agendamento.status if agendamento else None,
        "ordem_servico_id": ordem_servico.id if ordem_servico else None,
        "os_reutilizada": os_reutilizada,
        "tipo_horario": tipo_horario,
    }
    finalizacao_repetida = (
        conclusao._status_atendimento_concluido(atendimento_status_anterior)
        and (
            agendamento is None
            or (
                agenda_status_anterior == agendamento.status
                and os_reutilizada
            )
        )
    )
    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="atendimento_clinico",
        entidade_id=atendimento.id,
        acao=(
            "ATENDIMENTO_FINALIZACAO_REPETIDA"
            if finalizacao_repetida
            else "ATENDIMENTO_FINALIZADO"
        ),
        descricao=(
            f"Finalizacao do Atendimento #{atendimento.id} "
            + ("reconfirmada" if finalizacao_repetida else "concluida")
            + (f" com Agenda #{agendamento.id}" if agendamento else " sem Agenda vinculada")
        ),
        detalhes=detalhes,
        request=request,
    )

    if not agendamento:
        return

    if agenda_status_anterior != agendamento.status:
        atendimento_api.registrar_auditoria(
            current_user=current_user,
            modulo="agenda",
            entidade="agendamento",
            entidade_id=agendamento.id,
            acao="AGENDAMENTO_REALIZADO_POR_ATENDIMENTO",
            descricao=(
                f"Agenda #{agendamento.id} realizada pela finalizacao transacional "
                f"do Atendimento #{atendimento.id}"
            ),
            detalhes=detalhes,
            request=request,
        )
        payload_agenda = {
            "status_anterior": agenda_status_anterior,
            "status_novo": agendamento.status,
            "atendimento_id": atendimento.id,
            "os_id": ordem_servico.id if ordem_servico else None,
        }
        try:
            agenda_realtime_manager.publish(
                action="status_changed",
                agendamento_id=agendamento.id,
                data=payload_agenda,
            )
        except Exception as exc:
            logger.warning("Falha ao publicar finalizacao na Agenda em tempo real: %s", exc)
        try:
            send_agenda_push_notification(
                db,
                action="status_changed",
                agendamento_id=agendamento.id,
                data=payload_agenda,
                actor_user_id=current_user.id,
            )
        except Exception as exc:
            logger.warning("Falha ao notificar finalizacao na Agenda: %s", exc)

    if ordem_servico and not os_reutilizada:
        try:
            send_financeiro_push_notification(
                db,
                action="os_generated",
                os_id=ordem_servico.id,
                data={
                    "numero_os": ordem_servico.numero_os,
                    "valor_final": f"{float(ordem_servico.valor_final or 0):.2f}",
                    "agendamento_id": agendamento.id,
                    "atendimento_id": atendimento.id,
                },
                actor_user_id=current_user.id,
            )
        except Exception as exc:
            logger.warning("Falha ao notificar a OS gerada na finalizacao: %s", exc)


def finalizar_atendimento(
    atendimento_id: int,
    payload: AtendimentoFinalizarPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tipo_horario = conclusao._normalizar_tipo_horario_atendimento(payload.tipo_horario)
    atendimento = None
    agendamento = None
    ordem_servico = None
    os_reutilizada = False
    atendimento_status_anterior = ""
    agenda_status_anterior = None

    try:
        conclusao._adquirir_lock_finalizacao(db)
        atendimento = (
            db.query(AtendimentoClinico)
            .filter(AtendimentoClinico.id == atendimento_id)
            .with_for_update()
            .first()
        )
        if not atendimento:
            raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

        atendimento_status_anterior = atendimento.status
        pendencias_conclusao = conclusao._validar_primeira_conclusao_atendimento(
            status_atual=atendimento.status,
            status_destino="Concluido",
            queixa_principal=atendimento.queixa_principal,
            anamnese=atendimento.anamnese,
            exame_fisico=atendimento.exame_fisico,
            dados_clinicos=atendimento.dados_clinicos,
            diagnostico_principal=atendimento.diagnostico_principal,
            diagnostico_secundario=atendimento.diagnostico_secundario,
            diagnostico_diferencial=atendimento.diagnostico_diferencial,
            plano_terapeutico=atendimento.plano_terapeutico,
            confirmado=bool(payload.confirmar_conclusao_pendencias),
        )

        if atendimento.agendamento_id:
            agendamento = conclusao._carregar_e_validar_agendamento_atendimento(
                db,
                agendamento_id=int(atendimento.agendamento_id),
                paciente_id=int(atendimento.paciente_id),
                clinica_id=atendimento.clinica_id,
                atendimento_id_excluir=atendimento.id,
                lock=True,
            )
            agenda_status_anterior = agendamento.status
            if agendamento.status in ATENDIMENTO_AGENDA_STATUS_TERMINAIS:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"A Agenda #{agendamento.id} esta como {agendamento.status}. "
                        "Reabra ou corrija o agendamento antes de finalizar."
                    ),
                )

            origem_atendimento = conclusao._normalizar_origem_atendimento(
                getattr(agendamento, "origem_atendimento", None)
            )
            if not agendamento.servico_id:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Informe o servico na Agenda antes de finalizar o atendimento.",
                )
            if (
                origem_atendimento != ORIGEM_ATENDIMENTO_DOMICILIAR
                and not agendamento.clinica_id
            ):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Informe a clinica na Agenda antes de finalizar o atendimento.",
                )

            ordem_servico = conclusao._buscar_os_ativa(db, agendamento.id)
            os_reutilizada = ordem_servico is not None
            if ordem_servico is None:
                try:
                    valor_servico = atendimento_api.calcular_preco_servico(
                        db=db,
                        clinica_id=agendamento.clinica_id,
                        servico_id=int(agendamento.servico_id),
                        tipo_horario=tipo_horario,
                        usar_preco_clinica=True,
                        origem_atendimento=origem_atendimento,
                    )
                except HTTPException as exc:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Nao foi possivel gerar a OS: {exc.detail}.",
                    ) from exc

                valor_servico = Decimal(valor_servico)
                if valor_servico <= Decimal("0.00"):
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=(
                            "Nao foi possivel gerar a OS: configure um preco maior que zero "
                            "para o servico e o tipo de horario selecionado."
                        ),
                    )

                ordem_servico = OrdemServico(
                    numero_os=conclusao._gerar_numero_os_finalizacao(db),
                    agendamento_id=agendamento.id,
                    paciente_id=int(agendamento.paciente_id),
                    clinica_id=agendamento.clinica_id,
                    servico_id=int(agendamento.servico_id),
                    origem_atendimento=origem_atendimento,
                    data_atendimento=agendamento.inicio,
                    tipo_horario=tipo_horario,
                    valor_servico=valor_servico,
                    desconto=Decimal("0.00"),
                    valor_final=valor_servico,
                    status="Pendente",
                    observacoes=(
                        f"OS gerada pela finalizacao do atendimento {atendimento.id} "
                        f"vinculado ao agendamento {agendamento.id}"
                    ),
                    criado_por_id=current_user.id,
                    criado_por_nome=current_user.nome,
                )
                db.add(ordem_servico)
                db.flush()

            agendamento.status = "Realizado"
            agendamento.atualizado_em = datetime.now()
            agendamento.updated_at = datetime.now()

        atendimento.status = "Concluido"
        atendimento.consulta_concluida = 1
        atendimento.updated_at = datetime.now()
        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "A finalizacao entrou em conflito com outra requisicao. "
                "Recarregue o atendimento; a repeticao e segura."
            ),
        ) from exc
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Falha transacional ao finalizar Atendimento #%s", atendimento_id)
        raise HTTPException(
            status_code=500,
            detail=(
                "Nao foi possivel finalizar o atendimento. "
                "Nenhuma mudanca parcial foi mantida."
            ),
        ) from exc

    db.refresh(atendimento)
    if agendamento:
        db.refresh(agendamento)
    if ordem_servico:
        db.refresh(ordem_servico)

    atendimento_api._emitir_efeitos_finalizacao(
        db=db,
        request=request,
        current_user=current_user,
        atendimento=atendimento,
        agendamento=agendamento,
        ordem_servico=ordem_servico,
        atendimento_status_anterior=atendimento_status_anterior,
        agenda_status_anterior=agenda_status_anterior,
        os_reutilizada=os_reutilizada,
        tipo_horario=tipo_horario,
    )
    if pendencias_conclusao:
        atendimento_api._auditar_conclusao_com_pendencias(
            current_user=current_user,
            atendimento=atendimento,
            pendencias=pendencias_conclusao,
            request=request,
        )

    if agendamento and ordem_servico:
        acao_os = "reutilizada" if os_reutilizada else "gerada"
        mensagem = (
            f"Atendimento finalizado. Agenda #{agendamento.id} realizada e "
            f"OS {ordem_servico.numero_os} {acao_os}."
        )
    else:
        mensagem = "Atendimento finalizado sem Agenda vinculada."

    return {
        "atendimento": atendimento_api._montar_detalhe_atendimento(db, atendimento),
        "agenda": (
            {
                "id": agendamento.id,
                "status": agendamento.status,
                "status_anterior": agenda_status_anterior,
            }
            if agendamento
            else None
        ),
        "ordem_servico": (
            {
                "id": ordem_servico.id,
                "numero_os": ordem_servico.numero_os,
                "valor_final": float(ordem_servico.valor_final or 0),
                "reutilizada": os_reutilizada,
            }
            if ordem_servico
            else None
        ),
        "mensagem": mensagem,
    }


def excluir_atendimento(
    atendimento_id: int,
    request: Request,
    confirmar_exclusao: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).with_for_update().first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    if db.query(DocumentoAtendimento.id).filter(DocumentoAtendimento.atendimento_id == atendimento_id).first():
        raise HTTPException(status_code=409, detail="Atendimento possui documentos clinicos preservados e nao pode ser excluido. Arquive os documentos individualmente.")

    exames_do_atendimento = db.query(Exame).filter(Exame.atendimento_id == atendimento_id).all()
    # Um exame pode estar liberado no portal parceiro mesmo com o atendimento
    # ainda em andamento (liberar_exame_no_portal nao exige status Concluido) -
    # excluir o atendimento inteiro nao pode ser um atalho para contornar o
    # guard de excluir_anexo, que ja bloqueia apagar o unico PDF desse exame.
    tem_exame_liberado_portal = any(is_portal_released_status(e.status) for e in exames_do_atendimento)

    if (conclusao._status_atendimento_concluido(atendimento.status) or tem_exame_liberado_portal) and not confirmar_exclusao:
        motivos = []
        if conclusao._status_atendimento_concluido(atendimento.status):
            motivos.append("esta concluido")
        if tem_exame_liberado_portal:
            motivos.append("tem exame(s) liberado(s) no portal da clinica parceira")
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "codigo": "CONFIRMACAO_EXCLUSAO_ATENDIMENTO_CONCLUIDO",
                "mensagem": (
                    f"Atendimento #{atendimento_id} {' e '.join(motivos)}. Confirme para "
                    "excluir mesmo assim - o agendamento vinculado (se houver) volta "
                    'para "Confirmado", a Ordem de Servico ativa e cancelada, e '
                    "qualquer PDF liberado no portal parceiro e removido definitivamente."
                ),
                "confirmavel": True,
            },
        )

    status_anterior = atendimento.status
    agendamento_id_vinculado = atendimento.agendamento_id
    agendamento = None
    agenda_status_anterior = None
    ordem_servico_cancelada_id = None

    if agendamento_id_vinculado:
        agendamento = db.query(Agendamento).filter(Agendamento.id == agendamento_id_vinculado).first()
        if agendamento:
            agenda_status_anterior = agendamento.status
            agendamento.status = "Confirmado"
            agendamento.atualizado_em = datetime.now()
            agendamento.updated_at = datetime.now()

            ordem_servico_ativa = conclusao._buscar_os_ativa(db, agendamento_id_vinculado)
            if ordem_servico_ativa:
                # O recebimento em lote e o individual usam este mesmo lock.
                # Recarrega o status antes de decidir se ha baixa a desfazer.
                ordem_servico_ativa = _bloquear_os_para_escrita(db, ordem_servico_ativa.id)
                if (
                    not ordem_servico_ativa
                    or ordem_servico_ativa.status not in {"Pendente", "Pago"}
                    or ordem_servico_ativa.agendamento_id != agendamento_id_vinculado
                ):
                    raise HTTPException(409, "A OS vinculada mudou. Recarregue antes de excluir o atendimento.")
                if ordem_servico_ativa.status == "Pago":
                    # Cancelar direto perderia o rastro do recebimento: a
                    # Transacao continuaria "Pago"/"Recebido" e nenhum
                    # CreditoFinanceiro consumido seria restituido, divergindo
                    # do financeiro. Desfaz pelo mesmo fluxo usado manualmente
                    # antes de cancelar a OS.
                    atendimento_api.desfazer_recebimento_ordem(
                        os_id=ordem_servico_ativa.id,
                        request=request,
                        db=db,
                        current_user=current_user,
                    )
                    # O desfazer confirma a propria transacao. Recupera o lock
                    # antes de cancelar, pois outra sessao pode receber de novo.
                    ordem_servico_ativa = _bloquear_os_para_escrita(db, ordem_servico_ativa.id)
                    if (
                        not ordem_servico_ativa
                        or ordem_servico_ativa.status != "Pendente"
                        or ordem_servico_ativa.agendamento_id != agendamento_id_vinculado
                    ):
                        raise HTTPException(409, "A OS mudou apos desfazer o recebimento. Recarregue antes de excluir o atendimento.")
                ordem_servico_ativa.status = "Cancelado"
                ordem_servico_cancelada_id = ordem_servico_ativa.id

    db.query(EvolucaoClinica).filter(EvolucaoClinica.atendimento_id == atendimento_id).delete(
        synchronize_session=False
    )
    db.query(PrescricaoItemAjuste).filter(PrescricaoItemAjuste.atendimento_id == atendimento_id).delete(
        synchronize_session=False
    )

    for exame in exames_do_atendimento:
        arquivos_anexos._excluir_anexos_por_exame(db, exame.id)
        db.delete(exame)

    arquivos_anexos._excluir_anexos_por_atendimento(db, atendimento_id)

    # Todas as receitas, nao so a do dia: um atendimento pode ter
    # complementares emitidas em adendos.
    prescricoes_do_atendimento = (
        db.query(PrescricaoClinica)
        .filter(PrescricaoClinica.atendimento_id == atendimento_id)
        .all()
    )
    for prescricao in prescricoes_do_atendimento:
        itens = db.query(PrescricaoItem).filter(PrescricaoItem.prescricao_id == prescricao.id).all()
        for item in itens:
            db.delete(item)
        db.delete(prescricao)

    atendimento_api.registrar_auditoria(
        current_user=current_user,
        modulo="atendimento",
        entidade="atendimento_clinico",
        entidade_id=atendimento_id,
        acao="ATENDIMENTO_EXCLUIDO",
        descricao=f"Atendimento #{atendimento_id} excluido (status anterior: {status_anterior}).",
        detalhes={
            "status_anterior": status_anterior,
            "agendamento_id": agendamento_id_vinculado,
            "agenda_status_anterior": agenda_status_anterior,
            "agenda_status_novo": agendamento.status if agendamento else None,
            "ordem_servico_cancelada_id": ordem_servico_cancelada_id,
        },
        request=request,
    )
    if agendamento and agenda_status_anterior != agendamento.status:
        atendimento_api.registrar_auditoria(
            current_user=current_user,
            modulo="agenda",
            entidade="agendamento",
            entidade_id=agendamento.id,
            acao="AGENDAMENTO_REVERTIDO_POR_EXCLUSAO_ATENDIMENTO",
            descricao=(
                f"Agenda #{agendamento.id} revertida para \"{agendamento.status}\" "
                f"pela exclusao do Atendimento #{atendimento_id}."
            ),
            detalhes={
                "atendimento_id": atendimento_id,
                "status_anterior": agenda_status_anterior,
                "status_novo": agendamento.status,
                "ordem_servico_cancelada_id": ordem_servico_cancelada_id,
            },
            request=request,
        )

    db.delete(atendimento)
    db.commit()
    return {"message": "Atendimento removido com sucesso.", "id": atendimento_id}
