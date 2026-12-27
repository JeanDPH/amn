from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

DIRECTORIO_BACKEND = Path(__file__).resolve().parent.parent
DIRECTORIO_PROYECTO = DIRECTORIO_BACKEND.parent


class Settings(BaseSettings):
    """Configuración de la API. Las variables de entorno usan el prefijo AMN_."""

    model_config = SettingsConfigDict(
        env_prefix="AMN_",
        env_file=DIRECTORIO_BACKEND / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "postgresql+psycopg://amn:amn@localhost:5432/amn"
    directorio_datos: Path = DIRECTORIO_PROYECTO / "data"
    directorio_uploads: Path = DIRECTORIO_BACKEND / "uploads"

    duracion_sesion_horas: int = 24 * 7
    iteraciones_pbkdf2: int = 600_000

    origenes_cors: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    tamano_maximo_imagen: int = 8 * 1024 * 1024  # 8 MB


@lru_cache
def obtener_settings() -> Settings:
    return Settings()
