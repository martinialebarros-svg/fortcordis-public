import os
import sys
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "verificacao-unitaria-secret-key-1234567890"
os.environ["APP_ENV"] = "development"
os.environ["AUTH_PROVIDER"] = "legacy"
os.environ["FORTCORDIS_PROCESS_ROLE"] = "api"
os.environ["GOOGLE_MAPS_API_KEY"] = ""

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
