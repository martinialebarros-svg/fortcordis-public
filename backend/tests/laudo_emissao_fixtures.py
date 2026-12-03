"""Laudos completos para testar entrega sem depender de texto clínico real."""
from app.models.laudo import Laudo
from app.services.laudo_completude_service import CAMPOS_OBRIGATORIOS_ECO
from app.utils.ecocardiograma_qualitativa import extrair_qualitativa_ecocardiograma_da_descricao


def laudo_pronto_para_emissao(**dados):
    if dados.get('tipo') == 'ecocardiograma':
        descricao = dados.get('descricao') or ''
        qualitativa = extrair_qualitativa_ecocardiograma_da_descricao(descricao)
        faltantes = [campo for campo in CAMPOS_OBRIGATORIOS_ECO if not qualitativa.get(campo)]
        if faltantes:
            if not qualitativa:
                descricao += '\n## Avaliacao Qualitativa\n'
            descricao += '\n' + '\n'.join(
                f'- {campo}: Descrição de teste registrada.' for campo in faltantes)
            dados['descricao'] = descricao
        dados.setdefault('diagnostico', 'Conclusão de teste registrada.')
    return Laudo(**dados)
