import re
import unicodedata
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import ErrorValidacion
from app.models import Genero

GENEROS_PREDEFINIDOS = ("Isekai", "Gore", "Romance")
LONGITUD_MAXIMA_GENERO_PERSONALIZADO = 24

# Letras Unicode (incluye tildes y ñ), sin dígitos, espacios ni símbolos.
PATRON_SOLO_LETRAS = re.compile(r"^[^\W\d_]+$")


def normalizar_texto(texto: str) -> str:
    """Quita tildes, pasa a minúsculas y elimina espacios de los extremos."""
    descompuesto = unicodedata.normalize("NFD", texto)
    sin_tildes = "".join(c for c in descompuesto if unicodedata.category(c) != "Mn")
    return sin_tildes.lower().strip()


def es_genero_predefinido(genero: str) -> bool:
    return any(normalizar_texto(p) == normalizar_texto(genero) for p in GENEROS_PREDEFINIDOS)


def genero_canonico(genero: str) -> str:
    """Devuelve el nombre canónico: "isekai" -> "Isekai"; el resto solo se recorta."""
    for predefinido in GENEROS_PREDEFINIDOS:
        if normalizar_texto(predefinido) == normalizar_texto(genero):
            return predefinido
    return genero.strip()


def validar_genero_personalizado(genero: str) -> None:
    if len(genero) > LONGITUD_MAXIMA_GENERO_PERSONALIZADO:
        raise ErrorValidacion(
            "El género personalizado no puede superar los "
            f"{LONGITUD_MAXIMA_GENERO_PERSONALIZADO} caracteres."
        )
    if not PATRON_SOLO_LETRAS.match(genero):
        raise ErrorValidacion(
            "El género personalizado solo puede tener letras, sin espacios ni números."
        )


def resolver_genero(db: Session, usuario_id: str, genero: str | None) -> Genero | None:
    """Normaliza el género y registra los personalizados nuevos del usuario.

    - Vacío o None -> None ("Nulo").
    - Isekai / Gore / Romance (sin importar mayúsculas ni tildes) -> predefinido global.
    - Otro texto -> solo letras (máx. 24); único por usuario, sin distinguir tildes ni
      mayúsculas. Si ya existe para ese usuario se reutiliza.
    """
    if genero is None:
        return None
    limpio = genero.strip()
    if not limpio:
        return None

    canonico = genero_canonico(limpio)
    clave = normalizar_texto(canonico)

    if es_genero_predefinido(canonico):
        existente = db.scalar(
            select(Genero).where(
                Genero.es_predefinido.is_(True),
                Genero.nombre_normalizado == clave,
            )
        )
        if existente is not None:
            return existente
        predefinido = Genero(
            nombre=canonico, nombre_normalizado=clave, es_predefinido=True, usuario_id=None
        )
        db.add(predefinido)
        db.flush()
        return predefinido

    validar_genero_personalizado(canonico)
    existente = db.scalar(
        select(Genero).where(
            Genero.usuario_id == usuario_id,
            Genero.es_predefinido.is_(False),
            Genero.nombre_normalizado == clave,
        )
    )
    if existente is not None:
        return existente

    personalizado = Genero(
        nombre=canonico, nombre_normalizado=clave, es_predefinido=False, usuario_id=usuario_id
    )
    db.add(personalizado)
    db.flush()
    return personalizado


def parsear_fecha(valor: str | None) -> datetime:
    """Convierte una fecha ISO 8601 (con Z o con offset) a datetime UTC."""
    if not valor:
        return datetime.now(UTC)
    try:
        fecha = datetime.fromisoformat(valor.replace("Z", "+00:00"))
    except ValueError:
        return datetime.now(UTC)
    if fecha.tzinfo is None:
        fecha = fecha.replace(tzinfo=UTC)
    return fecha.astimezone(UTC)


def fecha_iso_utc(valor: datetime) -> str:
    """Formatea una fecha como ISO 8601 UTC con milisegundos y sufijo Z."""
    if valor.tzinfo is None:
        valor = valor.replace(tzinfo=UTC)
    return valor.astimezone(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
