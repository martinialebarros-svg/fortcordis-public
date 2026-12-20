"""Criação e atualização da consulta, identificação do paciente e auditoria das alterações clínicas."""

from datetime import datetime
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import AtendimentoClinico
from app.models.laudo import Exame
from app.models.paciente import Paciente
from app.models.user import User
from app.schemas.atendimento import AtendimentoCreatePayload, AtendimentoUpdatePayload

from app.services.equipe_cirurgica import validar_equipe

from . import conclusao, datas
from . import prescricoes as regras_prescricao
from .datas import ATENDIMENTO_LOCAL_TZ


def _resolver_tutor_paciente(db: Session, paciente_id: int) -> Optional[int]:
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente nao encontrado.")
    if paciente.mesclado_em_id:
        raise HTTPException(409, f"Paciente mesclado. Selecione o cadastro principal #{paciente.mesclado_em_id}.")
    if paciente.tutor_id:
        from app.services.tutor_identidade_service import exigir_tutor_utilizavel
        exigir_tutor_utilizavel(db, paciente.tutor_id)
    return paciente.tutor_id


def _resolver_especie_paciente(db: Session, paciente_id: int) -> Optional[str]:
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        return None
    return (paciente.especie or "").strip() or None


def criar_atendimento(
    payload: AtendimentoCreatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    status_atendimento = conclusao._normalizar_status_atendimento(payload.status or "Triagem")
    triagem = payload.triagem
    diagnostico = conclusao._normalizar_diagnostico(payload.diagnostico)
    pendencias_conclusao = conclusao._validar_primeira_conclusao_atendimento(
        status_atual=None,
        status_destino=status_atendimento,
        queixa_principal=payload.queixa_principal,
        anamnese=payload.anamnese,
        exame_fisico=payload.exame_fisico,
        dados_clinicos=payload.dados_clinicos,
        diagnostico_principal=diagnostico["diagnostico_principal"],
        diagnostico_secundario=diagnostico["diagnostico_secundario"],
        diagnostico_diferencial=diagnostico["diagnostico_diferencial"],
        plano_terapeutico=payload.plano_terapeutico,
        confirmado=bool(payload.confirmar_conclusao_pendencias),
    )

    agendamento = None
    if payload.agendamento_id:
        agendamento = conclusao._carregar_e_validar_agendamento_atendimento(
            db,
            agendamento_id=payload.agendamento_id,
            paciente_id=payload.paciente_id,
            clinica_id=payload.clinica_id,
        )
        if status_atendimento == "Concluido":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "Atendimentos vinculados devem ser criados em andamento e concluidos "
                    "pela acao Finalizar atendimento."
                ),
            )
    clinica_id = (
        payload.clinica_id
        if payload.clinica_id is not None
        else (agendamento.clinica_id if agendamento else None)
    )
    data_atendimento = (
        datas._parse_datetime(payload.data_atendimento)
        or (agendamento.inicio if agendamento else None)
        or datetime.now(ATENDIMENTO_LOCAL_TZ)
    )
    tutor_id = _resolver_tutor_paciente(db, payload.paciente_id)
    especie = _resolver_especie_paciente(db, payload.paciente_id)

    validar_equipe(db, payload.cirurgiao_id, payload.anestesista_id)
    atendimento = AtendimentoClinico(
        cirurgiao_id=payload.cirurgiao_id,
        anestesista_id=payload.anestesista_id,
        paciente_id=payload.paciente_id,
        tutor_id=tutor_id,
        clinica_id=clinica_id,
        agendamento_id=payload.agendamento_id,
        veterinario_id=current_user.id,
        especie=especie,
        data_atendimento=data_atendimento,
        status=status_atendimento,
        # Triagem
        peso=triagem.peso if triagem else None,
        temperatura=triagem.temperatura if triagem else None,
        frequencia_cardiaca=triagem.frequencia_cardiaca if triagem else None,
        frequencia_respiratoria=triagem.frequencia_respiratoria if triagem else None,
        pressao_arterial=triagem.pressao_arterial if triagem else None,
        saturacao_oxigenio=triagem.saturacao_oxigenio if triagem else None,
        escore_condicion_corpo=triagem.escore_condicion_corpo if triagem else None,
        mucosas=triagem.mucosas if triagem else None,
        hidratacao=triagem.hidratacao if triagem else None,
        triagem_observacoes=triagem.triagem_observacoes if triagem else None,
        triagem_concluida=1 if payload.triagem_concluida else 0,
        # Consulta
        queixa_principal=payload.queixa_principal or "",
        anamnese=payload.anamnese or "",
        exame_fisico=payload.exame_fisico or "",
        dados_clinicos=payload.dados_clinicos or "",
        # DiagnÃ³sticos
        diagnostico_principal=diagnostico["diagnostico_principal"] or "",
        diagnostico_secundario=diagnostico["diagnostico_secundario"] or "",
        diagnostico_diferencial=diagnostico["diagnostico_diferencial"] or "",
        prognostico=diagnostico["prognostico"],
        # Tratamento
        plano_terapeutico=payload.plano_terapeutico or "",
        # Retorno
        retorno_recomendado=payload.retorno_recomendado or "",
        motivo_retorno=payload.motivo_retorno or "",
        observacoes=payload.observacoes or "",
        consulta_concluida=(
            1 if status_atendimento == "Concluido" else (1 if payload.consulta_concluida else 0)
        ),
        created_at=datetime.now(),
        updated_at=datetime.now(),
        criado_por_id=current_user.id,
        criado_por_nome=current_user.nome,
    )
    db.add(atendimento)
    try:
        db.flush()
        atendimento_api._sync_exames(db, atendimento, payload.exames, current_user)
        atendimento_api._sync_prescricao(db, atendimento, payload.prescricao, current_user)
    except IntegrityError as exc:
        conclusao._raise_atendimento_integrity_conflict(
            db,
            agendamento_id=payload.agendamento_id,
            exc=exc,
        )

    conclusao._commit_atendimento_com_guard(db, agendamento_id=payload.agendamento_id)
    db.refresh(atendimento)
    if pendencias_conclusao:
        atendimento_api._auditar_conclusao_com_pendencias(
            current_user=current_user,
            atendimento=atendimento,
            pendencias=pendencias_conclusao,
            request=request,
        )
    return atendimento_api._montar_detalhe_atendimento(db, atendimento)


_CAMPOS_CONTEUDO_CLINICO_AUDITAVEIS = (
    "paciente_id",
    "tutor_id",
    "clinica_id",
    "agendamento_id",
    "especie",
    "status",
    "data_atendimento",
    "triagem_concluida",
    "consulta_concluida",
    "peso",
    "temperatura",
    "frequencia_cardiaca",
    "frequencia_respiratoria",
    "pressao_arterial",
    "saturacao_oxigenio",
    "escore_condicion_corpo",
    "mucosas",
    "hidratacao",
    "triagem_observacoes",
    "queixa_principal",
    "anamnese",
    "exame_fisico",
    "dados_clinicos",
    "diagnostico_principal",
    "diagnostico_secundario",
    "diagnostico_diferencial",
    "prognostico",
    "plano_terapeutico",
    "retorno_recomendado",
    "motivo_retorno",
    "observacoes",
)


def _snapshot_conteudo_clinico(atendimento: AtendimentoClinico) -> dict:
    valores = {campo: getattr(atendimento, campo) for campo in _CAMPOS_CONTEUDO_CLINICO_AUDITAVEIS}
    valores["data_atendimento"] = datas._to_operational_iso(atendimento.data_atendimento)
    return valores


def _snapshot_exames(db: Session, atendimento_id: int) -> list:
    campos = ("id", "paciente_id", "catalogo_exame_id", "painel_exame_id", "painel_exame_nome",
              "tipo_exame", "categoria_exame", "preparo", "prioridade", "status", "resultado",
              "valor_referencia", "unidade", "observacoes", "valor", "laudo_id",
              "data_solicitacao", "data_resultado")
    textos = {"painel_exame_nome", "tipo_exame", "categoria_exame", "preparo", "prioridade",
              "status", "resultado", "valor_referencia", "unidade", "observacoes"}
    exames = (db.query(Exame).filter(Exame.atendimento_id == atendimento_id)
              .populate_existing().order_by(Exame.id.asc()).all())
    return [{campo: (datas._to_operational_iso(getattr(exame, campo)) if campo.startswith("data_")
                     else (getattr(exame, campo) or "") if campo in textos
                     else getattr(exame, campo)) for campo in campos} for exame in exames]


def _diff_conteudo_clinico(antes: dict, depois: dict) -> dict:
    return {
        campo: {"antes": antes[campo], "depois": depois[campo]}
        for campo in antes
        if antes[campo] != depois[campo]
    }


def _auditar_conteudo_clinico_atualizado(
    db: Session,
    *,
    current_user: User,
    atendimento: AtendimentoClinico,
    alteracoes: dict,
    request: Optional[Request] = None,
) -> None:
    """PUT /atendimentos/{id} e o unico caminho de escrita do prontuario (save
    manual e autosave): sem isso, diagnostico/triagem/queixa podiam ser
    reescritos a qualquer momento sem nenhum rastro de quem mudou o que."""
    atendimento_api.registrar_auditoria(
        db=db,
        current_user=current_user,
        modulo="atendimento",
        entidade="atendimento_clinico",
        entidade_id=atendimento.id,
        acao="ATENDIMENTO_CONTEUDO_CLINICO_ATUALIZADO",
        descricao=(
            f"Atendimento #{atendimento.id} teve conteudo clinico atualizado: "
            + ", ".join(sorted(alteracoes))
        ),
        detalhes={"paciente_id": atendimento.paciente_id, "alteracoes": alteracoes},
        request=request,
    )


def atualizar_atendimento(
    atendimento_id: int,
    payload: AtendimentoUpdatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    request: Request = None,
):
    atendimento = (db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id)
                   .populate_existing().with_for_update().first())
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    conteudo_clinico_antes = _snapshot_conteudo_clinico(atendimento)
    if payload.exames is not None:
        conteudo_clinico_antes["exames"] = _snapshot_exames(db, atendimento.id)

    data = payload.model_dump(
        exclude_unset=True,
        exclude={"triagem", "diagnostico", "confirmar_desvinculo_agendamento"},
    )

    paciente_destino = (
        data["paciente_id"]
        if data.get("paciente_id") is not None
        else atendimento.paciente_id
    )
    clinica_destino = data.get("clinica_id", atendimento.clinica_id)
    agendamento_atual = atendimento.agendamento_id
    agendamento_destino = data.get("agendamento_id", agendamento_atual)
    # Os guards da finalizacao transacional avaliam o vinculo relevante: um PUT
    # parcial com `agendamento_id: null` nao pode zerar a referencia e escapar.
    agendamento_referencia = agendamento_destino or agendamento_atual
    desvinculando_agendamento = bool(
        "agendamento_id" in data and not data["agendamento_id"] and agendamento_atual
    )
    agendamento_validado = None
    if agendamento_destino:
        agendamento_validado = conclusao._carregar_e_validar_agendamento_atendimento(
            db,
            agendamento_id=int(agendamento_destino),
            paciente_id=int(paciente_destino),
            clinica_id=clinica_destino,
            atendimento_id_excluir=atendimento.id,
        )
        if clinica_destino is None:
            clinica_destino = agendamento_validado.clinica_id

    status_atual = atendimento.status
    if conclusao._status_atendimento_concluido(status_atual) and paciente_destino != atendimento.paciente_id:
        raise HTTPException(status_code=409, detail="A correcao de um atendimento concluido deve preservar o paciente original.")
    status_destino = atendimento.status
    if "status" in data and data["status"] is not None:
        status_destino = conclusao._normalizar_status_atendimento(data["status"])

    alteracoes_diagnostico = {}
    if payload.diagnostico is not None:
        diagnostico_normalizado = conclusao._normalizar_diagnostico(payload.diagnostico)
        campos_diagnostico = (
            {"diagnostico_principal"}
            if isinstance(payload.diagnostico, str)
            else payload.diagnostico.model_fields_set
        )
        alteracoes_diagnostico = {
            campo: diagnostico_normalizado[campo] for campo in campos_diagnostico
        }
    # Validar o estado que sera salvo: campos omitidos em um bloco parcial
    # preservam os valores existentes, inclusive na primeira conclusao.
    diagnostico_destino = {
        "diagnostico_principal": atendimento.diagnostico_principal,
        "diagnostico_secundario": atendimento.diagnostico_secundario,
        "diagnostico_diferencial": atendimento.diagnostico_diferencial,
        "prognostico": atendimento.prognostico,
        **alteracoes_diagnostico,
    }
    pendencias_conclusao = conclusao._validar_primeira_conclusao_atendimento(
        status_atual=status_atual,
        status_destino=status_destino,
        queixa_principal=data.get("queixa_principal", atendimento.queixa_principal),
        anamnese=data.get("anamnese", atendimento.anamnese),
        exame_fisico=data.get("exame_fisico", atendimento.exame_fisico),
        dados_clinicos=data.get("dados_clinicos", atendimento.dados_clinicos),
        diagnostico_principal=diagnostico_destino["diagnostico_principal"],
        diagnostico_secundario=diagnostico_destino["diagnostico_secundario"],
        diagnostico_diferencial=diagnostico_destino["diagnostico_diferencial"],
        plano_terapeutico=data.get("plano_terapeutico", atendimento.plano_terapeutico),
        confirmado=bool(payload.confirmar_conclusao_pendencias),
    )
    if (
        agendamento_referencia
        and status_destino == "Concluido"
        and not conclusao._status_atendimento_concluido(status_atual)
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Use a acao Finalizar atendimento para concluir o prontuario, "
                "a Agenda e a OS em uma unica operacao."
            ),
        )
    if (
        conclusao._status_atendimento_concluido(status_atual)
        and not conclusao._status_atendimento_concluido(status_destino)
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "A edicao preserva o status Concluido. Recarregue o atendimento e "
                "salve as correcoes mantendo a conclusao; nao e necessario reabrir "
                "o registro para editar seu conteudo."
            ),
        )
    alterando_vinculo_agendamento = bool(
        "agendamento_id" in data and agendamento_destino != agendamento_atual
    )
    if alterando_vinculo_agendamento and conclusao._status_atendimento_concluido(status_atual):
        # Um prontuario concluido sustenta a Agenda realizada e a OS gerada: nem
        # desvincular (agendamento_id: null) nem reatribuir para OUTRO agendamento
        # nao-nulo pode acontecer fora do fluxo explicito de finalizacao/reabertura.
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Um atendimento concluido nao pode ter o vinculo com o agendamento "
                "alterado: o vinculo sustenta a Agenda realizada e a OS gerada."
            ),
        )
    if desvinculando_agendamento:
        if not payload.confirmar_desvinculo_agendamento:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "codigo": "CONFIRMACAO_DESVINCULO_AGENDAMENTO",
                    "mensagem": (
                        "Confirme a desvinculacao deste prontuario do agendamento "
                        f"#{agendamento_atual}."
                    ),
                    "confirmavel": True,
                    "agendamento_id": agendamento_atual,
                },
            )

    if "paciente_id" in data and data["paciente_id"] is not None:
        atendimento.paciente_id = data["paciente_id"]
        atendimento.tutor_id = _resolver_tutor_paciente(db, atendimento.paciente_id)
        atendimento.especie = _resolver_especie_paciente(db, atendimento.paciente_id)

    alteracoes_equipe = {
        campo: data[campo] for campo in ("cirurgiao_id", "anestesista_id")
        if campo in data and data[campo] != getattr(atendimento, campo)
    }
    validar_equipe(db, *alteracoes_equipe.values())
    for campo, valor in alteracoes_equipe.items():
        setattr(atendimento, campo, valor)

    if "clinica_id" in data:
        atendimento.clinica_id = clinica_destino
    elif agendamento_validado and atendimento.clinica_id is None:
        atendimento.clinica_id = clinica_destino
    if "agendamento_id" in data:
        atendimento.agendamento_id = data["agendamento_id"]
    if "status" in data and data["status"] is not None:
        atendimento.status = status_destino

    if "data_atendimento" in data:
        atendimento.data_atendimento = datas._parse_datetime(data["data_atendimento"]) or atendimento.data_atendimento

    # Triagem
    if payload.triagem is not None:
        for campo, valor in payload.triagem.model_dump(exclude_unset=True).items():
            setattr(atendimento, campo, valor)

    if "triagem_concluida" in data:
        atendimento.triagem_concluida = data["triagem_concluida"]
    if "consulta_concluida" in data:
        atendimento.consulta_concluida = data["consulta_concluida"]
    if conclusao._status_atendimento_concluido(status_destino):
        atendimento.consulta_concluida = 1

    # Diagnosticos: null/vazio explicitos limpam somente o campo informado.
    for campo, valor in alteracoes_diagnostico.items():
        setattr(atendimento, campo, valor)

    for field in [
        "queixa_principal",
        "anamnese",
        "exame_fisico",
        "dados_clinicos",
        "diagnostico_principal",
        "diagnostico_secundario",
        "diagnostico_diferencial",
        "plano_terapeutico",
        "retorno_recomendado",
        "motivo_retorno",
        "observacoes",
    ]:
        if field in data and data[field] is not None:
            setattr(atendimento, field, data[field])

    atendimento.updated_at = datetime.now()

    try:
        if payload.exames is not None:
            atendimento_api._sync_exames(db, atendimento, payload.exames, current_user)
        if "prescricao" in data and payload.prescricao is not None:
            prescricao_alvo = regras_prescricao._buscar_prescricao_principal(db, atendimento.id)
            prescricao_antes = regras_prescricao._snapshot_prescricao(db, prescricao_alvo, reler=True)
            prescricao_alvo = atendimento_api._sync_prescricao(
                db, atendimento, payload.prescricao, current_user, prescricao=prescricao_alvo,
            )
            regras_prescricao._auditar_edicao_prescricao(
                db, current_user=current_user, atendimento=atendimento,
                prescricao=prescricao_alvo, antes=prescricao_antes, request=request,
            )
        conteudo_clinico_depois = _snapshot_conteudo_clinico(atendimento)
        if payload.exames is not None:
            db.flush()
            conteudo_clinico_depois["exames"] = _snapshot_exames(db, atendimento.id)
        alteracoes_conteudo_clinico = _diff_conteudo_clinico(
            conteudo_clinico_antes, conteudo_clinico_depois,
        )
        if alteracoes_conteudo_clinico:
            _auditar_conteudo_clinico_atualizado(
                db, current_user=current_user, atendimento=atendimento,
                alteracoes=alteracoes_conteudo_clinico, request=request,
            )
        conclusao._commit_atendimento_com_guard(
            db, agendamento_id=atendimento.agendamento_id,
            atendimento_id_excluir=atendimento.id,
        )
    except IntegrityError as exc:
        conclusao._raise_atendimento_integrity_conflict(
            db, agendamento_id=atendimento.agendamento_id, exc=exc,
            atendimento_id_excluir=atendimento.id,
        )
    except Exception:
        db.rollback()
        raise
    db.refresh(atendimento)
    if desvinculando_agendamento:
        atendimento_api._auditar_desvinculo_agendamento(
            current_user=current_user,
            atendimento=atendimento,
            agendamento_id=agendamento_atual,
            request=request,
        )
    if pendencias_conclusao:
        atendimento_api._auditar_conclusao_com_pendencias(
            current_user=current_user,
            atendimento=atendimento,
            pendencias=pendencias_conclusao,
            request=request,
        )
    return atendimento_api._montar_detalhe_atendimento(db, atendimento)
