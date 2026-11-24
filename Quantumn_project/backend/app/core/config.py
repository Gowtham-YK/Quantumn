from pydantic_settings import BaseSettings
from pathlib import Path

class Settings(BaseSettings):
    APP_NAME: str = "PQC Migration Toolkit"
    VERSION: str = "1.0.0"
    HOST: str = "0.0.0.0"
    PORT: int = 8025
    DEBUG: bool = True
    CORS_ORIGINS: list[str] = ["http://localhost:3025", "http://127.0.0.1:3025"]
    SCAN_DIR: str = str(Path(__file__).parent.parent.parent.parent / "sample_data")
    DB_FILE: str = str(Path(__file__).parent.parent.parent.parent / "backend" / "pqc_inventory.json")

settings = Settings()
