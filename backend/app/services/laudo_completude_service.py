"""Conteúdo mínimo para emitir um ecocardiograma, sem inferir achados clínicos."""
from __future__ import annotations

import re
import unicodedata
from html import unescape
from typing import Any

from app.utils.ecocardiograma_qualitativa import extrair_qualitativa_ecocardiograma_da_descricao


CAMPOS_OBRIGATORIOS_ECO = {
    "valvas": "Valvas",
    "camaras": "Câmaras cardíacas",
    "funcao": "Função cardíaca",
    "pericardio": "Pericárdio",
    "vasos": "Vasos sanguíneos",
    "ad_vd": "Átrio e ventrículo direitos",
}
_PLACEHOLDERS = {
    "na", "nao informado", "nao informada", "nao preenchido", "nao preenchida",
    "pendente", "preencher", "a preencher", "descrever", "null", "none", "undefined",
}


def tem_conteudo_clinico(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    texto = unescape(re.sub(r"<[^>]*>", " ", value))
    texto = "".join(c for c in texto if unicodedata.category(c) != "Cf")
    for linha in texto.splitlines():
        # O editor estruturado agrupa itens como "- Valva mitral: N/A".
        # O rótulo, sozinho, não transforma um placeholder em descrição.
        linha = re.sub(r"^\s*[-*]\s+[^:\n]+:\s*", "", linha)
        linha = unicodedata.normalize("NFKD", linha).encode("ascii", "ignore").decode().lower()
        linha = " ".join(re.sub(r"[^a-z0-9\s]", "", linha).split())
        if re.search(r"[a-z]", linha) and linha not in _PLACEHOLDERS:
            return True
    return False


def pendencias_emissao_laudo(laudo: Any) -> list[str]:
    # PDF externo de ECG, pressão e ultrassom seguem seus próprios contratos.
    if str(getattr(laudo, "tipo", "") or "").strip().lower() != "ecocardiograma":
        return []
    qualitativa = extrair_qualitativa_ecocardiograma_da_descricao(
        getattr(laudo, "descricao", None)
    )
    pendencias = [
        f"Análise qualitativa: {rotulo}"
        for campo, rotulo in CAMPOS_OBRIGATORIOS_ECO.items()
        if not tem_conteudo_clinico(qualitativa.get(campo))
    ]
    if not tem_conteudo_clinico(getattr(laudo, "diagnostico", None)):
        pendencias.append("Conclusão do exame")
    return pendencias


class LaudoIncompletoError(ValueError):
    pass


def exigir_laudo_completo(laudo: Any) -> None:
    pendencias = pendencias_emissao_laudo(laudo)
    if pendencias:
        raise LaudoIncompletoError(
            "Envio e emissão do laudo bloqueados. Preencha os itens obrigatórios:\n- "
            + "\n- ".join(pendencias)
            + "\nQuando houver limitação técnica, registre-a no campo correspondente. "
            "Você pode continuar salvando e revisando o laudo."
        )
