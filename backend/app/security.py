import base64
import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.config import obtener_settings
from app.models import Sesion

ALGORITMO_PASSWORD = "pbkdf2_sha256"


def _b64url(datos: bytes) -> str:
    return base64.urlsafe_b64encode(datos).rstrip(b"=").decode("ascii")


def _b64url_decodificar(texto: str) -> bytes:
    relleno = "=" * (-len(texto) % 4)
    return base64.urlsafe_b64decode(texto + relleno)


def hash_password(password: str) -> str:
    """Genera un hash PBKDF2-SHA256 con sal aleatoria (solo biblioteca estándar)."""
    iteraciones = obtener_settings().iteraciones_pbkdf2
    sal = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), sal, iteraciones)
    return f"{ALGORITMO_PASSWORD}${iteraciones}${_b64url(sal)}${_b64url(digest)}"


def verificar_password(password: str, hash_guardado: str) -> bool:
    try:
        algoritmo, iteraciones_texto, sal_b64, digest_b64 = hash_guardado.split("$")
        if algoritmo != ALGORITMO_PASSWORD:
            return False
        iteraciones = int(iteraciones_texto)
        sal = _b64url_decodificar(sal_b64)
        esperado = _b64url_decodificar(digest_b64)
    except (ValueError, TypeError):
        return False

    calculado = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), sal, iteraciones)
    return hmac.compare_digest(calculado, esperado)


def _como_utc(valor: datetime) -> datetime:
    """SQLite devuelve fechas sin zona horaria; se interpretan como UTC."""
    return valor if valor.tzinfo is not None else valor.replace(tzinfo=UTC)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def crear_sesion(db: Session, usuario_id: str) -> str:
    """Crea una sesión en BD y devuelve el token en claro (solo se guarda su hash)."""
    settings = obtener_settings()
    ahora = datetime.now(UTC)

    # Limpieza oportunista de sesiones caducadas o revocadas del mismo usuario.
    db.execute(
        delete(Sesion).where(
            Sesion.usuario_id == usuario_id,
            (Sesion.expira_en <= ahora) | (Sesion.revocada_en.is_not(None)),
        )
    )

    token = secrets.token_urlsafe(32)
    db.add(
        Sesion(
            id=f"ses_{uuid4().hex}",
            usuario_id=usuario_id,
            token_hash=hash_token(token),
            creada_en=ahora,
            expira_en=ahora + timedelta(hours=settings.duracion_sesion_horas),
            revocada_en=None,
        )
    )
    db.commit()
    return token


def obtener_sesion_activa(db: Session, token: str) -> Sesion | None:
    """Devuelve la sesión si el token existe, no fue revocada y no caducó."""
    if not token:
        return None
    sesion = db.scalar(select(Sesion).where(Sesion.token_hash == hash_token(token)))
    if sesion is None or sesion.revocada_en is not None:
        return None
    if _como_utc(sesion.expira_en) <= datetime.now(UTC):
        return None
    return sesion
