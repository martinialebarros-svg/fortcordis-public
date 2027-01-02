"""Drive the live verification API the way the screens do: form login, then JSON."""

from __future__ import annotations

import json
import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

import httpx

LOCAL = timezone(timedelta(hours=-3))


def past_weekday(iso_weekday: int) -> str:
    day = datetime.now(LOCAL).date() - timedelta(days=8)
    while day.isoweekday() != iso_weekday:
        day -= timedelta(days=1)
    return day.isoformat()


def money(value) -> Decimal:
    return Decimal(str(value)).quantize(Decimal("0.01"))


def fail(evidence: dict, step: str, response: httpx.Response) -> None:
    evidence["failed_step"] = step
    evidence["failed_status"] = response.status_code
    evidence["failed_body"] = response.text[:4000]
    raise SystemExit(f"{step} falhou com HTTP {response.status_code}: {response.text[:500]}")


def login(client: httpx.Client, email: str, password: str) -> dict:
    response = client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    if response.status_code != 200:
        raise SystemExit(f"login falhou com HTTP {response.status_code}: {response.text[:500]}")
    csrf = client.cookies.get("fortcordis_csrf")
    if not csrf:
        raise SystemExit("login nao devolveu o cookie fortcordis_csrf.")
    client.headers["x-csrf-token"] = csrf
    client.headers["Origin"] = str(client.base_url).rstrip("/")
    body = response.json()
    if body.get("email") != email:
        raise SystemExit("login devolveu outro usuario.")
    return body


def main() -> None:
    instance = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    evidence_dir = Path(instance["evidence_dir"])
    evidence_dir.mkdir(parents=True, exist_ok=True)
    fixtures = instance["fixtures"]
    evidence: dict = {"run_id": instance["run_id"], "base_url": instance["base_url"], "steps": []}

    try:
        with httpx.Client(base_url=instance["base_url"], timeout=60.0, follow_redirects=False) as client:
            rejected = client.post(
                "/api/v1/auth/login",
                data={"username": instance["email"], "password": "senha-errada"},
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            if rejected.status_code != 401:
                fail(evidence, "login-rejeita-senha-errada", rejected)
            evidence["steps"].append({"id": "login-rejeita-senha-errada", "status": 401})

            session = login(client, instance["email"], instance["password"])
            evidence["steps"].append({"id": "login", "user_id": session.get("user_id"), "papeis": session.get("papeis")})

            sunday = f"{past_weekday(7)}T10:00:00"
            closed = client.post(
                "/api/v1/agenda",
                json={
                    "paciente_id": fixtures["paciente_id"],
                    "tutor_id": fixtures["tutor_id"],
                    "clinica_id": fixtures["clinica_fortaleza_id"],
                    "servico_id": fixtures["servico_id"],
                    "origem_atendimento": "clinica_parceira",
                    "inicio": sunday,
                    "status": "Agendado",
                },
            )
            if closed.status_code != 422 or "Agenda fechada" not in closed.text:
                fail(evidence, "agenda-fechada-domingo", closed)
            evidence["steps"].append({"id": "agenda-fechada-domingo", "status": 422, "inicio": sunday})

            created = {}
            for key, clinica_id, weekday, expected in (
                ("fortaleza", fixtures["clinica_fortaleza_id"], 1, fixtures["preco_fortaleza_comercial"]),
                ("rm", fixtures["clinica_rm_id"], 2, fixtures["preco_rm_comercial"]),
            ):
                inicio = f"{past_weekday(weekday)}T09:00:00"
                response = client.post(
                    "/api/v1/agenda",
                    json={
                        "paciente_id": fixtures["paciente_id"],
                        "tutor_id": fixtures["tutor_id"],
                        "clinica_id": clinica_id,
                        "servico_id": fixtures["servico_id"],
                        "origem_atendimento": "clinica_parceira",
                        "inicio": inicio,
                        "status": "Agendado",
                    },
                )
                if response.status_code != 201:
                    fail(evidence, f"criar-agendamento-{key}", response)
                body = response.json()
                viewed = client.get(f"/api/v1/agenda/{body['id']}")
                if viewed.status_code != 200:
                    fail(evidence, f"ver-agendamento-{key}", viewed)
                viewed_body = viewed.json()
                if viewed_body.get("paciente") != fixtures["paciente_nome"]:
                    fail(evidence, f"ver-agendamento-{key}", viewed)
                if viewed_body.get("status") != "Agendado":
                    fail(evidence, f"ver-agendamento-{key}", viewed)

                realized = client.patch(
                    f"/api/v1/agenda/{body['id']}/status",
                    params={"status": "Realizado", "tipo_horario": "comercial"},
                )
                if realized.status_code != 200 or "os_gerada" not in realized.json():
                    fail(evidence, f"gerar-os-{key}", realized)
                os_info = realized.json()["os_gerada"]
                if money(os_info["valor_final"]) != money(expected):
                    fail(evidence, f"preco-os-{key}", realized)
                order = client.get(f"/api/v1/ordens-servico/{os_info['id']}")
                if order.status_code != 200:
                    fail(evidence, f"ver-os-{key}", order)
                order_body = order.json()
                if money(order_body.get("valor_final")) != money(expected):
                    fail(evidence, f"ver-os-{key}", order)
                if order_body.get("status") != "Pendente":
                    fail(evidence, f"ver-os-{key}", order)

                price = client.get(
                    f"/api/v1/tabelas-preco/clinica/{clinica_id}/preco",
                    params={"servico_id": fixtures["servico_id"], "tipo_horario": "comercial"},
                )
                if price.status_code != 200 or money(price.json().get("preco")) != money(expected):
                    fail(evidence, f"tabela-preco-{key}", price)

                created[key] = {
                    "agendamento_id": body["id"],
                    "inicio": inicio,
                    "os_id": os_info["id"],
                    "numero_os": os_info["numero_os"],
                    "valor_final": str(money(expected)),
                    "tabela_preco": str(money(price.json()["preco"])),
                }
                evidence["steps"].append({"id": f"jornada-{key}", **created[key]})

            fortaleza_os = created["fortaleza"]["os_id"]
            valor = created["fortaleza"]["valor_final"]
            baixa = client.patch(
                f"/api/v1/ordens-servico/{fortaleza_os}/receber",
                json={
                    "desconto": 0,
                    "pagamentos": [{"forma_pagamento": "pix", "valor": float(valor)}],
                    "destino_credito_excedente": "nenhum",
                },
            )
            if baixa.status_code != 200:
                fail(evidence, "baixa", baixa)
            paid = client.get(f"/api/v1/ordens-servico/{fortaleza_os}")
            if paid.status_code != 200 or paid.json().get("status") != "Pago":
                fail(evidence, "ver-baixa", paid)
            other = client.get(f"/api/v1/ordens-servico/{created['rm']['os_id']}")
            if other.status_code != 200 or other.json().get("status") != "Pendente":
                fail(evidence, "os-rm-continua-pendente", other)
            evidence["steps"].append({
                "id": "baixa",
                "os_id": fortaleza_os,
                "status": "Pago",
                "valor": valor,
                "outra_os_status": "Pendente",
            })
            evidence["ok"] = True
    finally:
        (evidence_dir / "jornada.json").write_text(
            json.dumps(evidence, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    if not evidence.get("ok"):
        raise SystemExit("jornada incompleta")
    print(json.dumps({"ok": True, "evidence": str(evidence_dir / "jornada.json")}))


if __name__ == "__main__":
    main()
