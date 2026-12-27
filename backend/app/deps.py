from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import obtener_db
from app.models import Sesion, Usuario
from app.security import obtener_sesion_activa

esquema_portador = HTTPBearer(
    auto_error=False,
    description="Token devuelto por POST /api/auth/login (cabecera Authorization: Bearer).",
)

NO_AUTORIZADO = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Sesión no válida o caducada. Inicia sesión de nuevo.",
    headers={"WWW-Authenticate": "Bearer"},
)

Credenciales = Annotated[HTTPAuthorizationCredentials | None, Depends(esquema_portador)]
SesionBD = Annotated[Session, Depends(obtener_db)]


def obtener_sesion_actual(credenciales: Credenciales, db: SesionBD) -> Sesion:
    if credenciales is None or credenciales.scheme.lower() != "bearer":
        raise NO_AUTORIZADO
    sesion = obtener_sesion_activa(db, credenciales.credentials)
    if sesion is None:
        raise NO_AUTORIZADO
    return sesion


SesionActual = Annotated[Sesion, Depends(obtener_sesion_actual)]


def obtener_usuario_actual(sesion: SesionActual, db: SesionBD) -> Usuario:
    usuario = db.get(Usuario, sesion.usuario_id)
    if usuario is None:
        raise NO_AUTORIZADO
    return usuario


UsuarioActual = Annotated[Usuario, Depends(obtener_usuario_actual)]
