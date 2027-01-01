"""Aviso de laudo liberado por WhatsApp e equipe do exame: números de WhatsApp
cadastrados da clínica e dos parceiros, chaves de destino e de idempotência
dos envios, resumo e mensagem do último aviso, a equipe cirúrgica do exame e
os envios ao tutor.

Antes ficavam em app/api/v1/endpoints/laudos.py, que continua reexportando
todos os nomes; o texto de cada função é o mesmo.
"""

from datetime import datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.atendimento_clinico import AtendimentoClinico
from app.models.laudo import Exame, Laudo
from app.models.portal_partner import PORTAL_PARTNER_TYPE_VETERINARIO, PortalPartnerProfile
from app.services.laudo_portal_liberacao import _partners_liberados_by_exame_id
from app.services.whatsapp_agenda_service import normalize_whatsapp_number
from app.services.whatsapp_template_delivery_service import (
    WhatsAppTemplateDeliveryError,
    WhatsAppTemplateDeliveryUncertain,
)


def _registered_clinic_whatsapp_numbers(clinica: Any) -> list[str]:
    values = list(getattr(clinica, "whatsapps", None) or [])
    values.append(getattr(clinica, "telefone", None))
    return _normalized_whatsapp_numbers(values)


def _registered_partner_whatsapp_numbers(partner: Any) -> list[str]:
    """Numeros do veterinario parceiro, na ordem em que valem como destino."""
    return _normalized_whatsapp_numbers(
        [getattr(partner, "whatsapp", None), getattr(partner, "telefone", None)]
    )


def _normalized_whatsapp_numbers(values: list[Any]) -> list[str]:
    numbers: list[str] = []
    for value in values:
        try:
            normalized = normalize_whatsapp_number(value)
        except HTTPException:
            continue
        if normalized not in numbers:
            numbers.append(normalized)
    return numbers


# Chaves de destino do aviso por WhatsApp: e com elas que o seletor da tela diz
# quem deve receber, e sob elas que o ultimo envio fica guardado no laudo.
DESTINO_AVISO_CLINICA = "clinica"


def _chave_destino_veterinario(partner_id: Any) -> str:
    return f"veterinario:{int(partner_id)}"


def _partner_whatsapp_idempotency_key(base_key: str) -> str:
    """Chave derivada para o parceiro.

    O aviso vai para dois numeros com conteudo diferente, e o servico do
    WhatsApp recusa a mesma chave com conteudo diferente. A chave da clinica
    continua sendo a recebida do cliente; a do parceiro deriva dela, dentro do
    limite de 128 caracteres que o servico aceita.
    """
    return f"{str(base_key)[:124]}-vet"


def _erro_aviso_whatsapp(exc: WhatsAppTemplateDeliveryError) -> str:
    if isinstance(exc, WhatsAppTemplateDeliveryUncertain):
        return (
            "Não foi possível confirmar o envio pelo WhatsApp. "
            "Confira a conversa antes de reenviar: a mensagem pode ter chegado."
        )
    return str(exc)


def _link_fallback_idempotency_key(base_key: str) -> str:
    """Chave da degradacao para o modelo sem link.

    O servico do WhatsApp recusa a mesma chave com conteudo diferente (409), e a
    tentativa com link ja pode ter gravado a chave original. A degradacao precisa
    entao de chave propria.
    """
    return f"{str(base_key)[:121]}-nolink"


def _partner_whatsapp_idempotency_key_por_vinculo(base_key: str, partner_id: int) -> str:
    """Chave dos veterinarios que entram por vinculo de clinica.

    O nomeado mantem `<base>-vet`, a chave ja em producao desde #151. Os demais
    derivam com o proprio id para nao colidir entre si nem com a do nomeado,
    dentro do limite de 128 caracteres.
    """
    sufixo = f"-vet{int(partner_id)}"
    return f"{str(base_key)[: 128 - len(sufixo)]}{sufixo}"


def _iso_ou_nulo(value: datetime | None) -> str | None:
    return value.isoformat() if value else None


def _resumo_destino_aviso_whatsapp(
    *,
    destination: str | None,
    result: dict[str, Any] | None,
    erro: str | None,
    motivo: str | None,
) -> dict[str, Any]:
    if destination is None:
        return {"status": "ignorado", "motivo": motivo}
    if erro is not None:
        return {"status": "falhou", "destination_suffix": destination[-4:], "erro": erro}
    return {
        "status": "enviado",
        "destination_suffix": destination[-4:],
        "message_id": (result or {}).get("message_id"),
        "idempotent": bool((result or {}).get("idempotent")),
    }


def _mensagem_aviso_whatsapp(
    *,
    clinica_enviada: bool,
    parceiro_enviado: bool,
    parceiro_erro: str | None,
) -> str:
    if clinica_enviada and parceiro_enviado:
        destinos = "para a clinica e para o veterinario parceiro"
    elif parceiro_enviado:
        destinos = "para o veterinario parceiro"
    else:
        destinos = "para a clinica"
    mensagem = f"Aviso enviado {destinos} pelo WhatsApp oficial da Fort Cordis."
    if parceiro_erro:
        mensagem = f"{mensagem} O envio para o veterinario parceiro falhou: {parceiro_erro}"
    return mensagem


def _equipe_do_exame(db: Session, laudo: Laudo, exame: Exame):
    from app.models.agendamento import Agendamento

    if exame.paciente_id != laudo.paciente_id:
        return {}
    agenda_id = laudo.agendamento_id
    if exame.atendimento_id:
        atendimento = db.get(AtendimentoClinico, exame.atendimento_id)
        if not atendimento or atendimento.paciente_id != laudo.paciente_id:
            return {}
        if agenda_id and atendimento.agendamento_id != agenda_id:
            return {}
        if laudo.clinic_id and atendimento.clinica_id != laudo.clinic_id:
            return {}
        agenda_id = atendimento.agendamento_id
    if not agenda_id:
        return {}
    ag = db.get(Agendamento, agenda_id)
    if not ag or ag.paciente_id != laudo.paciente_id or ag.clinica_id != laudo.clinic_id:
        return {}
    papeis: dict[int, list[str]] = {}
    for pid, papel in ((ag.cirurgiao_id, "Cirurgião"),
                       (ag.anestesista_id, "Anestesista")):
        if pid:
            papeis.setdefault(pid, []).append(papel)
    if not papeis:
        return {}
    parceiros = db.query(PortalPartnerProfile).filter(
        PortalPartnerProfile.id.in_(papeis),
        PortalPartnerProfile.tipo == PORTAL_PARTNER_TYPE_VETERINARIO,
        PortalPartnerProfile.ativo.is_(True),
    ).all()
    # Uma tela aberta antes de uma revogação não pode devolver o acesso.
    liberados = _partners_liberados_by_exame_id(db, [exame.id]).get(exame.id, set())
    return {
        f"equipe:{ag.id}:{ag.equipe_versao or 0}:{exame.id}:{vet.id}:" + ("avisar" if vet.id in liberados else "liberar"): (vet, papeis[vet.id])
        for vet in parceiros
    }


def _load_envios_whatsapp_tutor(db: Session, laudos: list[Laudo]) -> dict[int, dict[str, Any]]:
    """Recupera envios antigos pela auditoria, em lote e sem reenviar o PDF."""
    from app.models.auditoria_evento import AuditoriaEvento

    envios = {
        laudo.id: laudo.whatsapp_envios["tutor"]
        for laudo in laudos
        if (laudo.whatsapp_envios or {}).get("tutor", {}).get("status")
    }
    pendentes = [str(laudo.id) for laudo in laudos if laudo.id not in envios]
    if pendentes:
        registros = (
            db.query(AuditoriaEvento.entidade_id, func.max(AuditoriaEvento.created_at))
            .filter(
                AuditoriaEvento.modulo == "laudos",
                AuditoriaEvento.entidade == "laudo",
                AuditoriaEvento.acao == "LAUDO_DOMICILIAR_PDF_WHATSAPP_ENVIADO",
                AuditoriaEvento.entidade_id.in_(pendentes),
            )
            .group_by(AuditoriaEvento.entidade_id)
            .all()
        )
        for laudo_id, enviado_em in registros:
            envios[int(laudo_id)] = {"status": "enviado", "em": enviado_em.isoformat(), "erro": None}
    return envios
