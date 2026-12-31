"""Registros da biblioteca e aplicações clínicas versionadas."""
from sqlalchemy import JSON, Column, DateTime, ForeignKey, Integer, String, UniqueConstraint, func

from app.db.database import Base


class PresetClinico(Base):
    __tablename__ = "presets_clinicos"

    id = Column(Integer, primary_key=True)
    chave_seed = Column(String(100), unique=True)
    revisao = Column(Integer, nullable=False)
    versao_ativa = Column(Integer)


class PresetClinicoVersao(Base):
    __tablename__ = "presets_clinicos_versoes"

    preset_id = Column(Integer, ForeignKey("presets_clinicos.id"), primary_key=True)
    numero = Column(Integer, primary_key=True)
    status = Column(String(12), nullable=False)
    definicao = Column(JSON, nullable=False)
    autor_id = Column(Integer)
    autor_nome = Column(String(200), nullable=False)
    criado_em = Column(DateTime(timezone=True), nullable=False, server_default=func.now())


class PresetClinicoFavorito(Base):
    __tablename__ = "presets_clinicos_favoritos"

    preset_id = Column(Integer, ForeignKey("presets_clinicos.id"), primary_key=True)
    usuario_id = Column(Integer, primary_key=True)


class PresetClinicoAplicacao(Base):
    __tablename__ = "presets_clinicos_aplicacoes"
    __table_args__ = (UniqueConstraint("atendimento_id", "revisao_id"),)

    id = Column(Integer, primary_key=True)
    atendimento_id = Column(Integer, nullable=False, index=True)
    revisao_id = Column(String(36), nullable=False)
    veterinario_id = Column(Integer, nullable=False)
    veterinario_nome = Column(String(200), nullable=False)
    dados = Column(JSON, nullable=False)
    criado_em = Column(DateTime(timezone=True), nullable=False, server_default=func.now())


class MedicamentoPresetConfiguracao(Base):
    __tablename__ = "medicamentos_presets_configuracoes"

    medicamento_id = Column(Integer, ForeignKey("medicamentos.id"), primary_key=True)
    definicao = Column(JSON, nullable=False)
