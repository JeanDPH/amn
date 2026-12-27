from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    field_serializer,
    field_validator,
    model_validator,
)
from pydantic.alias_generators import to_camel

from app.domain import fecha_iso_utc

CAPITULOS_MINIMO = 0
CAPITULOS_MAXIMO = 99999
LONGITUD_MAXIMA_NOMBRE = 100
LONGITUD_MAXIMA_AUTOR = 90
LONGITUD_MAXIMA_SINOPSIS = 1200
LONGITUD_MAXIMA_USUARIO = 40
LONGITUD_MAXIMA_PASSWORD = 100


def _convertir_capitulos(valor: Any) -> int:
    if isinstance(valor, bool):
        raise ValueError("Los capítulos deben ser un número entero.")
    if isinstance(valor, int):
        numero = valor
    elif isinstance(valor, str):
        try:
            numero = int(valor.strip())
        except ValueError as exc:
            raise ValueError("Los capítulos deben ser un número entero.") from exc
    else:
        raise ValueError("Los capítulos deben ser un número entero.")

    if numero < CAPITULOS_MINIMO or numero > CAPITULOS_MAXIMO:
        raise ValueError(
            f"Los capítulos deben estar entre {CAPITULOS_MINIMO} y {CAPITULOS_MAXIMO}."
        )
    return numero


# Número entero de capítulos (acepta texto numérico como "12").
Capitulos = Annotated[int, BeforeValidator(_convertir_capitulos)]


def _texto_obligatorio(valor: str, etiqueta: str, maximo: int) -> str:
    limpio = valor.strip()
    if not limpio:
        raise ValueError(f"El {etiqueta} es obligatorio.")
    if len(limpio) > maximo:
        raise ValueError(f"El {etiqueta} no puede superar los {maximo} caracteres.")
    return limpio


def _limpiar_opcional(valor: str | None, maximo: int, mensaje_largo: str) -> str | None:
    if valor is None:
        return None
    limpio = valor.strip()
    if len(limpio) > maximo:
        raise ValueError(mensaje_largo)
    return limpio or None


class EsquemaBase(BaseModel):
    """Base con alias camelCase para compartir formato con el frontend y los JSON."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


# --------------------------------------------------------------------------- #
# Salud
# --------------------------------------------------------------------------- #


class SaludOut(EsquemaBase):
    estado: str


# --------------------------------------------------------------------------- #
# Usuarios y sesión
# --------------------------------------------------------------------------- #


class UsuarioOut(EsquemaBase):
    id: str
    nombre_usuario: str
    fecha_creacion: datetime

    @field_serializer("fecha_creacion")
    def _serializar_fecha_creacion(self, valor: datetime) -> str:
        return fecha_iso_utc(valor)


class LoginEntrada(EsquemaBase):
    nombre_usuario: str
    password: str


class SesionOut(EsquemaBase):
    usuario: UsuarioOut
    token: str


class UsuarioActualizar(EsquemaBase):
    nombre_usuario: str | None = None
    password: str | None = None

    @model_validator(mode="after")
    def _validar_cambios(self) -> "UsuarioActualizar":
        if (
            "nombre_usuario" not in self.model_fields_set
            and "password" not in self.model_fields_set
        ):
            raise ValueError("Debes indicar un nombre de usuario, una contraseña o ambos.")

        if "nombre_usuario" in self.model_fields_set:
            if self.nombre_usuario is None or not self.nombre_usuario.strip():
                raise ValueError("El nombre de usuario no puede estar vacío.")
            self.nombre_usuario = self.nombre_usuario.strip()
            if len(self.nombre_usuario) > LONGITUD_MAXIMA_USUARIO:
                raise ValueError(
                    "El nombre de usuario no puede superar los "
                    f"{LONGITUD_MAXIMA_USUARIO} caracteres."
                )

        if "password" in self.model_fields_set:
            if self.password is None or len(self.password) == 0:
                raise ValueError("La contraseña no puede estar vacía.")
            if len(self.password) > LONGITUD_MAXIMA_PASSWORD:
                raise ValueError(
                    f"La contraseña no puede superar los {LONGITUD_MAXIMA_PASSWORD} caracteres."
                )

        return self


# --------------------------------------------------------------------------- #
# Items y listas
# --------------------------------------------------------------------------- #


class ItemOut(EsquemaBase):
    id: str
    nombre: str
    autor: str
    genero: str | None
    capitulos: int
    sinopsis: str | None
    imagen: str | None
    fecha_actualizacion: datetime

    @field_serializer("fecha_actualizacion")
    def _serializar_fecha_actualizacion(self, valor: datetime) -> str:
        return fecha_iso_utc(valor)


class ListaOut(EsquemaBase):
    id: str
    nombre: str
    tipo: Literal["anime", "manga", "novela"]
    items: list[ItemOut]


class BibliotecaOut(EsquemaBase):
    listas: list[ListaOut]
    generos_personalizados: list[str]


class ItemCrear(EsquemaBase):
    nombre: str
    autor: str
    genero: str | None = None
    capitulos: Capitulos
    sinopsis: str | None = None

    @field_validator("nombre")
    @classmethod
    def _validar_nombre(cls, valor: str) -> str:
        return _texto_obligatorio(valor, "nombre", LONGITUD_MAXIMA_NOMBRE)

    @field_validator("autor")
    @classmethod
    def _validar_autor(cls, valor: str) -> str:
        return _texto_obligatorio(valor, "autor", LONGITUD_MAXIMA_AUTOR)

    @field_validator("sinopsis")
    @classmethod
    def _validar_sinopsis(cls, valor: str | None) -> str | None:
        return _limpiar_opcional(
            valor,
            LONGITUD_MAXIMA_SINOPSIS,
            f"La sinopsis no puede superar los {LONGITUD_MAXIMA_SINOPSIS} caracteres.",
        )


class ItemActualizar(EsquemaBase):
    """Actualización parcial: solo se modifican los campos enviados."""

    nombre: str | None = None
    autor: str | None = None
    genero: str | None = None
    capitulos: Capitulos | None = None
    sinopsis: str | None = None

    @model_validator(mode="after")
    def _validar_cambios(self) -> "ItemActualizar":
        if not self.model_fields_set:
            raise ValueError("Debes indicar al menos un campo para actualizar.")

        if "nombre" in self.model_fields_set:
            if self.nombre is None:
                raise ValueError("El nombre es obligatorio.")
            self.nombre = _texto_obligatorio(self.nombre, "nombre", LONGITUD_MAXIMA_NOMBRE)

        if "autor" in self.model_fields_set:
            if self.autor is None:
                raise ValueError("El autor es obligatorio.")
            self.autor = _texto_obligatorio(self.autor, "autor", LONGITUD_MAXIMA_AUTOR)

        if "capitulos" in self.model_fields_set and self.capitulos is None:
            raise ValueError("Los capítulos son obligatorios.")

        if "sinopsis" in self.model_fields_set:
            self.sinopsis = _limpiar_opcional(
                self.sinopsis,
                LONGITUD_MAXIMA_SINOPSIS,
                f"La sinopsis no puede superar los {LONGITUD_MAXIMA_SINOPSIS} caracteres.",
            )

        return self
