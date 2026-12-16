"""Create an empty SQLite database and seed only synthetic verification data.

Run with DATABASE_URL already pointing at the disposable file. This script
never reads production credentials and never connects to a remote database.
"""

from __future__ import annotations

import json
import os
import pkgutil
import sys
from decimal import Decimal
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

os.environ.setdefault("APP_ENV", "development")
os.environ.setdefault("AUTH_PROVIDER", "legacy")
os.environ.setdefault("FORTCORDIS_PROCESS_ROLE", "api")
os.environ.setdefault("SECRET_KEY", "verificacao-local-secret-key-1234567890")

database_url = os.environ.get("DATABASE_URL", "")
if not database_url.startswith("sqlite"):
    raise SystemExit("prepare_instance recusou DATABASE_URL que nao e SQLite local.")
if any(host in database_url for host in ("fortcordis.com", "supabase.co", "amazonaws.com")):
    raise SystemExit("prepare_instance recusou um endereco que parece de producao.")


def main() -> None:
    destination = Path(sys.argv[1])
    email = os.environ["VERIFY_ADMIN_EMAIL"]
    password = os.environ["VERIFY_ADMIN_PASSWORD"]

    from passlib.context import CryptContext
    from sqlalchemy.orm import sessionmaker

    import app.models as models_pkg

    for module in pkgutil.walk_packages(models_pkg.__path__, models_pkg.__name__ + "."):
        __import__(module.name)
    from app.db.database import Base, engine
    from app.models.clinica import Clinica
    from app.models.paciente import Paciente
    from app.models.papel import Papel
    from app.models.servico import Servico
    from app.models.tabela_preco import PrecoServico, TabelaPreco
    from app.models.tutor import Tutor
    from app.models.user import User
    from migrations.runner import run_migrations

    Base.metadata.create_all(bind=engine)
    run_migrations()

    db = sessionmaker(bind=engine, autoflush=False)()
    try:
        admin_papel = Papel(nome="admin", descricao="Administrador de verificacao")
        user = User(
            email=email,
            nome="Verificacao Fort Cordis",
            senha_hash=CryptContext(schemes=["bcrypt"], deprecated="auto").hash(password),
            ativo=1,
            papeis=[admin_papel],
        )
        tutor = Tutor(
            nome="Tutor Verificacao",
            nome_key="tutor verificacao",
            telefone="85900000001",
            whatsapp="85900000001",
            email="tutor.verificacao@fortcordis.invalid",
            ativo=1,
            identificacao_pendente=False,
            endereco="Rua da Verificacao",
            numero="10",
            bairro="Aldeota",
            cidade="Fortaleza",
            estado="CE",
            latitude=-3.7327,
            longitude=-38.5267,
        )
        db.add_all([admin_papel, user, tutor])
        db.flush()

        paciente = Paciente(
            nome="Pet Verificacao",
            nome_key="pet verificacao",
            tutor_id=tutor.id,
            especie="Canina",
            raca="Sem raca definida",
            sexo="M",
            ativo=1,
        )
        servico = Servico(
            nome="Ecocardiograma",
            descricao="Exame sintetico da verificacao",
            duracao_minutos=30,
            ativo=True,
            preco=Decimal("100.00"),
            preco_fortaleza_comercial=Decimal("280.00"),
            preco_fortaleza_plantao=Decimal("360.00"),
            preco_rm_comercial=Decimal("350.00"),
            preco_rm_plantao=Decimal("450.00"),
            preco_domiciliar_comercial=Decimal("420.00"),
            preco_domiciliar_plantao=Decimal("520.00"),
        )
        fortaleza = Clinica(
            nome="Clinica Verificacao Fortaleza",
            cidade="Fortaleza",
            estado="CE",
            endereco="Rua Sintetica",
            numero="100",
            bairro="Aldeota",
            telefone="8530000001",
            email="fortaleza.verificacao@fortcordis.invalid",
            whatsapps=[],
            ativo=True,
            tabela_preco_id=1,
            latitude=-3.7327,
            longitude=-38.5267,
        )
        metropolitana = Clinica(
            nome="Clinica Verificacao Maracanau",
            cidade="Maracanau",
            estado="CE",
            endereco="Avenida Sintetica",
            numero="200",
            bairro="Centro",
            telefone="8530000002",
            email="rm.verificacao@fortcordis.invalid",
            whatsapps=[],
            ativo=True,
            tabela_preco_id=2,
            latitude=-3.8768,
            longitude=-38.6256,
        )
        db.add_all([paciente, servico, fortaleza, metropolitana])
        db.flush()

        db.add_all(
            [
                TabelaPreco(id=1, nome="Fortaleza", descricao="Tabela sintetica", ativo=1),
                TabelaPreco(id=2, nome="Regiao Metropolitana", descricao="Tabela sintetica", ativo=1),
                PrecoServico(
                    tabela_preco_id=1,
                    servico_id=servico.id,
                    preco_comercial=Decimal("280.00"),
                    preco_plantao=Decimal("360.00"),
                ),
                PrecoServico(
                    tabela_preco_id=2,
                    servico_id=servico.id,
                    preco_comercial=Decimal("350.00"),
                    preco_plantao=Decimal("450.00"),
                ),
            ]
        )
        db.commit()
        fixtures = {
            "email": email,
            "user_id": user.id,
            "tutor_id": tutor.id,
            "paciente_id": paciente.id,
            "paciente_nome": paciente.nome,
            "servico_id": servico.id,
            "servico_nome": servico.nome,
            "clinica_fortaleza_id": fortaleza.id,
            "clinica_rm_id": metropolitana.id,
            "preco_fortaleza_comercial": "280.00",
            "preco_rm_comercial": "350.00",
        }
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(fixtures, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "fixtures": str(destination)}))


if __name__ == "__main__":
    main()
