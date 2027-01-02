#!/usr/bin/env python3
"""Launch, check, drive and stop a disposable Fort Cordis instance.

No production database, no deploy. Evidence stays under verification/evidence.
"""

from __future__ import annotations

import argparse
import json
import os
import signal
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
VERIFICATION = ROOT / "verification"
RUN_ROOT = VERIFICATION / ".run"
EVIDENCE_ROOT = VERIFICATION / "evidence"
CURRENT = RUN_ROOT / "current.json"


def instance_path(explicit: str | None) -> Path:
    if explicit:
        return Path(explicit)
    env = os.environ.get("VERIFY_INSTANCE")
    if env:
        return Path(env)
    if CURRENT.exists():
        return Path(json.loads(CURRENT.read_text(encoding="utf-8"))["instance"])
    raise SystemExit("Nenhuma instancia de verificacao. Rode launch antes.")


def read_instance(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def write_instance(path: Path, data: dict) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    try:
        os.kill(pid, 0)
    except OSError:
        return False
    return True


def kill_group(pid: int) -> None:
    if pid <= 0 or not pid_alive(pid):
        return
    try:
        os.killpg(pid, signal.SIGTERM)
    except OSError:
        try:
            os.kill(pid, signal.SIGTERM)
        except OSError:
            return
    for _ in range(30):
        if not pid_alive(pid):
            return
        time.sleep(0.1)
    try:
        os.killpg(pid, signal.SIGKILL)
    except OSError:
        try:
            os.kill(pid, signal.SIGKILL)
        except OSError:
            return


def child_env(data: dict) -> dict:
    env = os.environ.copy()
    env.update(
        {
            "DATABASE_URL": f"sqlite:///{data['database']}",
            "SECRET_KEY": data["secret_key"],
            "APP_ENV": "development",
            "AUTH_PROVIDER": "legacy",
            "FORTCORDIS_PROCESS_ROLE": "api",
            "WHATSAPP_AGENDA_ENABLED": "false",
            "WHATSAPP_BOT_ENABLED": "false",
            "WHATSAPP_BOT_AUTO_SEND_ENABLED": "false",
            "AI_ECHO_ASSISTANT_ENABLED": "false",
            "ATENDIMENTO_IA_ENABLED": "false",
            "GOOGLE_MAPS_API_KEY": "",
            "GOOGLE_MAPS_AGENDA_CACHE_FIRST": "true",
            "LOGISTICA_ALLOW_LIVE_GOOGLE_LOOKUPS_ON_READ": "false",
            "VERIFY_ADMIN_EMAIL": data["email"],
            "VERIFY_ADMIN_PASSWORD": data["password"],
            "UPLOAD_DIR": str(Path(data["state_dir"]) / "uploads"),
        }
    )
    return env


def wait_http(url: str, timeout: float) -> dict:
    deadline = time.time() + timeout
    last_error = "sem resposta"
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as response:
                body = response.read().decode("utf-8")
                return json.loads(body)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
            last_error = str(exc)
            time.sleep(0.4)
    raise SystemExit(f"A instancia nao ficou pronta em {url}: {last_error}")


def command_launch(_: argparse.Namespace) -> None:
    run_id = os.environ.get("VERIFY_RUN_ID") or time.strftime("%Y%m%d%H%M%S") + f"-{os.getpid()}"
    state_dir = RUN_ROOT / run_id
    evidence_dir = EVIDENCE_ROOT / run_id
    state_dir.mkdir(parents=True, exist_ok=False)
    evidence_dir.mkdir(parents=True, exist_ok=True)
    instance_file = state_dir / "instance.json"
    database = state_dir / "fortcordis.sqlite"
    data = {
        "run_id": run_id,
        "state_dir": str(state_dir),
        "evidence_dir": str(evidence_dir),
        "database": str(database),
        "email": os.environ.get("VERIFY_ADMIN_EMAIL", "verificacao@fortcordis.invalid"),
        "password": os.environ.get("VERIFY_ADMIN_PASSWORD", "verificacao-local-somente"),
        "secret_key": os.environ.get("VERIFY_SECRET_KEY", "verificacao-local-secret-key-" + run_id),
        "port": free_port(),
        "pid": 0,
        "ui_pid": 0,
        "ui_port": 0,
        "fixtures": {},
    }
    data["base_url"] = f"http://127.0.0.1:{data['port']}"
    if len(data["secret_key"]) < 32:
        raise SystemExit("VERIFY_SECRET_KEY precisa ter pelo menos 32 caracteres.")
    write_instance(instance_file, data)

    prepare = subprocess.run(
        [sys.executable, str(VERIFICATION / "prepare_instance.py"), str(state_dir / "fixtures.json")],
        cwd=BACKEND,
        env=child_env(data),
        text=True,
        capture_output=True,
        check=False,
    )
    (state_dir / "prepare.log").write_text(prepare.stdout + "\n" + prepare.stderr, encoding="utf-8")
    if prepare.returncode != 0:
        raise SystemExit(f"Preparacao do banco falhou.\n{prepare.stderr[-2000:]}")
    data["fixtures"] = json.loads((state_dir / "fixtures.json").read_text(encoding="utf-8"))

    log_handle = (state_dir / "uvicorn.log").open("w", encoding="utf-8")
    process = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(data["port"]),
            "--log-level",
            "info",
        ],
        cwd=BACKEND,
        env=child_env(data),
        stdout=log_handle,
        stderr=subprocess.STDOUT,
        start_new_session=True,
    )
    data["pid"] = process.pid
    write_instance(instance_file, data)
    try:
        health = wait_http(data["base_url"] + "/health", timeout=90)
    except SystemExit:
        kill_group(process.pid)
        log_tail = (state_dir / "uvicorn.log").read_text(encoding="utf-8")[-2000:]
        raise SystemExit(f"API nao subiu.\n{log_tail}")
    if health.get("database") != "connected":
        kill_group(process.pid)
        raise SystemExit(f"API subiu sem banco conectado: {health}")
    RUN_ROOT.mkdir(parents=True, exist_ok=True)
    CURRENT.write_text(json.dumps({"instance": str(instance_file)}), encoding="utf-8")
    print(json.dumps({"ok": True, "instance": str(instance_file), "base_url": data["base_url"], "evidence_dir": str(evidence_dir)}))


def command_doctor(args: argparse.Namespace) -> None:
    path = instance_path(args.instance)
    data = read_instance(path)
    if not pid_alive(int(data.get("pid") or 0)):
        raise SystemExit("O processo da API desta instancia nao esta no ar.")
    health = wait_http(data["base_url"] + "/health", timeout=10)
    if health.get("database") != "connected":
        raise SystemExit(f"Banco da instancia nao esta conectado: {health}")
    if not str(data["database"]).endswith(".sqlite") or not Path(data["database"]).exists():
        raise SystemExit("A instancia nao aponta para o SQLite descartavel criado pelo launch.")
    print(json.dumps({
        "ok": True,
        "base_url": data["base_url"],
        "pid": data["pid"],
        "database": data["database"],
        "email": data["email"],
        "health": health.get("status"),
    }))


def command_drive(args: argparse.Namespace) -> None:
    path = instance_path(args.instance)
    command_doctor(argparse.Namespace(instance=str(path)))
    result = subprocess.run(
        [sys.executable, str(VERIFICATION / "drive_journey.py"), str(path)],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=False,
    )
    sys.stdout.write(result.stdout)
    sys.stderr.write(result.stderr)
    if result.returncode != 0:
        raise SystemExit(result.returncode)


def command_ui(args: argparse.Namespace) -> None:
    path = instance_path(args.instance)
    data = read_instance(path)
    command_doctor(argparse.Namespace(instance=str(path)))
    if not int(data.get("ui_pid") or 0) or not pid_alive(int(data["ui_pid"])):
        data["ui_port"] = free_port()
        log_handle = (Path(data["state_dir"]) / "next.log").open("w", encoding="utf-8")
        env = os.environ.copy()
        env["API_BACKEND_URL"] = data["base_url"]
        env["AUTH_COOKIE_NAME"] = "fortcordis_session"
        env["CSRF_COOKIE_NAME"] = "fortcordis_csrf"
        process = subprocess.Popen(
            ["npm", "run", "dev", "--", "--hostname", "127.0.0.1", "--port", str(data["ui_port"])],
            cwd=BACKEND.parent / "frontend",
            env=env,
            stdout=log_handle,
            stderr=subprocess.STDOUT,
            start_new_session=True,
        )
        data["ui_pid"] = process.pid
        data["ui_url"] = f"http://127.0.0.1:{data['ui_port']}"
        write_instance(path, data)
        deadline = time.time() + 300
        ready = False
        while time.time() < deadline:
            if not pid_alive(process.pid):
                tail = (Path(data["state_dir"]) / "next.log").read_text(encoding="utf-8")[-2000:]
                raise SystemExit(f"Next.js encerrou antes de responder.\n{tail}")
            try:
                with urllib.request.urlopen(data["ui_url"], timeout=2) as response:
                    if response.status == 200:
                        ready = True
                        break
            except (urllib.error.URLError, TimeoutError, OSError):
                time.sleep(0.5)
        if not ready:
            raise SystemExit("Next.js nao respondeu a tempo.")
    env = os.environ.copy()
    env["VERIFY_INSTANCE"] = str(path)
    env["VERIFY_UI_URL"] = data.get("ui_url") or f"http://127.0.0.1:{data['ui_port']}"
    env["NODE_PATH"] = str(ROOT / "frontend" / "node_modules")
    script = VERIFICATION / "ui" / "login_smoke.mjs"
    result = subprocess.run(["node", str(script)], cwd=ROOT, env=env, text=True, capture_output=True, check=False)
    sys.stdout.write(result.stdout)
    sys.stderr.write(result.stderr)
    if result.returncode != 0:
        raise SystemExit(result.returncode or 1)


def command_cleanup(args: argparse.Namespace) -> None:
    path = instance_path(args.instance)
    data = read_instance(path)
    evidence = data.get("evidence_dir")
    kill_group(int(data.get("ui_pid") or 0))
    kill_group(int(data.get("pid") or 0))
    database = Path(data["database"])
    if database.exists() and database.name == "fortcordis.sqlite" and "verification" in str(database):
        database.unlink()
    if CURRENT.exists():
        current = json.loads(CURRENT.read_text(encoding="utf-8"))
        if current.get("instance") == str(path):
            CURRENT.unlink()
    if evidence and not (Path(evidence) / "jornada.json").exists() and not (Path(evidence) / "login-ui.json").exists():
        print(json.dumps({"ok": True, "evidence_kept": evidence, "note": "nenhuma prova gravada ainda"}))
        return
    print(json.dumps({"ok": True, "evidence_kept": evidence}))


def command_prove(args: argparse.Namespace) -> None:
    command_launch(args)
    path = instance_path(None)
    try:
        command_doctor(argparse.Namespace(instance=str(path)))
        command_drive(argparse.Namespace(instance=str(path)))
    finally:
        command_cleanup(argparse.Namespace(instance=str(path)))
    data = read_instance(path)
    proof = Path(data["evidence_dir"]) / "jornada.json"
    if not proof.exists():
        raise SystemExit("A limpeza apagou a prova. Isso invalida a verificacao.")
    payload = json.loads(proof.read_text(encoding="utf-8"))
    if not payload.get("ok"):
        raise SystemExit("A prova ficou gravada, mas a jornada nao concluiu.")
    print(json.dumps({"ok": True, "evidence": str(proof)}))


def main() -> None:
    parser = argparse.ArgumentParser(description="Verificacao local do Fort Cordis")
    parser.add_argument("--instance", default=None)
    sub = parser.add_subparsers(dest="command", required=True)
    for name in ("launch", "doctor", "drive", "ui", "cleanup", "prove"):
        command = sub.add_parser(name)
        command.add_argument("--instance", default=None)
    args = parser.parse_args()
    {
        "launch": command_launch,
        "doctor": command_doctor,
        "drive": command_drive,
        "ui": command_ui,
        "cleanup": command_cleanup,
        "prove": command_prove,
    }[args.command](args)


if __name__ == "__main__":
    main()
