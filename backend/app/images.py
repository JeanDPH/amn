import base64
import binascii
import contextlib
import io
from pathlib import Path
from uuid import uuid4

from PIL import Image, ImageOps, UnidentifiedImageError

from app.config import obtener_settings
from app.errors import ErrorValidacion

TIPOS_PERMITIDOS = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
}

ANCHO_DESTINO = 420
ALTO_DESTINO = 560
CALIDAD_JPEG = 82
# Mismo fondo cálido que usa el canvas del frontend para imágenes con transparencia.
COLOR_FONDO = (235, 228, 216)  # #ebe4d8


def procesar_imagen(datos: bytes) -> bytes:
    """Recorta al centro (3:4), redimensiona a 420×560 y devuelve un JPEG.

    Replica con Pillow lo que hace `procesarImagen` en el frontend.
    """
    try:
        with Image.open(io.BytesIO(datos)) as original:
            with contextlib.suppress(EOFError):  # GIF o WEBP animado: primer fotograma.
                original.seek(0)

            imagen = ImageOps.exif_transpose(original)
            tiene_alfa = imagen.mode in ("RGBA", "LA", "PA") or (
                imagen.mode == "P" and "transparency" in imagen.info
            )
            if tiene_alfa:
                rgba = imagen.convert("RGBA")
                fondo = Image.new("RGB", rgba.size, COLOR_FONDO)
                fondo.paste(rgba, mask=rgba.getchannel("A"))
                imagen = fondo
            else:
                imagen = imagen.convert("RGB")

            ancho, alto = imagen.size
            if ancho <= 0 or alto <= 0:
                raise ValueError("Dimensiones no válidas.")

            ratio_destino = ANCHO_DESTINO / ALTO_DESTINO
            if ancho / alto > ratio_destino:
                ancho_recorte = max(1, round(alto * ratio_destino))
                x = (ancho - ancho_recorte) // 2
                caja = (x, 0, x + ancho_recorte, alto)
            else:
                alto_recorte = max(1, round(ancho / ratio_destino))
                y = (alto - alto_recorte) // 2
                caja = (0, y, ancho, y + alto_recorte)

            recortada = imagen.crop(caja).resize(
                (ANCHO_DESTINO, ALTO_DESTINO), Image.Resampling.LANCZOS
            )
            salida = io.BytesIO()
            recortada.save(salida, format="JPEG", quality=CALIDAD_JPEG, optimize=True)
            return salida.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise ErrorValidacion("No se pudo leer la imagen. Prueba con otro archivo.") from exc


def nombre_archivo_imagen(item_id: str) -> str:
    return f"{item_id}_{uuid4().hex[:12]}.jpg"


def guardar_imagen(jpeg: bytes, nombre_archivo: str) -> str:
    """Guarda el JPEG en la carpeta de uploads y devuelve su ruta pública."""
    directorio = obtener_settings().directorio_uploads
    directorio.mkdir(parents=True, exist_ok=True)
    (directorio / nombre_archivo).write_bytes(jpeg)
    return f"/uploads/{nombre_archivo}"


def eliminar_imagen_guardada(ruta_publica: str | None) -> None:
    """Borra un archivo de uploads si la ruta pertenece a esa carpeta."""
    if not ruta_publica or not ruta_publica.startswith("/uploads/"):
        return
    directorio = obtener_settings().directorio_uploads.resolve()
    destino = (directorio / Path(ruta_publica).name).resolve()
    if destino.parent != directorio:
        return
    destino.unlink(missing_ok=True)


def guardar_imagen_desde_data_url(item_id: str, data_url: str) -> str | None:
    """Convierte una imagen data URL (como las de localStorage) en archivo JPEG."""
    if not data_url.startswith("data:image/"):
        return None
    try:
        cabecera, contenido = data_url.split(",", 1)
        if ";base64" not in cabecera:
            return None
        datos = base64.b64decode(contenido)
        jpeg = procesar_imagen(datos)
    except (ValueError, binascii.Error, ErrorValidacion):
        return None
    return guardar_imagen(jpeg, nombre_archivo_imagen(item_id))
