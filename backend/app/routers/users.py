from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import SesionBD, UsuarioActual
from app.domain import normalizar_texto
from app.errors import ErrorConflicto, ErrorNoEncontrado
from app.models import Usuario
from app.schemas import UsuarioActualizar, UsuarioOut
from app.security import hash_password

router = APIRouter(prefix="/api/usuarios", tags=["Usuarios"])


@router.patch(
    "/{usuario_id}",
    response_model=UsuarioOut,
    summary="Editar el nombre de usuario y/o la contraseña",
)
def actualizar_usuario(
    usuario_id: str,
    datos: UsuarioActualizar,
    usuario_actual: UsuarioActual,
    db: SesionBD,
) -> Usuario:
    if usuario_actual.id != usuario_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo puedes modificar tu propio usuario.",
        )

    usuario = db.get(Usuario, usuario_id)
    if usuario is None:
        raise ErrorNoEncontrado("No se encontró el usuario que quieres editar.")

    if "nombre_usuario" in datos.model_fields_set and datos.nombre_usuario is not None:
        normalizado = normalizar_texto(datos.nombre_usuario)
        existente = db.scalar(
            select(Usuario).where(
                Usuario.nombre_usuario_normalizado == normalizado,
                Usuario.id != usuario.id,
            )
        )
        if existente is not None:
            raise ErrorConflicto("Ese nombre de usuario ya está en uso.")
        usuario.nombre_usuario = datos.nombre_usuario
        usuario.nombre_usuario_normalizado = normalizado

    if "password" in datos.model_fields_set and datos.password is not None:
        usuario.password_hash = hash_password(datos.password)

    db.commit()
    return usuario
