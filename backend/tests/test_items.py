import time


def _biblioteca(cliente, auth_headers):
    respuesta = cliente.get("/api/biblioteca", headers=auth_headers)
    assert respuesta.status_code == 200
    return respuesta.json()


def test_crear_item_devuelve_estructura_camel_case(cliente, auth_headers, crear_item):
    item = crear_item()
    assert item["id"].startswith("itm_")
    assert item["nombre"] == "Solo Leveling"
    assert item["autor"] == "Chugong"
    assert item["genero"] == "Isekai"
    assert item["capitulos"] == 12
    assert item["sinopsis"] == "Sung Jinwoo despierta como el cazador más débil."
    assert item["imagen"] is None
    assert item["fechaActualizacion"].endswith("Z")
    assert "fecha_actualizacion" not in item
    assert "listaId" not in item


def test_item_creado_aparece_en_su_lista_y_es_el_primero(cliente, auth_headers, crear_item):
    primero = crear_item(nombre="One Piece", autor="Eiichiro Oda", genero="Gore", capitulos=1100)
    time.sleep(0.01)
    segundo = crear_item(nombre="Berserk", autor="Kentaro Miura", genero=None, capitulos=374)

    biblioteca = _biblioteca(cliente, auth_headers)
    animes = biblioteca["listas"][0]
    assert [item["id"] for item in animes["items"]] == [segundo["id"], primero["id"]]
    assert segundo["genero"] is None
    assert biblioteca["listas"][1]["items"] == []


def test_crear_item_valida_campos_obligatorios(cliente, auth_headers):
    respuesta = cliente.post(
        "/api/listas/animes/items",
        json={"nombre": "   ", "autor": "", "capitulos": 5},
        headers=auth_headers,
    )
    assert respuesta.status_code == 422
    detalle = respuesta.json()["detail"]
    assert "El nombre es obligatorio." in detalle
    assert "El autor es obligatorio." in detalle


def test_crear_item_valida_capitulos(cliente, auth_headers):
    base = {"nombre": "X", "autor": "Y"}

    faltante = cliente.post("/api/listas/animes/items", json=base, headers=auth_headers)
    assert faltante.status_code == 422
    assert "Capítulos: es obligatorio." in faltante.json()["detail"]

    for invalido, mensaje in [
        ("abc", "Los capítulos deben ser un número entero."),
        (12.5, "Los capítulos deben ser un número entero."),
        (True, "Los capítulos deben ser un número entero."),
        (-1, "Los capítulos deben estar entre 0 y 99999."),
        (100000, "Los capítulos deben estar entre 0 y 99999."),
    ]:
        respuesta = cliente.post(
            "/api/listas/animes/items",
            json={**base, "capitulos": invalido},
            headers=auth_headers,
        )
        assert respuesta.status_code == 422, (invalido, respuesta.text)
        assert mensaje in respuesta.json()["detail"]


def test_crear_item_acepta_capitulos_como_texto_numerico(cliente, crear_item):
    item = crear_item(capitulos="28")
    assert item["capitulos"] == 28


def test_crear_item_limita_longitudes(cliente, auth_headers):
    respuesta = cliente.post(
        "/api/listas/animes/items",
        json={
            "nombre": "n" * 101,
            "autor": "a" * 91,
            "capitulos": 1,
            "sinopsis": "s" * 1201,
        },
        headers=auth_headers,
    )
    assert respuesta.status_code == 422
    detalle = respuesta.json()["detail"]
    assert "El nombre no puede superar los 100 caracteres." in detalle
    assert "El autor no puede superar los 90 caracteres." in detalle
    assert "La sinopsis no puede superar los 1200 caracteres." in detalle


def test_genero_predefinido_se_canonicaliza(cliente, auth_headers, crear_item):
    gore = crear_item(genero="gore")
    isekai = crear_item(genero="ISEKAI")
    romance = crear_item(genero="románce")
    sin_genero = crear_item(genero="   ")

    assert gore["genero"] == "Gore"
    assert isekai["genero"] == "Isekai"
    assert romance["genero"] == "Romance"
    assert sin_genero["genero"] is None
    # Los predefinidos no se guardan como personalizados.
    assert _biblioteca(cliente, auth_headers)["generosPersonalizados"] == []


def test_genero_personalizado_se_registra_y_reutiliza(cliente, auth_headers, crear_item):
    primero = crear_item(genero="Fantasía")
    segundo = crear_item(nombre="Otro", genero="fantasia")
    tercero = crear_item(nombre="Tercero", genero="  Fantasía  ")

    assert primero["genero"] == "Fantasía"
    assert segundo["genero"] == "Fantasía"
    assert tercero["genero"] == "Fantasía"
    assert _biblioteca(cliente, auth_headers)["generosPersonalizados"] == ["Fantasía"]


def test_genero_personalizado_solo_admite_letras(cliente, auth_headers):
    for invalido, mensaje in [
        ("Fantasía 2", "sin espacios ni números"),
        ("Gore!", "solo puede tener letras"),
        ("Ciencia ficción", "solo puede tener letras"),
        ("a" * 25, "no puede superar los 24 caracteres"),
    ]:
        respuesta = cliente.post(
            "/api/listas/animes/items",
            json={
                "nombre": "X",
                "autor": "Y",
                "genero": invalido,
                "capitulos": 1,
            },
            headers=auth_headers,
        )
        assert respuesta.status_code == 422, (invalido, respuesta.text)
        assert mensaje in respuesta.json()["detail"]


def test_crear_item_en_lista_inexistente_es_404(cliente, auth_headers):
    respuesta = cliente.post(
        "/api/listas/inexistente/items",
        json={"nombre": "X", "autor": "Y", "capitulos": 1},
        headers=auth_headers,
    )
    assert respuesta.status_code == 404
    assert respuesta.json()["detail"] == "La lista indicada no existe."


def test_editar_sin_cambiar_capitulos_conserva_la_fecha(cliente, auth_headers, crear_item):
    item = crear_item(capitulos=12)
    time.sleep(0.01)

    respuesta = cliente.patch(
        f"/api/items/{item['id']}",
        json={
            "nombre": "Solo Leveling: Ragnarok",
            "autor": "Chugong y Daul",
            "sinopsis": "Nueva sinopsis",
            "genero": "Romance",
        },
        headers=auth_headers,
    )
    assert respuesta.status_code == 200, respuesta.text
    editado = respuesta.json()
    assert editado["nombre"] == "Solo Leveling: Ragnarok"
    assert editado["autor"] == "Chugong y Daul"
    assert editado["sinopsis"] == "Nueva sinopsis"
    assert editado["genero"] == "Romance"
    assert editado["capitulos"] == 12
    assert editado["fechaActualizacion"] == item["fechaActualizacion"]


def test_editar_sinopsis_a_vacio_la_deja_en_null(cliente, auth_headers, crear_item):
    item = crear_item()
    respuesta = cliente.patch(
        f"/api/items/{item['id']}",
        json={"sinopsis": "   ", "genero": None},
        headers=auth_headers,
    )
    assert respuesta.status_code == 200
    assert respuesta.json()["sinopsis"] is None
    assert respuesta.json()["genero"] is None


def test_editar_capitulos_actualiza_la_fecha(cliente, auth_headers, crear_item):
    item = crear_item(capitulos=12)
    time.sleep(0.01)

    respuesta = cliente.patch(
        f"/api/items/{item['id']}",
        json={"capitulos": 13},
        headers=auth_headers,
    )
    assert respuesta.status_code == 200
    editado = respuesta.json()
    assert editado["capitulos"] == 13
    assert editado["fechaActualizacion"] != item["fechaActualizacion"]
    assert editado["fechaActualizacion"] > item["fechaActualizacion"]


def test_enviar_los_mismos_capitulos_no_actualiza_la_fecha(cliente, auth_headers, crear_item):
    item = crear_item(capitulos=12)
    time.sleep(0.01)
    respuesta = cliente.patch(
        f"/api/items/{item['id']}",
        json={"capitulos": 12, "nombre": "Mismo"},
        headers=auth_headers,
    )
    assert respuesta.status_code == 200
    assert respuesta.json()["fechaActualizacion"] == item["fechaActualizacion"]


def test_editar_item_validaciones(cliente, auth_headers, crear_item):
    item = crear_item()
    url = f"/api/items/{item['id']}"

    vacio = cliente.patch(url, json={}, headers=auth_headers)
    assert vacio.status_code == 422
    assert "al menos un campo" in vacio.json()["detail"]

    nombre_null = cliente.patch(url, json={"nombre": None}, headers=auth_headers)
    assert nombre_null.status_code == 422
    assert "El nombre es obligatorio." in nombre_null.json()["detail"]

    autor_vacio = cliente.patch(url, json={"autor": "   "}, headers=auth_headers)
    assert autor_vacio.status_code == 422
    assert "El autor es obligatorio." in autor_vacio.json()["detail"]

    capitulos_negativos = cliente.patch(url, json={"capitulos": -5}, headers=auth_headers)
    assert capitulos_negativos.status_code == 422
    assert "entre 0 y 99999" in capitulos_negativos.json()["detail"]

    inexistente = cliente.patch("/api/items/no-existe", json={"nombre": "X"}, headers=auth_headers)
    assert inexistente.status_code == 404
    assert inexistente.json()["detail"] == "El elemento que intentas editar ya no existe."


def test_editar_genero_personalizado_nuevo_lo_registra(cliente, auth_headers, crear_item):
    item = crear_item(genero="Isekai")
    respuesta = cliente.patch(
        f"/api/items/{item['id']}", json={"genero": "Terror"}, headers=auth_headers
    )
    assert respuesta.status_code == 200
    assert respuesta.json()["genero"] == "Terror"
    assert _biblioteca(cliente, auth_headers)["generosPersonalizados"] == ["Terror"]


def test_get_item_y_lista(cliente, auth_headers, crear_item):
    item = crear_item()
    obtenido = cliente.get(f"/api/items/{item['id']}", headers=auth_headers)
    assert obtenido.status_code == 200
    assert obtenido.json() == item

    lista = cliente.get("/api/listas/animes", headers=auth_headers)
    assert lista.status_code == 200
    assert lista.json()["items"] == [item]

    assert cliente.get("/api/items/no-existe", headers=auth_headers).status_code == 404
    assert cliente.get("/api/listas/no-existe", headers=auth_headers).status_code == 404


def test_eliminar_item(cliente, auth_headers, crear_item):
    item = crear_item()
    respuesta = cliente.delete(f"/api/items/{item['id']}", headers=auth_headers)
    assert respuesta.status_code == 204
    assert respuesta.content == b""

    assert cliente.get(f"/api/items/{item['id']}", headers=auth_headers).status_code == 404
    assert _biblioteca(cliente, auth_headers)["listas"][0]["items"] == []

    assert cliente.delete(f"/api/items/{item['id']}", headers=auth_headers).status_code == 404


def test_trigger_conserva_fecha_en_update_sql_directo(cliente, auth_headers, crear_item, db):
    from sqlalchemy import text

    from app.domain import fecha_iso_utc
    from app.models import Item

    item = crear_item(capitulos=12)
    time.sleep(0.02)
    db.execute(
        text("UPDATE items SET nombre = :nombre, sinopsis = :sinopsis WHERE id = :id"),
        {"nombre": "Editado por SQL", "sinopsis": "Sin tocar capítulos", "id": item["id"]},
    )
    db.commit()
    db.expire_all()

    actual = db.get(Item, item["id"])
    assert actual is not None
    assert actual.nombre == "Editado por SQL"
    assert fecha_iso_utc(actual.fecha_actualizacion) == item["fechaActualizacion"]


def test_trigger_actualiza_fecha_en_update_sql_directo_de_capitulos(
    cliente, auth_headers, crear_item, db
):
    from sqlalchemy import text

    from app.domain import fecha_iso_utc
    from app.models import Item

    item = crear_item(capitulos=12)
    time.sleep(0.02)
    db.execute(
        text("UPDATE items SET capitulos = :capitulos WHERE id = :id"),
        {"capitulos": 13, "id": item["id"]},
    )
    db.commit()
    db.expire_all()

    actual = db.get(Item, item["id"])
    assert actual is not None
    assert actual.capitulos == 13
    assert fecha_iso_utc(actual.fecha_actualizacion) > item["fechaActualizacion"]
