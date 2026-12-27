from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select

from app.deps import SesionActual, SesionBD, UsuarioActual
from app.domain import normalizar_texto
from app.models import Usuario
from app.schemas import LoginEntrada, SesionOut, UsuarioOut
from app.security import crear_sesion, verificar_password

router = APIRouter(prefix="/api/auth", tags=["Sesión"])


@router.post(
    "/login",
    response_model=SesionOut,
    summary="Iniciar sesión con nombre de usuario y contraseña",
)
def iniciar_sesion(datos: LoginEntrada, db: SesionBD) -> SesionOut:
    clave = normalizar_texto(datos.nombre_usuario)
    usuario = (
        db.scalar(select(Usuario).where(Usuario.nombre_usuario_normalizado == clave))
        if clave
        else None
    )

    if usuario is None or not verificar_password(datos.password, usuario.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario o contraseña incorrectos. Vuelve a intentarlo.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = crear_sesion(db, usuario.id)
    return SesionOut(usuario=UsuarioOut.model_validate(usuario), token=token)


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Cerrar la sesión actual (revoca el token)",
)
def cerrar_sesion(sesion: SesionActual, db: SesionBD) -> Response:
    sesion.revocada_en = datetime.now(UTC)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/me",
    response_model=UsuarioOut,
    summary="Datos del usuario de la sesión actual",
)
def sesion_actual(usuario: UsuarioActual) -> Usuario:
    return usuario
