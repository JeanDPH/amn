import csv
import io
from datetime import UTC, datetime

from app.models import Genero, Usuario
from app.security import hash_password


def _login(cliente, nombre_usuario, password):
    return cliente.post(
        "/api/auth/login",
        json={"nombreUsuario": nombre_usuario, "password": password},
    )


def _crear_otro_usuario(db, nombre="otro"):
    usuario = Usuario(
        id="usr_otro",
        nombre_usuario=nombre,
        nombre_usuario_normalizado=nombre.lower(),
        password_hash=hash_password("clave123"),
        fecha_creacion=datetime(2026, 1, 1, tzinfo=UTC),
    )
    db.add(usuario)
    db.commit()
    return usuario


def test_actualizar_usuario_y_password(cliente, auth_headers):
    respuesta = cliente.patch(
        "/api/usuarios/usr_yhan",
        json={"nombreUsuario": "yhan2", "password": "nuevaClave9"},
        headers=auth_headers,
    )
    assert respuesta.status_code == 200, respuesta.text
    cuerpo = respuesta.json()
    assert cuerpo["id"] == "usr_yhan"
    assert cuerpo["nombreUsuario"] == "yhan2"
    assert "password" not in cuerpo
    assert "passwordHash" not in cuerpo

    # Las credenciales anteriores ya no sirven; las nuevas sí.
    assert _login(cliente, "yhan", "0013010").status_code == 401
    assert _login(cliente, "yhan2", "0013010").status_code == 401
    nueva = _login(cliente, "yhan2", "nuevaClave9")
    assert nueva.status_code == 200
    assert nueva.json()["usuario"]["id"] == "usr_yhan"

    # El token previo sigue siendo válido porque el id del usuario no cambia.
    me = cliente.get("/api/auth/me", headers=auth_headers)
    assert me.status_code == 200
    assert me.json()["nombreUsuario"] == "yhan2"


def test_actualizar_solo_password_o_solo_usuario(cliente, auth_headers):
    solo_password = cliente.patch(
        "/api/usuarios/usr_yhan",
        json={"password": "otraClave"},
        headers=auth_headers,
    )
    assert solo_password.status_code == 200
    assert solo_password.json()["nombreUsuario"] == "yhan"
    assert _login(cliente, "yhan", "otraClave").status_code == 200

    solo_usuario = cliente.patch(
        "/api/usuarios/usr_yhan",
        json={"nombreUsuario": "yhan3"},
        headers=auth_headers,
    )
    assert solo_usuario.status_code == 200
    assert _login(cliente, "yhan3", "otraClave").status_code == 200


def test_nombre_de_usuario_duplicado_es_409(cliente, auth_headers, db):
    _crear_otro_usuario(db, "otro")
    for nombre in ["otro", "Otro", "  OTRO  "]:
        respuesta = cliente.patch(
            "/api/usuarios/usr_yhan",
            json={"nombreUsuario": nombre},
            headers=auth_headers,
        )
        assert respuesta.status_code == 409, (nombre, respuesta.text)
        assert respuesta.json()["detail"] == "Ese nombre de usuario ya está en uso."

    # El nombre propio sí se puede reenviar (por ejemplo, al cambiar solo la contraseña).
    respuesta = cliente.patch(
        "/api/usuarios/usr_yhan",
        json={"nombreUsuario": "yhan", "password": "nueva"},
        headers=auth_headers,
    )
    assert respuesta.status_code == 200


def test_no_se_puede_editar_otro_usuario(cliente, auth_headers, db):
    _crear_otro_usuario(db, "otro")
    respuesta = cliente.patch(
        "/api/usuarios/usr_otro",
        json={"nombreUsuario": "hackeado"},
        headers=auth_headers,
    )
    assert respuesta.status_code == 403
    assert respuesta.json()["detail"] == "Solo puedes modificar tu propio usuario."


def test_actualizar_usuario_validaciones(cliente, auth_headers):
    url = "/api/usuarios/usr_yhan"

    vacio = cliente.patch(url, json={}, headers=auth_headers)
    assert vacio.status_code == 422
    assert "al menos" in vacio.json()["detail"] or "Debes indicar" in vacio.json()["detail"]

    usuario_vacio = cliente.patch(url, json={"nombreUsuario": "   "}, headers=auth_headers)
    assert usuario_vacio.status_code == 422
    assert usuario_vacio.json()["detail"] == "El nombre de usuario no puede estar vacío."

    password_vacia = cliente.patch(url, json={"password": ""}, headers=auth_headers)
    assert password_vacia.status_code == 422
    assert password_vacia.json()["detail"] == "La contraseña no puede estar vacía."

    usuario_largo = cliente.patch(url, json={"nombreUsuario": "u" * 41}, headers=auth_headers)
    assert usuario_largo.status_code == 422
    assert "40 caracteres" in usuario_largo.json()["detail"]

    sin_sesion = cliente.patch(url, json={"nombreUsuario": "x"})
    assert sin_sesion.status_code == 401

    inexistente = cliente.patch(
        "/api/usuarios/usr_inexistente",
        json={"nombreUsuario": "x"},
        headers=auth_headers,
    )
    assert inexistente.status_code == 403


def test_exportar_csv_vacio_incluye_bom_y_encabezados(cliente, auth_headers):
    respuesta = cliente.get("/api/export/csv", headers=auth_headers)
    assert respuesta.status_code == 200
    assert respuesta.headers["content-type"].startswith("text/csv")
    assert "attachment" in respuesta.headers["content-disposition"]
    assert "amn-datos-" in respuesta.headers["content-disposition"]
    assert respuesta.headers["content-disposition"].endswith('.csv"')

    assert respuesta.content.startswith(b"\xef\xbb\xbf")
    texto = respuesta.content.decode("utf-8-sig")
    assert texto == (
        "Lista,Nombre,Autor,Género,Capítulos,Sinopsis,Fecha de actualización,Imagen\r\n"
    )


def test_exportar_csv_con_items_y_escape_rfc4180(cliente, auth_headers, crear_item, db):
    primero = crear_item(
        nombre='Frieren: "Beyond Journey\'s End"',
        autor="Kanehito Yamada",
        genero="Fantasía",
        capitulos=28,
        sinopsis="Línea 1\nLínea 2, con coma",
    )
    segundo = crear_item(
        lista_id="mangas",
        nombre="Chainsaw Man",
        autor="Tatsuki Fujimoto",
        genero="Gore",
        capitulos=97,
        sinopsis=None,
    )
    crear_item(
        lista_id="novelas",
        nombre="Sin género",
        autor="Anónimo",
        genero="",
        capitulos=0,
        sinopsis="",
    )
    db.add(
        Genero(
            nombre="Terror",
            nombre_normalizado="terror",
            es_predefinido=False,
            usuario_id="usr_yhan",
        )
    )
    db.commit()

    # Imagen para comprobar la columna Sí/No (sin incluir los datos de la imagen).
    respuesta_imagen = cliente.post(
        f"/api/items/{segundo['id']}/imagen",
        files={"archivo": ("foto.png", _png_minimo(), "image/png")},
        headers=auth_headers,
    )
    assert respuesta_imagen.status_code == 200, respuesta_imagen.text

    respuesta = cliente.get("/api/export/csv", headers=auth_headers)
    assert respuesta.status_code == 200
    texto = respuesta.content.decode("utf-8-sig")
    assert texto.endswith("\r\n")
    # Las comillas y los saltos de línea van escapados según RFC 4180.
    assert '"Frieren: ""Beyond Journey\'s End"""' in texto
    assert '"Línea 1\nLínea 2, con coma"' in texto

    filas = list(csv.reader(io.StringIO(texto)))
    assert filas[0] == [
        "Lista",
        "Nombre",
        "Autor",
        "Género",
        "Capítulos",
        "Sinopsis",
        "Fecha de actualización",
        "Imagen",
    ]
    assert len(filas) == 4

    fila_anime, fila_manga, fila_novela = filas[1:]
    assert fila_anime[:6] == [
        "Animes",
        'Frieren: "Beyond Journey\'s End"',
        "Kanehito Yamada",
        "Fantasía",
        "28",
        "Línea 1\nLínea 2, con coma",
    ]
    assert fila_anime[6] == primero["fechaActualizacion"]
    assert fila_anime[7] == "No"

    assert fila_manga[0] == "Mangas"
    assert fila_manga[3] == "Gore"
    assert fila_manga[4] == "97"
    assert fila_manga[5] == ""
    assert fila_manga[7] == "Sí"

    assert fila_novela[0] == "Novelas"
    assert fila_novela[3] == ""
    assert fila_novela[4] == "0"
    assert fila_novela[7] == "No"


def _png_minimo() -> bytes:
    import io as _io

    from PIL import Image

    buffer = _io.BytesIO()
    Image.new("RGB", (60, 80), (40, 120, 90)).save(buffer, format="PNG")
    return buffer.getvalue()
