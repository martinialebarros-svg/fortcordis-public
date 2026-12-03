"""Representação, verificação de PDF e remoção dos arquivos vinculados."""

from sqlalchemy.orm import Session

from app.models.atendimento_clinico import AnexoAtendimento
from app.services.atendimento_upload_service import remove_atendimento_attachment_file

from . import datas


def _excluir_anexo_registro(db: Session, anexo: AnexoAtendimento) -> None:
    remove_atendimento_attachment_file(anexo.caminho_arquivo)
    db.delete(anexo)


def _excluir_anexos_por_exame(db: Session, exame_id: int) -> None:
    anexos = db.query(AnexoAtendimento).filter(AnexoAtendimento.exame_id == exame_id).all()
    for anexo in anexos:
        _excluir_anexo_registro(db, anexo)


def _excluir_anexos_por_atendimento(db: Session, atendimento_id: int) -> None:
    anexos = db.query(AnexoAtendimento).filter(AnexoAtendimento.atendimento_id == atendimento_id).all()
    for anexo in anexos:
        _excluir_anexo_registro(db, anexo)


def _anexo_eh_pdf(anexo: AnexoAtendimento) -> bool:
    mime = (anexo.mime_type or "").strip().lower()
    nome = (anexo.nome_original or anexo.url or anexo.caminho_arquivo or "").strip().lower()
    return mime == "application/pdf" or nome.endswith(".pdf")


def _serialize_anexo(anexo: AnexoAtendimento) -> dict:
    download_url = None
    if anexo.caminho_arquivo:
        download_url = f"/api/v1/atendimentos/anexos/{anexo.id}/arquivo"

    mime = anexo.mime_type or ""
    preview_disponivel = bool(
        download_url and (mime.startswith("image/") or mime == "application/pdf")
    )

    return {
        "id": anexo.id,
        "atendimento_id": anexo.atendimento_id,
        "exame_id": anexo.exame_id,
        "evolucao_id": getattr(anexo, "evolucao_id", None),
        "tipo": anexo.tipo,
        "descricao": anexo.descricao or "",
        "url": anexo.url,
        "nome_original": anexo.nome_original or "",
        "tamanho": anexo.tamanho,
        "mime_type": mime,
        "origem": anexo.origem or "externo",
        "download_url": download_url,
        "preview_disponivel": preview_disponivel,
        "created_at": datas._to_iso(anexo.created_at),
    }
