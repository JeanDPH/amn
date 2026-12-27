import io
from pathlib import Path

from PIL import Image, ImageDraw

from app.config import obtener_settings


def _imagen_png(ancho=640, alto=480, color=(230, 92, 54), transparente=False) -> bytes:
    if transparente:
        imagen = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
        dibujo = ImageDraw.Draw(imagen)
        dibujo.rectangle(
            [ancho // 4, alto // 4, ancho * 3 // 4, alto * 3 // 4],
            fill=(230, 92, 54, 255),
        )
    else:
        imagen = Image.new("RGB", (ancho, alto), color)
    buffer = io.BytesIO()
    imagen.save(buffer, format="PNG")
    return buffer.getvalue()


def _archivo_en_uploads(ruta_publica: str) -> Path:
    return obtener_settings().directorio_uploads / Path(ruta_publica).name


def _subir(cliente, auth_headers, item_id, datos, tipo="image/png", nombre="foto.png"):
    return cliente.post(
        f"/api/items/{item_id}/imagen",
        files={"archivo": (nombre, datos, tipo)},
        headers=auth_headers,
    )


def test_subir_imagen_la_procesa_a_jpeg_420x560(cliente, auth_headers, crear_item):
    item = crear_item()
    respuesta = _subir(cliente, auth_headers, item["id"], _imagen_png(640, 480))
    assert respuesta.status_code == 200, respuesta.text
    actualizado = respuesta.json()

    assert actualizado["imagen"].startswith(f"/uploads/{item['id']}_")
    assert actualizado["imagen"].endswith(".jpg")
    # Subir la imagen no cambia la fecha de actualización.
    assert actualizado["fechaActualizacion"] == item["fechaActualizacion"]

    archivo = cliente.get(actualizado["imagen"])
    assert archivo.status_code == 200
    assert archivo.headers["content-type"] == "image/jpeg"

    with Image.open(io.BytesIO(archivo.content)) as imagen:
        assert imagen.format == "JPEG"
        assert imagen.size == (420, 560)
        assert imagen.mode == "RGB"

    # La ruta pública queda reflejada en la biblioteca.
    biblioteca = cliente.get("/api/biblioteca", headers=auth_headers).json()
    assert biblioteca["listas"][0]["items"][0]["imagen"] == actualizado["imagen"]


def test_imagen_con_transparencia_usa_fondo_calido(cliente, auth_headers, crear_item):
    item = crear_item()
    respuesta = _subir(cliente, auth_headers, item["id"], _imagen_png(640, 480, transparente=True))
    assert respuesta.status_code == 200, respuesta.text

    archivo = cliente.get(respuesta.json()["imagen"])
    with Image.open(io.BytesIO(archivo.content)) as imagen:
        esquina = imagen.getpixel((2, 2))
        centro = imagen.getpixel((210, 280))

    # Fondo #ebe4d8 = (235, 228, 216) con pequeñas diferencias por la compresión JPEG.
    assert all(
        abs(real - esperado) <= 8 for real, esperado in zip(esquina, (235, 228, 216), strict=True)
    )
    # El rectángulo naranja del centro se conserva.
    assert centro[0] > 200 and centro[1] < 130 and centro[2] < 100


def test_reemplazar_imagen_elimina_la_anterior(cliente, auth_headers, crear_item):
    item = crear_item()
    primera = _subir(cliente, auth_headers, item["id"], _imagen_png(400, 400)).json()["imagen"]
    assert _archivo_en_uploads(primera).exists()

    segunda = _subir(
        cliente,
        auth_headers,
        item["id"],
        _imagen_png(400, 400, color=(20, 120, 80)),
    ).json()["imagen"]
    assert segunda != primera
    assert _archivo_en_uploads(segunda).exists()
    assert not _archivo_en_uploads(primera).exists()
    assert cliente.get(primera).status_code == 404
    assert cliente.get(segunda).status_code == 200


def test_archivo_que_no_es_imagen_se_rechaza(cliente, auth_headers, crear_item):
    item = crear_item()
    respuesta = _subir(
        cliente, auth_headers, item["id"], b"esto no es una imagen", tipo="image/png"
    )
    assert respuesta.status_code == 422
    assert respuesta.json()["detail"] == "No se pudo leer la imagen. Prueba con otro archivo."
    assert cliente.get(f"/api/items/{item['id']}", headers=auth_headers).json()["imagen"] is None


def test_tipo_de_contenido_no_permitido_se_rechaza(cliente, auth_headers, crear_item):
    item = crear_item()
    respuesta = _subir(
        cliente, auth_headers, item["id"], b"hola", tipo="text/plain", nombre="a.txt"
    )
    assert respuesta.status_code == 422
    assert respuesta.json()["detail"] == "Formato no válido. Usa JPG, PNG, WEBP, GIF o AVIF."


def test_archivo_vacio_se_rechaza(cliente, auth_headers, crear_item):
    item = crear_item()
    respuesta = _subir(cliente, auth_headers, item["id"], b"", tipo="image/png")
    assert respuesta.status_code == 422
    assert respuesta.json()["detail"] == "El archivo está vacío."


def test_imagen_demasiado_grande_se_rechaza(cliente, auth_headers, crear_item):
    item = crear_item()
    limite = obtener_settings().tamano_maximo_imagen
    respuesta = _subir(cliente, auth_headers, item["id"], b"x" * (limite + 1), tipo="image/png")
    assert respuesta.status_code == 422
    assert respuesta.json()["detail"] == "La imagen pesa demasiado. El máximo es 8 MB."


def test_subir_imagen_a_item_inexistente_es_404(cliente, auth_headers):
    respuesta = _subir(cliente, auth_headers, "no-existe", _imagen_png(100, 100))
    assert respuesta.status_code == 404


def test_quitar_imagen_borra_el_archivo(cliente, auth_headers, crear_item):
    item = crear_item()
    ruta = _subir(cliente, auth_headers, item["id"], _imagen_png(300, 300)).json()["imagen"]
    assert _archivo_en_uploads(ruta).exists()

    respuesta = cliente.delete(f"/api/items/{item['id']}/imagen", headers=auth_headers)
    assert respuesta.status_code == 200
    assert respuesta.json()["imagen"] is None
    assert not _archivo_en_uploads(ruta).exists()
    assert cliente.get(ruta).status_code == 404


def test_eliminar_item_borra_su_imagen(cliente, auth_headers, crear_item):
    item = crear_item()
    ruta = _subir(cliente, auth_headers, item["id"], _imagen_png(300, 300)).json()["imagen"]
    assert _archivo_en_uploads(ruta).exists()

    assert cliente.delete(f"/api/items/{item['id']}", headers=auth_headers).status_code == 204
    assert not _archivo_en_uploads(ruta).exists()
    assert cliente.get(ruta).status_code == 404


def test_imagen_sin_sesion_es_401(cliente, crear_item, auth_headers):
    item = crear_item()
    respuesta = cliente.post(
        f"/api/items/{item['id']}/imagen",
        files={"archivo": ("foto.png", _imagen_png(100, 100), "image/png")},
    )
    assert respuesta.status_code == 401
