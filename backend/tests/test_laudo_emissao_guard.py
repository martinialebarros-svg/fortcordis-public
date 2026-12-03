import os
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

os.environ.setdefault('DATABASE_URL', 'sqlite:///:memory:')
os.environ.setdefault('SECRET_KEY', 'laudo-completude-tests-secret-key-1234567890')
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import HTTPException
from app.api.v1.endpoints import laudos, portal
from app.services.laudo_completude_service import CAMPOS_OBRIGATORIOS_ECO


class LaudoEmissaoGuardTest(unittest.TestCase):
    def setUp(self):
        self.laudo = SimpleNamespace(id=1, tipo='ecocardiograma', descricao='', diagnostico='',
            status=laudos.PORTAL_RELEASED_STATUS, paciente_id=2, clinic_id=3,
            veterinario_parceiro_id=None, portal_download_suspenso=False, agendamento_id=4)
        self.db = MagicMock()
        self.db.query.return_value.filter.return_value.first.return_value = self.laudo
        self.user = SimpleNamespace(id=7, nome='Veterinário')

    def assertBloqueado(self, call):
        with self.assertRaises(HTTPException) as caught:
            call()
        self.assertEqual(caught.exception.status_code, 422)
        self.assertIn('Análise qualitativa: Valvas', caught.exception.detail)
        self.assertIn('Conclusão', caught.exception.detail)
        self.db.commit.assert_not_called()

    def test_pdf_direto_bloqueia_antes_de_consultar_cache(self):
        with patch.object(laudos, 'compute_laudo_pdf_cache_key') as cache, patch.object(laudos, 'render_laudo_pdf') as render:
            self.assertBloqueado(lambda: laudos.gerar_pdf_laudo(1, self.db, self.user))
            cache.assert_not_called()
            render.assert_not_called()

    def test_job_bloqueia_antes_de_enfileirar(self):
        with patch.object(laudos, 'enqueue_laudo_pdf_job') as enqueue:
            self.assertBloqueado(lambda: laudos.criar_job_pdf_laudo(1, self.db, self.user))
            enqueue.assert_not_called()

    def test_download_de_job_antigo_tambem_e_bloqueado(self):
        job = SimpleNamespace(laudo_id=1, status=laudos.JOB_STATUS_COMPLETED, arquivo_caminho='/tmp/antigo.pdf')
        with patch.object(laudos, 'get_laudo_pdf_job_for_user', return_value=job):
            self.assertBloqueado(lambda: laudos.baixar_pdf_laudo_pronto(1, self.db, self.user))

    def test_portal_nao_publica_nem_altera_status(self):
        self.laudo.status = 'Finalizado'
        with patch.object(laudos, '_sincronizar_exame_liberado_para_portal') as sync:
            self.assertBloqueado(lambda: laudos._liberar_laudo_para_portal(1, MagicMock(), self.db, self.user))
            self.assertEqual(self.laudo.status, 'Finalizado')
            sync.assert_not_called()

    def test_whatsapp_do_portal_nao_envia_aviso(self):
        with patch.object(laudos, '_veterinarios_destinatarios_do_laudo') as destinations:
            self.assertBloqueado(lambda: laudos.avisar_laudo_liberado_por_whatsapp(
                1, MagicMock(), MagicMock(), self.db, self.user))
            destinations.assert_not_called()

    def test_whatsapp_domiciliar_nao_envia_pdf(self):
        with patch.object(laudos, 'send_report_pdf_in_customer_window') as send:
            self.assertBloqueado(lambda: laudos.enviar_laudo_domiciliar_ao_tutor(
                1, MagicMock(), MagicMock(), self.db, self.user))
            send.assert_not_called()

    def test_pdf_desatualizado_nao_sai_apos_completar_o_laudo(self):
        self.laudo.descricao = '## Avaliacao Qualitativa\n' + '\n'.join(
            f'- {campo}: Avaliação registrada.' for campo in CAMPOS_OBRIGATORIOS_ECO)
        self.laudo.diagnostico = 'Conclusão registrada.'
        job = SimpleNamespace(laudo_id=1, status=laudos.JOB_STATUS_COMPLETED, cache_key='versao-antiga')
        with patch.object(laudos, 'get_laudo_pdf_job_for_user', return_value=job), \
             patch.object(laudos, 'compute_laudo_pdf_cache_key', return_value='versao-atual'):
            with self.assertRaises(HTTPException) as caught:
                laudos.baixar_pdf_laudo_pronto(1, self.db, self.user)
            self.assertEqual(caught.exception.status_code, 409)
            self.assertIn('Gere novamente', caught.exception.detail)

    def test_token_externo_antigo_nao_entrega_arquivo_apos_perder_qualitativa(self):
        for actor in ("clinica", "parceiro", "tutor"):
            with self.subTest(actor=actor):
                attachment = SimpleNamespace(id=5, exame_id=9)
                attachment_query = MagicMock()
                attachment_query.filter.return_value.first.return_value = attachment
                laudo_query = MagicMock()
                laudo_query.join.return_value.filter.return_value.first.return_value = self.laudo
                self.db.query.side_effect = [attachment_query, laudo_query]
                token = SimpleNamespace(anexo_id=5, exame_id=9, actor_type=actor, actor_id=3, clinica_id=3)
                request = SimpleNamespace(headers={portal.PORTAL_DOWNLOAD_TOKEN_HEADER: "token-antigo"})
                with patch.object(portal, 'get_current_portal_download_token', return_value=token), \
                     patch.object(portal, '_marcar_exame_visualizado_no_portal') as mark, \
                     patch.object(portal, 'build_attachment_download_response') as download:
                    with self.assertRaises(HTTPException) as caught:
                        portal.baixar_arquivo_anexo_portal(5, request, self.db)
                    self.assertEqual(caught.exception.status_code, 423)
                    mark.assert_not_called()
                    download.assert_not_called()

    def test_eco_completo_pode_gerar_job(self):
        self.laudo.descricao = '## Avaliação Qualitativa\n' + '\n'.join(
            f'- {campo}: Avaliação registrada.' for campo in CAMPOS_OBRIGATORIOS_ECO)
        self.laudo.diagnostico = 'Conclusão registrada.'
        with patch.object(laudos, 'enqueue_laudo_pdf_job', return_value={'job_id': 5}) as enqueue:
            self.assertEqual(laudos.criar_job_pdf_laudo(1, self.db, self.user), {'job_id': 5})
            enqueue.assert_called_once_with(self.db, 1, 7)


if __name__ == '__main__':
    unittest.main()
