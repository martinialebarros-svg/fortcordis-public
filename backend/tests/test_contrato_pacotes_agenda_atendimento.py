"""Contratos dos caminhos Python e da precedência de rotas após a extração."""

import unittest
from unittest.mock import patch

from starlette.routing import Match

from app.api.v1.endpoints import agenda, atendimento
from app.services import auditoria_service


# Contrato de stage anterior à extração dos handlers.
ROTAS_AGENDA = [
    ("GET", ""),
    ("GET", "/relacionados"),
    ("GET", "/resumo-financeiro"),
    ("GET", "/configuracao"),
    ("GET", "/assistente/contexto"),
    ("GET", "/hoje"),
    ("GET", "/stream"),
    ("POST", "/geocode-endereco-tutor"),
    ("POST", "/oportunidades-dia"),
    ("POST", "/sugestoes-horario"),
    ("POST", "/assistente/validar-oferta"),
    ("POST", "/sugestao-proximidade"),
    ("POST", "/assistente/ofertas"),
    ("GET", "/assistente/metricas"),
    ("POST", "/assistente/encerramento"),
    ("GET", "/{agendamento_id}"),
    ("POST", ""),
    ("PUT", "/{agendamento_id}"),
    ("PATCH", "/{agendamento_id}/status"),
    ("POST", "/{agendamento_id}/reabilitar-reserva"),
    ("DELETE", "/{agendamento_id}"),
    ("GET", "/{agendamento_id}/equipe"),
    ("PUT", "/{agendamento_id}/equipe"),
]

ROTAS_ATENDIMENTO = [
    ("GET", ""),
    ("GET", "/exames/catalogo"),
    ("POST", "/exames/catalogo"),
    ("PUT", "/exames/catalogo/{exame_id}"),
    ("DELETE", "/exames/catalogo/{exame_id}"),
    ("GET", "/paineis"),
    ("POST", "/paineis"),
    ("PUT", "/paineis/{painel_id}"),
    ("DELETE", "/paineis/{painel_id}"),
    ("GET", "/frases-clinicas"),
    ("POST", "/frases-clinicas"),
    ("PUT", "/frases-clinicas/{phrase_id}"),
    ("DELETE", "/frases-clinicas/{phrase_id}"),
    ("POST", "/frases-clinicas/{phrase_id}/restaurar"),
    ("GET", "/documentos/templates"),
    ("POST", "/documentos/templates"),
    ("PUT", "/documentos/templates/{template_id}"),
    ("DELETE", "/documentos/templates/{template_id}"),
    ("POST", "/documentos/templates/{template_id}/restaurar"),
    ("GET", "/{atendimento_id}/historico-edicoes"),
    ("GET", "/{atendimento_id}/documentos"),
    ("POST", "/{atendimento_id}/documentos"),
    ("PUT", "/{atendimento_id}/documentos/{documento_id}"),
    ("DELETE", "/{atendimento_id}/documentos/{documento_id}"),
    ("POST", "/{atendimento_id}/documentos/{documento_id}/restaurar"),
    ("GET", "/contexto"),
    ("GET", "/{atendimento_id}"),
    ("GET", "/{atendimento_id}/prescricao/pdf"),
    ("GET", "/{atendimento_id}/prescricoes/{prescricao_id}/pdf"),
    ("GET", "/{atendimento_id}/prescricao/controle-especial/pdf"),
    ("GET", "/{atendimento_id}/prescricoes/{prescricao_id}/controle-especial/pdf"),
    ("POST", "/prescricao/preview"),
    ("GET", "/{atendimento_id}/exames/pdf"),
    ("GET", "/{atendimento_id}/documentos/{documento_id}/pdf"),
    ("POST", ""),
    ("PUT", "/{atendimento_id}"),
    ("POST", "/{atendimento_id}/finalizar"),
    ("DELETE", "/{atendimento_id}"),
    ("GET", "/medicamentos/banco"),
    ("POST", "/medicamentos/banco"),
    ("PUT", "/medicamentos/banco/{medicamento_id}"),
    ("DELETE", "/medicamentos/banco/{medicamento_id}"),
    ("GET", "/{atendimento_id}/evolucoes"),
    ("POST", "/{atendimento_id}/evolucoes"),
    ("GET", "/{atendimento_id}/adendos"),
    ("POST", "/{atendimento_id}/adendos"),
    ("POST", "/{atendimento_id}/prescricoes"),
    ("PUT", "/{atendimento_id}/prescricoes/{prescricao_id}"),
    ("GET", "/upload-metrics/dedupe"),
    ("POST", "/upload-metrics/dedupe/cleanup"),
    ("GET", "/upload-metrics/dedupe/cleanup/status"),
    ("POST", "/exames/{exame_id}/portal/liberar"),
    ("POST", "/exames/{exame_id}/portal/revogar"),
    ("GET", "/{atendimento_id}/anexos"),
    ("POST", "/{atendimento_id}/anexos"),
    ("POST", "/{atendimento_id}/anexos/upload"),
    ("GET", "/anexos/{anexo_id}/arquivo"),
    ("DELETE", "/anexos/{anexo_id}"),
    ("GET", "/paciente/{paciente_id}/alertas"),
    ("POST", "/paciente/{paciente_id}/alertas"),
    ("PUT", "/alertas/{alerta_id}"),
    ("DELETE", "/alertas/{alerta_id}"),
    ("GET", "/paciente/{paciente_id}/historico"),
    ("GET", "/paciente/{paciente_id}/timeline"),
]


class ContratoPacotesTest(unittest.TestCase):
    def test_metodos_e_caminhos_preservam_a_ordem_de_stage(self):
        for pacote, esperadas in ((agenda, ROTAS_AGENDA), (atendimento, ROTAS_ATENDIMENTO)):
            with self.subTest(pacote=pacote.__name__):
                registradas = [
                    (metodo, rota.path)
                    for rota in pacote.router.routes
                    for metodo in sorted(rota.methods)
                ]
                self.assertEqual(registradas, esperadas)

    def test_substituicao_publica_fica_restrita_ao_dominio(self):
        with patch.object(auditoria_service, "registrar_auditoria") as compartilhada:
            with patch.object(agenda, "registrar_auditoria") as da_agenda:
                self.assertIs(agenda.registrar_auditoria, da_agenda)
                self.assertIs(atendimento.registrar_auditoria, compartilhada)
            self.assertIs(agenda.registrar_auditoria, compartilhada)

    def test_imports_publicos_apontam_para_a_implementacao_registrada(self):
        self.assertIs(agenda.SugestaoHorarioPayload, agenda.modelos.SugestaoHorarioPayload)
        for pacote in (agenda, atendimento):
            for rota in pacote.router.routes:
                with self.subTest(pacote=pacote.__name__, rota=rota.path):
                    self.assertIs(getattr(pacote, rota.name), rota.endpoint)

    def test_rotas_estaticas_e_rotas_com_id_resolvem_para_o_handler_correto(self):
        casos = (
            (agenda.router, "/relacionados", agenda.listar_relacionados_agenda),
            (agenda.router, "/hoje", agenda.agendamentos_hoje),
            (agenda.router, "/123", agenda.obter_agendamento),
            (atendimento.router, "/contexto", atendimento.obter_contexto_agendamento),
            (atendimento.router, "/123", atendimento.obter_atendimento),
        )
        for router, path, esperado in casos:
            with self.subTest(path=path):
                scope = {"type": "http", "method": "GET", "path": path}
                primeira = next(rota for rota in router.routes if rota.matches(scope)[0] == Match.FULL)
                self.assertIs(primeira.endpoint, esperado)
