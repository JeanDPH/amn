import os
import shutil
import tempfile
from pathlib import Path

import pytest

# La configuración debe fijarse antes de importar la app: el motor de base de datos
# se crea al importar `app.database`. Las pruebas usan SQLite en un directorio temporal.
_DIRECTORIO_TEMPORAL = Path(tempfile.mkdtemp(prefix="amn-backend-tests-"))
os.environ["AMN_DATABASE_URL"] = f"sqlite+pysqlite:///{_DIRECTORIO_TEMPORAL / 'amn-test.db'}"
os.environ["AMN_DIRECTORIO_UPLOADS"] = str(_DIRECTORIO_TEMPORAL / "uploads")
os.environ["AMN_DIRECTORIO_DATOS"] = str(Path(__file__).resolve().parents[2] / "data")
os.environ["AMN_ITERACIONES_PBKDF2"] = "1000"

from fastapi.testclient import TestClient  # noqa: E402

from app.config import obtener_settings  # noqa: E402
from app.database import Base, FabricaSesiones, motor  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import sembrar_base_de_datos  # noqa: E402


@pytest.fixture()
def cliente():
    Base.metadata.drop_all(bind=motor)
    Base.metadata.create_all(bind=motor)
    with FabricaSesiones() as db:
        sembrar_base_de_datos(db, obtener_settings())
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def db(cliente):
    with FabricaSesiones() as sesion:
        yield sesion


@pytest.fixture()
def auth_headers(cliente):
    respuesta = cliente.post(
        "/api/auth/login",
        json={"nombreUsuario": "yhan", "password": "0013010"},
    )
    assert respuesta.status_code == 200, respuesta.text
    token = respuesta.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def crear_item(cliente, auth_headers):
    """Fábrica que crea un anime y devuelve su JSON (201)."""

    def _crear(lista_id: str = "animes", **cambios):
        datos = {
            "nombre": "Solo Leveling",
            "autor": "Chugong",
            "genero": "Isekai",
            "capitulos": 12,
            "sinopsis": "Sung Jinwoo despierta como el cazador más débil.",
        }
        datos.update(cambios)
        respuesta = cliente.post(f"/api/listas/{lista_id}/items", json=datos, headers=auth_headers)
        assert respuesta.status_code == 201, respuesta.text
        return respuesta.json()

    return _crear


def pytest_sessionfinish(session, exitstatus):  # noqa: ARG001
    shutil.rmtree(_DIRECTORIO_TEMPORAL, ignore_errors=True)
