from collections.abc import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import obtener_settings


class Base(DeclarativeBase):
    pass


def _crear_motor():
    settings = obtener_settings()
    # SQLite necesita check_same_thread=False cuando se usa con FastAPI en pruebas.
    connect_args = (
        {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
    )
    return create_engine(
        settings.database_url,
        pool_pre_ping=True,
        connect_args=connect_args,
    )


def _activar_claves_foraneas_sqlite(dbapi_connection, _registro) -> None:
    """SQLite ignora ON DELETE CASCADE salvo que se active PRAGMA foreign_keys."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


motor = _crear_motor()
if motor.dialect.name == "sqlite":
    event.listen(motor, "connect", _activar_claves_foraneas_sqlite)
FabricaSesiones = sessionmaker(bind=motor, autoflush=False, expire_on_commit=False)


def obtener_db() -> Generator[Session, None, None]:
    with FabricaSesiones() as sesion:
        yield sesion
