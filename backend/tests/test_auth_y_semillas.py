def test_salud_responde_ok(cliente):
    respuesta = cliente.get("/api/salud")
    assert respuesta.status_code == 200
    assert respuesta.json() == {"estado": "ok"}


def test_login_correcto_devuelve_usuario_y_token(cliente):
    respuesta = cliente.post(
        "/api/auth/login",
        json={"nombreUsuario": "yhan", "password": "0013010"},
    )
    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    assert cuerpo["usuario"] == {
        "id": "usr_yhan",
        "nombreUsuario": "yhan",
        "fechaCreacion": "2026-12-26T00:00:00.000Z",
    }
    assert "password" not in cuerpo["usuario"]
    assert "passwordHash" not in cuerpo["usuario"]
    assert isinstance(cuerpo["token"], str) and len(cuerpo["token"]) >= 32
    assert "." not in cuerpo["token"]


def test_login_acepta_mayusculas_y_tildes_en_el_usuario(cliente):
    respuesta = cliente.post(
        "/api/auth/login",
        json={"nombreUsuario": "  YHAN ", "password": "0013010"},
    )
    assert respuesta.status_code == 200
    assert respuesta.json()["usuario"]["nombreUsuario"] == "yhan"


def test_login_rechaza_password_incorrecta(cliente):
    respuesta = cliente.post(
        "/api/auth/login",
        json={"nombreUsuario": "yhan", "password": "incorrecta"},
    )
    assert respuesta.status_code == 401
    assert respuesta.json()["detail"] == "Usuario o contraseña incorrectos. Vuelve a intentarlo."


def test_login_rechaza_usuario_inexistente(cliente):
    respuesta = cliente.post(
        "/api/auth/login",
        json={"nombreUsuario": "nadie", "password": "0013010"},
    )
    assert respuesta.status_code == 401
    assert "incorrectos" in respuesta.json()["detail"]


def test_semilla_guarda_password_con_hash_y_no_en_claro(db):
    from sqlalchemy import select

    from app.models import Usuario

    usuario = db.scalar(select(Usuario).where(Usuario.id == "usr_yhan"))
    assert usuario is not None
    assert usuario.password_hash != "0013010"
    assert usuario.password_hash.startswith("pbkdf2_sha256$")
    assert usuario.nombre_usuario_normalizado == "yhan"


def test_me_requiere_token(cliente, auth_headers):
    sin_token = cliente.get("/api/auth/me")
    assert sin_token.status_code == 401
    assert "Inicia sesión" in sin_token.json()["detail"]

    token_invalido = cliente.get("/api/auth/me", headers={"Authorization": "Bearer token.falso"})
    assert token_invalido.status_code == 401

    correcto = cliente.get("/api/auth/me", headers=auth_headers)
    assert correcto.status_code == 200
    assert correcto.json()["nombreUsuario"] == "yhan"


def test_token_con_formato_invalido_devuelve_401(cliente):
    for valor in ["basura", "a.b", "cuerpo.firma!!", "...."]:
        respuesta = cliente.get("/api/auth/me", headers={"Authorization": f"Bearer {valor}"})
        assert respuesta.status_code == 401, (valor, respuesta.text)
        assert "Inicia sesión" in respuesta.json()["detail"]


def test_esquema_autorizacion_incorrecto_devuelve_401(cliente, auth_headers):
    token = auth_headers["Authorization"].split(" ", 1)[1]
    respuesta = cliente.get("/api/auth/me", headers={"Authorization": f"Basic {token}"})
    assert respuesta.status_code == 401


def test_token_manipulado_se_rechaza(cliente, auth_headers):
    token = auth_headers["Authorization"].split(" ", 1)[1]
    alterado = token[:-1] + ("A" if token[-1] != "A" else "B")
    respuesta = cliente.get("/api/auth/me", headers={"Authorization": f"Bearer {alterado}"})
    assert respuesta.status_code == 401


def test_biblioteca_inicial_tiene_las_tres_listas_vacias(cliente, auth_headers):
    respuesta = cliente.get("/api/biblioteca", headers=auth_headers)
    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    assert [lista["id"] for lista in cuerpo["listas"]] == ["animes", "mangas", "novelas"]
    assert [lista["tipo"] for lista in cuerpo["listas"]] == ["anime", "manga", "novela"]
    assert all(lista["items"] == [] for lista in cuerpo["listas"])
    assert cuerpo["generosPersonalizados"] == []


def test_biblioteca_requiere_sesion(cliente):
    assert cliente.get("/api/biblioteca").status_code == 401
    assert cliente.get("/api/export/csv").status_code == 401
    assert cliente.get("/api/listas/animes").status_code == 401
