"""Fronteira de data dos relatorios e listagens financeiras.

O ultimo dia do periodo deve entrar inteiro (intervalo semiaberto no fuso
America/Fortaleza) e o primeiro instante do dia seguinte deve ficar de fora.

Roda sempre em SQLite. Com FINANCEIRO_TEST_POSTGRES_URL apontando para um banco
PostgreSQL descartavel, repete os mesmos cenarios em PostgreSQL, cada teste num
schema proprio removido ao final.
"""
import os
import sys
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest import mock
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("SECRET_KEY", "financeiro-fronteira-periodo-test-secret-key-123456")

from app.api.v1.endpoints import financeiro
from app.models.financeiro import ContaPagar, ContaReceber, Transacao
from app.services.periodo_financeiro import periodo_para_intervalo

LOCAL = timezone(timedelta(hours=-3))
TABELAS = (Transacao.__table__, ContaPagar.__table__, ContaReceber.__table__)
POSTGRES_URL = os.environ.get("FINANCEIRO_TEST_POSTGRES_URL")

DENTRO_NOVEMBRO = {
    "30/11 00:00 -03": datetime(2026, 11, 30, 0, 0, tzinfo=LOCAL),
    "30/11 15:00 -03": datetime(2026, 11, 30, 15, 0, tzinfo=LOCAL),
    "30/11 23:59 -03": datetime(2026, 11, 30, 23, 59, tzinfo=LOCAL),
}
FORA_NOVEMBRO = datetime(2026, 12, 1, 0, 0, tzinfo=LOCAL)
NOVEMBRO = {"data_inicio": "2026-11-01", "data_fim": "2026-11-30"}


class HojeDezembro(date):
    @classmethod
    def today(cls):
        return cls(2026, 12, 15)


class PeriodoParaIntervaloTest(unittest.TestCase):
    def test_intervalo_semiaberto_em_utc(self):
        intervalo = periodo_para_intervalo("2026-11-01", "2026-11-30")
        self.assertEqual(intervalo.inicio, datetime(2026, 11, 1, 3, 0, tzinfo=timezone.utc))
        self.assertEqual(intervalo.fim_exclusivo, datetime(2026, 12, 1, 3, 0, tzinfo=timezone.utc))

    def test_aceita_date_e_lados_abertos(self):
        vazio = periodo_para_intervalo(None, "")
        self.assertIsNone(vazio.inicio)
        self.assertIsNone(vazio.fim_exclusivo)
        intervalo = periodo_para_intervalo(date(2026, 11, 1), None)
        self.assertEqual(intervalo.inicio, datetime(2026, 11, 1, 3, 0, tzinfo=timezone.utc))
        self.assertIsNone(intervalo.fim_exclusivo)

    def test_rejeita_data_invalida_com_422(self):
        with self.assertRaises(HTTPException) as erro:
            periodo_para_intervalo("2026-11-01", "30/11/2026")
        self.assertEqual(erro.exception.status_code, 422)


class _FronteiraPeriodoCases:
    """Cenarios comuns; as subclasses dizem em qual banco rodam."""

    def criar_engine(self):
        raise NotImplementedError

    def setUp(self):
        self.engine = self.criar_engine()
        for tabela in TABELAS:
            tabela.create(self.engine)
        self.db = Session(self.engine)

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    # ---------- dados ----------

    def _saida(self, quando, valor, categoria="aluguel"):
        self.db.add(Transacao(
            tipo="saida", categoria=categoria, descricao="teste fronteira",
            valor=valor, valor_final=valor, status="Pago", data_transacao=quando,
        ))

    def _semear_saidas(self):
        """Valores distintos permitem saber exatamente quais lancamentos entraram."""
        for valor, quando in zip((1, 10, 100), DENTRO_NOVEMBRO.values()):
            self._saida(quando, valor)
        self._saida(FORA_NOVEMBRO, 1000)
        self._saida(datetime(2026, 10, 31, 23, 59, tzinfo=LOCAL), 10000)
        self.db.commit()

    # ---------- relatorios ----------

    def test_dre_inclui_ultimo_dia_inteiro_e_exclui_dia_seguinte(self):
        self._semear_saidas()
        dre = financeiro.relatorio_dre(**NOVEMBRO, db=self.db, current_user=None)
        self.assertEqual(dre["despesas_operacionais"], [{"categoria": "aluguel", "valor": 111.0}])
        self.assertEqual(dre["total_despesas_operacionais"], 111.0)
        self.assertEqual(dre["lucro_liquido"], -111.0)

    def test_dre_inclui_cada_horario_do_ultimo_dia(self):
        for rotulo, quando in DENTRO_NOVEMBRO.items():
            with self.subTest(rotulo):
                self.db.query(Transacao).delete()
                self._saida(quando, 7)
                self.db.commit()
                dre = financeiro.relatorio_dre(**NOVEMBRO, db=self.db, current_user=None)
                self.assertEqual(dre["total_despesas_operacionais"], 7.0)

    def test_dre_receita_recebida_no_ultimo_dia(self):
        self.db.add(Transacao(
            tipo="entrada", categoria="consulta", descricao="recebimento OS", valor=250,
            valor_final=250, status="Recebido",
            data_transacao=datetime(2026, 11, 30, 15, 0, tzinfo=LOCAL),
        ))
        self.db.commit()
        dre = financeiro.relatorio_dre(**NOVEMBRO, db=self.db, current_user=None)
        self.assertEqual(dre["receita_bruta"], 250.0)

    def test_categorias_inclui_ultimo_dia_e_exclui_dia_seguinte(self):
        self._semear_saidas()
        relatorio = financeiro.relatorio_por_categoria(
            tipo="saida", **NOVEMBRO, db=self.db, current_user=None,
        )
        self.assertEqual(relatorio.total, 111.0)
        self.assertEqual(
            [(c.categoria, c.total, c.quantidade) for c in relatorio.categorias],
            [("aluguel", 111.0, 3)],
        )

    def test_dados_grafico_mensal_novembro(self):
        self._semear_saidas()
        # meses=2 -> [outubro, novembro]; o mes corrente (dezembro) nao entra.
        with mock.patch.object(financeiro, "date", HojeDezembro):
            grafico = financeiro.dados_grafico(tipo="mensal", meses=2, db=self.db, current_user=None)
        self.assertEqual(grafico["labels"], ["Oct/26", "Nov/26"])
        self.assertEqual(grafico["saidas"], [10000.0, 111.0])

    def test_taxas_forma_pagamento_inclui_ultimo_dia(self):
        for quando, taxa in ((DENTRO_NOVEMBRO["30/11 23:59 -03"], 3), (FORA_NOVEMBRO, 5)):
            self.db.add(Transacao(
                tipo="entrada", categoria="consulta", descricao="cartao", valor=100,
                valor_final=100, valor_taxa=taxa, forma_pagamento="credito",
                status="Recebido", data_transacao=quando,
            ))
        self.db.commit()
        relatorio = financeiro.relatorio_taxas_forma_pagamento(
            **NOVEMBRO, clinica_id=None, db=self.db, current_user=None,
        )
        self.assertEqual(relatorio["total_taxa"], 3.0)

    # ---------- listagens ----------

    def test_listar_transacoes_inclui_ultimo_dia(self):
        self._semear_saidas()
        resultado = financeiro.listar_transacoes(
            tipo=None, **NOVEMBRO, clinica_id=None, skip=0, limit=100, db=self.db, current_user=None,
        )
        self.assertEqual(sorted(t.valor_final for t in resultado["items"]), [1, 10, 100])

    def test_conta_pagar_vencendo_no_ultimo_dia_aparece_em_novembro(self):
        self.db.add(ContaPagar(descricao="vence 30/11 00:00", valor=1, data_vencimento=DENTRO_NOVEMBRO["30/11 00:00 -03"]))
        self.db.add(ContaPagar(descricao="vence 30/11 15:00", valor=2, data_vencimento=DENTRO_NOVEMBRO["30/11 15:00 -03"]))
        self.db.add(ContaPagar(descricao="vence 01/12", valor=4, data_vencimento=FORA_NOVEMBRO))
        self.db.commit()
        resultado = financeiro.listar_contas_pagar(
            status=None, **NOVEMBRO, clinica_id=None, skip=0, limit=100, db=self.db, current_user=None,
        )
        self.assertEqual(resultado["total"], 2)
        self.assertEqual(sorted(c.valor for c in resultado["items"]), [1, 2])

    def test_conta_receber_vencendo_no_ultimo_dia_aparece_em_novembro(self):
        self.db.add(ContaReceber(descricao="vence 30/11", valor=1, data_vencimento=DENTRO_NOVEMBRO["30/11 15:00 -03"]))
        self.db.add(ContaReceber(descricao="vence 01/12", valor=4, data_vencimento=FORA_NOVEMBRO))
        self.db.commit()
        resultado = financeiro.listar_contas_receber(
            status=None, **NOVEMBRO, clinica_id=None, skip=0, limit=100, db=self.db, current_user=None,
        )
        self.assertEqual(resultado["total"], 1)
        self.assertEqual(resultado["items"][0].valor, 1)


class FronteiraPeriodoSQLiteTest(_FronteiraPeriodoCases, unittest.TestCase):
    def criar_engine(self):
        return create_engine("sqlite://")


@unittest.skipUnless(POSTGRES_URL, "FINANCEIRO_TEST_POSTGRES_URL nao configurada")
class FronteiraPeriodoPostgresTest(_FronteiraPeriodoCases, unittest.TestCase):
    def criar_engine(self):
        self.schema = f"fronteira_{uuid4().hex[:12]}"
        self.admin = create_engine(POSTGRES_URL)
        with self.admin.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA "{self.schema}"'))
        self.addCleanup(self._remover_schema)
        return create_engine(POSTGRES_URL, connect_args={"options": f"-csearch_path={self.schema}"})

    def _remover_schema(self):
        with self.admin.begin() as conn:
            conn.execute(text(f'DROP SCHEMA "{self.schema}" CASCADE'))
        self.admin.dispose()
