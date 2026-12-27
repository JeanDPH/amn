import time
from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.models import Sesion
from app.security import hash_token


def _token(auth_headers) -> str:
    return auth_headers["Authorization"].split(" ", 1)[1]


def test_login_guarda_la_sesion_con_token_hash(cliente, auth_headers, db):
    token = _token(auth_headers)
    sesiones = db.scalars(select(Sesion)).all()
    assert len(sesiones) == 1
    sesion = sesiones[0]
    assert sesion.id.startswith("ses_")
    assert sesion.usuario_id == "usr_yhan"
    assert sesion.token_hash == hash_token(token)
    assert sesion.token_hash != token
    assert token not in sesion.token_hash
    assert sesion.revocada_en is None
    assert sesion.expira_en > sesion.creada_en


def test_logout_revoca_la_sesion_y_el_token_deja_de_servir(cliente, auth_headers, db):
    token = _token(auth_headers)
    assert cliente.get("/api/auth/me", headers=auth_headers).status_code == 200

    salida = cliente.post("/api/auth/logout", headers=auth_headers)
    assert salida.status_code == 204
    assert salida.content == b""

    assert cliente.get("/api/auth/me", headers=auth_headers).status_code == 401
    assert cliente.get("/api/biblioteca", headers=auth_headers).status_code == 401
    # Un token revocado tampoco puede volver a cerrar sesión.
    assert cliente.post("/api/auth/logout", headers=auth_headers).status_code == 401

    db.expire_all()
    sesion = db.scalar(select(Sesion).where(Sesion.token_hash == hash_token(token)))
    assert sesion is not None and sesion.revocada_en is not None


def test_logout_solo_invalida_la_sesion_actual(cliente, auth_headers):
    segundo = cliente.post("/api/auth/login", json={"nombreUsuario": "yhan", "password": "0013010"})
    assert segundo.status_code == 200
    token_segundo = segundo.json()["token"]

    assert cliente.post("/api/auth/logout", headers=auth_headers).status_code == 204
    assert cliente.get("/api/auth/me", headers=auth_headers).status_code == 401
    assert (
        cliente.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {token_segundo}"}
        ).status_code
        == 200
    )


def test_sesion_caducada_devuelve_401(cliente, auth_headers, db):
    token = _token(auth_headers)
    sesion = db.scalar(select(Sesion).where(Sesion.token_hash == hash_token(token)))
    sesion.expira_en = datetime.now(UTC) - timedelta(seconds=1)
    db.commit()

    respuesta = cliente.get("/api/auth/me", headers=auth_headers)
    assert respuesta.status_code == 401
    assert "Inicia sesión" in respuesta.json()["detail"]


def test_login_limpia_sesiones_caducadas_del_usuario(cliente, auth_headers, db):
    token = _token(auth_headers)
    vieja = db.scalar(select(Sesion).where(Sesion.token_hash == hash_token(token)))
    vieja.expira_en = datetime.now(UTC) - timedelta(seconds=1)
    db.commit()

    assert cliente.get("/api/auth/me", headers=auth_headers).status_code == 401
    nuevo = cliente.post("/api/auth/login", json={"nombreUsuario": "yhan", "password": "0013010"})
    assert nuevo.status_code == 200
    db.expire_all()
    sesiones = db.scalars(select(Sesion).where(Sesion.usuario_id == "usr_yhan")).all()
    assert len(sesiones) == 1
    assert sesiones[0].token_hash == hash_token(nuevo.json()["token"])


def test_duracion_de_sesion_configurable(cliente, db):
    from app.config import obtener_settings

    horas = obtener_settings().duracion_sesion_horas
    respuesta = cliente.post(
        "/api/auth/login", json={"nombreUsuario": "yhan", "password": "0013010"}
    )
    sesion = db.scalar(
        select(Sesion).where(Sesion.token_hash == hash_token(respuesta.json()["token"]))
    )
    diferencia = sesion.expira_en - sesion.creada_en
    assert abs(diferencia.total_seconds() - horas * 3600) < 5


def test_varias_sesiones_del_mismo_usuario_conviven(cliente, auth_headers):
    time.sleep(0.01)
    segundo = cliente.post("/api/auth/login", json={"nombreUsuario": "yhan", "password": "0013010"})
    assert segundo.status_code == 200
    assert (
        cliente.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {segundo.json()['token']}"}
        ).status_code
        == 200
    )
    assert cliente.get("/api/auth/me", headers=auth_headers).status_code == 200
