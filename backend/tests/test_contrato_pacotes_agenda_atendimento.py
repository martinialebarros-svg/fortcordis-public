"""Contratos dos caminhos Python e da precedência de rotas após a extração."""

import unittest

from starlette.routing import Match

from app.api.v1.endpoints import agenda, atendimento


class ContratoPacotesTest(unittest.TestCase):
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
