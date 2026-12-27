import contextlib
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app import models  # noqa: F401  (registra las tablas en Base.metadata)
from app.config import obtener_settings
from app.database import Base, FabricaSesiones, motor
from app.errors import ErrorConflicto, ErrorNoEncontrado, ErrorValidacion
from app.routers import auth, library, users
from app.schemas import SaludOut
from app.seed import sembrar_base_de_datos
from app.triggers import instalar_triggers, registrar_triggers

DESCRIPCION = """
API de **AMN**, la biblioteca personal de animes, mangas y novelas.

El frontend funciona en modo local-first (localStorage) y esta API replica las mismas
reglas de negocio para trabajar contra PostgreSQL:

- Autenticación con usuario y contraseña; las contraseñas se guardan con hash PBKDF2-SHA256.
- Sesiones en base de datos con token opaco (solo se guarda su hash) y cierre de sesión.
- Biblioteca por usuario: listas `animes`, `mangas` y `novelas`, géneros personalizados
  propios e imágenes.
- Un trigger de base de datos garantiza que la fecha de actualización solo cambie al editar
  los capítulos.
- Exportación CSV del usuario con BOM UTF-8 y las mismas columnas que el frontend.
"""

MENSAJES_VALIDACION: dict[str, str] = {
    "missing": "es obligatorio",
    "string_type": "debe ser texto",
    "string_too_short": "es demasiado corto",
    "string_too_long": "es demasiado largo",
    "int_parsing": "debe ser un número entero",
    "int_type": "debe ser un número entero",
    "bool_parsing": "debe ser verdadero o falso",
    "dict_type": "debe ser un objeto",
    "list_type": "debe ser una lista",
}

ETIQUETAS_CAMPO: dict[str, str] = {
    "nombre": "Nombre",
    "autor": "Autor",
    "genero": "Género",
    "capitulos": "Capítulos",
    "sinopsis": "Sinopsis",
    "nombreUsuario": "Nombre de usuario",
    "password": "Contraseña",
}


def _describir_error(error: dict[str, Any]) -> str:
    tipo = str(error.get("type", ""))
    mensaje = str(error.get("msg", "Valor no válido."))

    if tipo == "value_error":
        return mensaje.removeprefix("Value error, ")
    if tipo == "json_invalid":
        return "El cuerpo de la petición no es un JSON válido."

    localizacion = [
        str(parte)
        for parte in error.get("loc", ())
        if parte not in ("body", "query", "path", "header")
    ]
    campo = ".".join(ETIQUETAS_CAMPO.get(parte, parte) for parte in localizacion)
    plantilla = MENSAJES_VALIDACION.get(tipo, mensaje)
    if tipo in MENSAJES_VALIDACION:
        with contextlib.suppress(KeyError, IndexError):
            plantilla = plantilla.format(**(error.get("ctx") or {}))
    return f"{campo}: {plantilla}" if campo else plantilla


@asynccontextmanager
async def ciclo_vida(_: FastAPI) -> AsyncIterator[None]:
    settings = obtener_settings()
    settings.directorio_uploads.mkdir(parents=True, exist_ok=True)
    # Para un proyecto pequeño basta con crear las tablas al arrancar; si el esquema
    # crece, este es el punto para incorporar migraciones (por ejemplo, Alembic).
    Base.metadata.create_all(bind=motor)
    # Idempotente: instala el trigger también si la tabla ya existía.
    with motor.begin() as conexion:
        instalar_triggers(conexion)
    with FabricaSesiones() as db:
        sembrar_base_de_datos(db, settings)
    yield


def crear_app() -> FastAPI:
    settings = obtener_settings()
    settings.directorio_uploads.mkdir(parents=True, exist_ok=True)

    app = FastAPI(
        title="AMN API",
        description=DESCRIPCION,
        version="0.1.0",
        lifespan=ciclo_vida,
        openapi_tags=[
            {"name": "Salud", "description": "Comprobación de que la API está viva."},
            {
                "name": "Sesión",
                "description": "Inicio de sesión, cierre de sesión y usuario autenticado.",
            },
            {"name": "Usuarios", "description": "Edición de los datos de acceso."},
            {"name": "Biblioteca", "description": "Listas, elementos, imágenes y exportación CSV."},
        ],
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.origenes_cors,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(RequestValidationError)
    async def manejar_error_validacion(_: Request, exc: RequestValidationError) -> JSONResponse:
        detalle = " ".join(_describir_error(error).rstrip(".") + "." for error in exc.errors())
        return JSONResponse(status_code=422, content={"detail": detalle or "Datos no válidos."})

    @app.exception_handler(ErrorValidacion)
    async def manejar_error_validacion_propia(_: Request, exc: ErrorValidacion) -> JSONResponse:
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    @app.exception_handler(ErrorConflicto)
    async def manejar_error_conflicto(_: Request, exc: ErrorConflicto) -> JSONResponse:
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(ErrorNoEncontrado)
    async def manejar_error_no_encontrado(_: Request, exc: ErrorNoEncontrado) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.get("/api/salud", response_model=SaludOut, tags=["Salud"], summary="Estado de la API")
    def salud() -> SaludOut:
        return SaludOut(estado="ok")

    app.include_router(auth.router)
    app.include_router(users.router)
    app.include_router(library.router)

    app.mount(
        "/uploads",
        StaticFiles(directory=str(settings.directorio_uploads)),
        name="uploads",
    )
    return app


registrar_triggers()

app = crear_app()
