"""Cada usuario tiene su propia biblioteca: datos, operaciones y CSV aislados."""

import csv
import io
from datetime import UTC, datetime

from sqlalchemy import select

from app.models import Genero, Item, Sesion, Usuario
from app.security import hash_password


def _crear_usuario(db, usuario_id="usr_otro", nombre="otro", password="clave123"):
    usuario = Usuario(
        id=usuario_id,
        nombre_usuario=nombre,
        nombre_usuario_normalizado=nombre.lower(),
        password_hash=hash_password(password),
        fecha_creacion=datetime(2026, 1, 1, tzinfo=UTC),
    )
    db.add(usuario)
    db.commit()
    return usuario


def _headers_usuario(cliente, nombre, password):
    respuesta = cliente.post(
        "/api/auth/login", json={"nombreUsuario": nombre, "password": password}
    )
    assert respuesta.status_code == 200, respuesta.text
    return {"Authorization": f"Bearer {respuesta.json()['token']}"}


def _biblioteca(cliente, headers):
    respuesta = cliente.get("/api/biblioteca", headers=headers)
    assert respuesta.status_code == 200, respuesta.text
    return respuesta.json()


def test_biblioteca_aislada_entre_usuarios(cliente, auth_headers, crear_item, db):
    _crear_usuario(db)
    otro = _headers_usuario(cliente, "otro", "clave123")

    mio = crear_item(nombre="Solo Leveling", genero="Isekai")
    suyo = cliente.post(
        "/api/listas/animes/items",
        json={"nombre": "Berserk", "autor": "Kentaro Miura", "genero": "Gore", "capitulos": 374},
        headers=otro,
    )
    assert suyo.status_code == 201, suyo.text
    suyo = suyo.json()

    assert [i["id"] for i in _biblioteca(cliente, auth_headers)["listas"][0]["items"]] == [
        mio["id"]
    ]
    assert [i["id"] for i in _biblioteca(cliente, otro)["listas"][0]["items"]] == [suyo["id"]]
    assert [i["id"] for i in cliente.get("/api/listas/animes", headers=otro).json()["items"]] == [
        suyo["id"]
    ]
    assert _biblioteca(cliente, otro)["listas"][2]["items"] == []


def test_no_se_puede_acceder_a_items_de_otro_usuario(cliente, auth_headers, crear_item, db):
    _crear_usuario(db)
    otro = _headers_usuario(cliente, "otro", "clave123")
    mio = crear_item(nombre="Privado", capitulos=5)
    url = f"/api/items/{mio['id']}"

    assert cliente.get(url, headers=otro).status_code == 404
    assert cliente.patch(url, json={"nombre": "Hackeado"}, headers=otro).status_code == 404
    assert cliente.delete(url, headers=otro).status_code == 404
    assert (
        cliente.post(
            f"{url}/imagen",
            files={"archivo": ("foto.png", b"no importa", "image/png")},
            headers=otro,
        ).status_code
        == 404
    )
    assert cliente.delete(f"{url}/imagen", headers=otro).status_code == 404

    # El ítem sigue intacto para su dueño.
    propio = cliente.get(url, headers=auth_headers)
    assert propio.status_code == 200
    assert propio.json()["nombre"] == "Privado"
    assert propio.json()["capitulos"] == 5


def test_generos_personalizados_son_por_usuario(cliente, auth_headers, crear_item, db):
    _crear_usuario(db)
    otro = _headers_usuario(cliente, "otro", "clave123")

    crear_item(nombre="Frieren", genero="Fantasía")
    assert _biblioteca(cliente, auth_headers)["generosPersonalizados"] == ["Fantasía"]
    assert _biblioteca(cliente, otro)["generosPersonalizados"] == []

    # Otro usuario puede usar el mismo nombre (se guarda su propio género) y crear otros.
    ajeno = cliente.post(
        "/api/listas/animes/items",
        json={
            "nombre": "Frieren",
            "autor": "Kanehito Yamada",
            "genero": "fantasia",
            "capitulos": 28,
        },
        headers=otro,
    )
    assert ajeno.status_code == 201, ajeno.text
    assert ajeno.json()["genero"] == "fantasia"
    crear_item(nombre="Berserk", autor="Kentaro Miura", genero="Terror")

    assert _biblioteca(cliente, otro)["generosPersonalizados"] == ["fantasia"]
    assert _biblioteca(cliente, auth_headers)["generosPersonalizados"] == ["Fantasía", "Terror"]

    # Los predefinidos son globales y se canonicalizan para todos.
    compartido = cliente.post(
        "/api/listas/animes/items",
        json={
            "nombre": "JoJo",
            "autor": "Hirohiko Araki",
            "genero": "ROMANCE",
            "capitulos": 10,
        },
        headers=otro,
    )
    assert compartido.status_code == 201
    assert compartido.json()["genero"] == "Romance"

    # En BD hay dos géneros personalizados "Fantasía" distintos, uno por usuario.
    fantasias = db.scalars(select(Genero).where(Genero.nombre_normalizado == "fantasia")).all()
    assert len(fantasias) == 2
    assert {g.usuario_id for g in fantasias} == {"usr_yhan", "usr_otro"}
    predefinidos = db.scalars(select(Genero).where(Genero.es_predefinido.is_(True))).all()
    assert sorted(g.nombre for g in predefinidos) == ["Gore", "Isekai", "Romance"]


def test_csv_solo_incluye_los_items_del_usuario(cliente, auth_headers, crear_item, db):
    _crear_usuario(db)
    otro = _headers_usuario(cliente, "otro", "clave123")

    crear_item(nombre="Solo Leveling", autor="Chugong", genero="Isekai", capitulos=12)
    respuesta_otro = cliente.post(
        "/api/listas/mangas/items",
        json={"nombre": "Chainsaw Man", "autor": "Tatsuki Fujimoto", "capitulos": 97},
        headers=otro,
    )
    assert respuesta_otro.status_code == 201

    filas_otro = list(
        csv.reader(
            io.StringIO(cliente.get("/api/export/csv", headers=otro).content.decode("utf-8-sig"))
        )
    )
    assert filas_otro[0][0] == "Lista"
    assert len(filas_otro) == 2
    assert filas_otro[1][0] == "Mangas"
    assert filas_otro[1][1] == "Chainsaw Man"
    assert "Solo Leveling" not in "\n".join(",".join(fila) for fila in filas_otro)

    filas_mias = list(
        csv.reader(
            io.StringIO(
                cliente.get("/api/export/csv", headers=auth_headers).content.decode("utf-8-sig")
            )
        )
    )
    assert len(filas_mias) == 2
    assert filas_mias[1][1] == "Solo Leveling"


def test_borrar_usuario_elimina_en_cascada_su_biblioteca_y_sesiones(
    cliente, auth_headers, crear_item, db
):
    usuario = _crear_usuario(db)
    otro = _headers_usuario(cliente, "otro", "clave123")
    crear_item(nombre="De yhan")
    suyo = cliente.post(
        "/api/listas/animes/items",
        json={"nombre": "De otro", "autor": "X", "genero": "Terror", "capitulos": 1},
        headers=otro,
    ).json()

    db.delete(usuario)
    db.commit()
    db.expire_all()

    assert db.get(Item, suyo["id"]) is None
    assert db.scalars(select(Genero).where(Genero.usuario_id == "usr_otro")).all() == []
    assert db.scalars(select(Sesion).where(Sesion.usuario_id == "usr_otro")).all() == []
    assert cliente.get("/api/auth/me", headers=otro).status_code == 401
    # Los datos de yhan siguen intactos.
    assert len(_biblioteca(cliente, auth_headers)["listas"][0]["items"]) == 1
