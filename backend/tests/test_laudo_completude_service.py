import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.laudo_completude_service import (
    CAMPOS_OBRIGATORIOS_ECO, LaudoIncompletoError, exigir_laudo_completo,
    pendencias_emissao_laudo, tem_conteudo_clinico,
)


def eco_completo(**changes):
    data = dict(tipo='ecocardiograma', diagnostico='Exame sem alterações significativas.',
                descricao='## Avaliação Qualitativa\n' + '\n'.join(
                    f'- {key}: Avaliação registrada pelo examinador.'
                    for key in CAMPOS_OBRIGATORIOS_ECO))
    data.update(changes)
    return SimpleNamespace(**data)


class LaudoCompletudeTest(unittest.TestCase):
    def test_descricao_ausente_bloqueia_com_todos_os_itens(self):
        laudo = eco_completo(descricao=None, diagnostico='')
        self.assertEqual(len(pendencias_emissao_laudo(laudo)), 7)
        with self.assertRaisesRegex(LaudoIncompletoError, 'Valvas'):
            exigir_laudo_completo(laudo)

    def test_texto_solto_medidas_e_estrutura_nao_aplicada_nao_substituem_pdf(self):
        laudo = eco_completo(descricao='## Medidas Ecocardiograficas\n- DIVEd: 30\n- valvas: Normais')
        laudo.anexos = '{"ecocardiograma_estruturado":{"usar_no_laudo":false,"fields":{"valvas":"Normais"}}}'
        self.assertEqual(len(pendencias_emissao_laudo(laudo)), 6)

    def test_cada_secao_e_obrigatoria(self):
        for campo, rotulo in CAMPOS_OBRIGATORIOS_ECO.items():
            with self.subTest(campo=campo):
                laudo = eco_completo()
                laudo.descricao = laudo.descricao.replace(
                    f'- {campo}: Avaliação registrada pelo examinador.', f'- {campo}:')
                self.assertEqual(pendencias_emissao_laudo(laudo), [f'Análise qualitativa: {rotulo}'])

    def test_conclusao_e_obrigatoria_independentemente_da_qualitativa(self):
        self.assertEqual(pendencias_emissao_laudo(eco_completo(diagnostico='  ')), ['Conclusão do exame'])

    def test_placeholders_e_formatacao_vazia_nao_contam(self):
        for value in (None, '', ' ', '\u200b', '\xa0', '--', '.', 'N/A', 'NÃO INFORMADO',
                      'Pendente', '<p><br></p>', '&nbsp;', 123, False, '123',
                      '- Valva mitral: N/A\n- Valva tricúspide: pendente', '- Valva mitral:'):
            with self.subTest(value=value):
                self.assertFalse(tem_conteudo_clinico(value))

    def test_limite_tecnico_explicito_e_texto_multilinha_sao_validos(self):
        laudo = eco_completo()
        laudo.descricao = laudo.descricao.replace('Avaliação registrada pelo examinador.',
            'Não avaliado por limitação da janela acústica.')
        self.assertEqual(pendencias_emissao_laudo(laudo), [])
        exigir_laudo_completo(laudo)
        laudo.descricao += '\n## Outra seção\n- valvas: texto fora do laudo'
        exigir_laudo_completo(laudo)

    def test_nao_impõe_qualitativa_de_eco_a_outros_tipos(self):
        for tipo in ('eletrocardiograma', 'pressao_arterial', 'ultrassonografia_abdominal'):
            with self.subTest(tipo=tipo):
                exigir_laudo_completo(SimpleNamespace(tipo=tipo, descricao=None, diagnostico=None))

    def test_mesma_regra_independe_de_status_e_anexos(self):
        for status in ('Rascunho', 'Finalizado', 'Liberado no portal'):
            with self.subTest(status=status):
                laudo = eco_completo(descricao='')
                laudo.status = status
                with self.assertRaises(LaudoIncompletoError):
                    exigir_laudo_completo(laudo)


if __name__ == '__main__':
    unittest.main()
