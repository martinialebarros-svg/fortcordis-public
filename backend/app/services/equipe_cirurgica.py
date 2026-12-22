from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.portal_partner import PortalPartnerProfile


def validar_equipe(db: Session, *ids: int | None) -> None:
    selecionados = {valor for valor in ids if valor is not None}
    if not selecionados:
        return
    ativos = db.query(PortalPartnerProfile.id).filter(
        PortalPartnerProfile.id.in_(selecionados),
        PortalPartnerProfile.ativo.is_(True),
        PortalPartnerProfile.tipo == "veterinario",
    ).count()
    if ativos != len(selecionados):
        raise HTTPException(status_code=422, detail="Selecione veterinários parceiros ativos para a equipe.")
