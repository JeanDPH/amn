from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def ahora_utc() -> datetime:
    return datetime.now(UTC)


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    nombre_usuario: Mapped[str] = mapped_column(String(40), nullable=False)
    # Copia normalizada (sin tildes ni mayúsculas) para iniciar sesión y evitar duplicados.
    nombre_usuario_normalizado: Mapped[str] = mapped_column(
        String(40), nullable=False, unique=True, index=True
    )
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ahora_utc
    )

    __table_args__ = (
        CheckConstraint("length(trim(nombre_usuario)) > 0", name="ck_usuarios_nombre_no_vacio"),
        CheckConstraint("length(trim(nombre_usuario)) <= 40", name="ck_usuarios_nombre_longitud"),
    )


class Lista(Base):
    """Catálogo fijo de listas (animes, mangas, novelas); los ítems se filtran por usuario."""

    __tablename__ = "listas"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    nombre: Mapped[str] = mapped_column(String(60), nullable=False)
    tipo: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    orden: Mapped[int] = mapped_column(Integer, nullable=False, default=0, unique=True)

    __table_args__ = (
        CheckConstraint("tipo IN ('anime', 'manga', 'novela')", name="ck_listas_tipo"),
        CheckConstraint("length(trim(nombre)) > 0", name="ck_listas_nombre_no_vacio"),
    )


class Genero(Base):
    """Géneros: predefinidos globales (usuario_id NULL) y personalizados por usuario."""

    __tablename__ = "generos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(80), nullable=False)
    nombre_normalizado: Mapped[str] = mapped_column(String(80), nullable=False)
    es_predefinido: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    usuario_id: Mapped[str | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=True, index=True
    )
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ahora_utc
    )

    __table_args__ = (
        CheckConstraint(
            "(es_predefinido AND usuario_id IS NULL) OR "
            "(NOT es_predefinido AND usuario_id IS NOT NULL)",
            name="ck_generos_predefinido_usuario",
        ),
        CheckConstraint(
            "es_predefinido OR length(trim(nombre)) BETWEEN 1 AND 24",
            name="ck_generos_personalizado_longitud",
        ),
        Index(
            "uq_generos_predefinidos_nombre_normalizado",
            "nombre_normalizado",
            unique=True,
            postgresql_where=text("es_predefinido"),
            sqlite_where=text("es_predefinido"),
        ),
        Index(
            "uq_generos_usuario_nombre_normalizado",
            "usuario_id",
            "nombre_normalizado",
            unique=True,
            postgresql_where=text("NOT es_predefinido"),
            sqlite_where=text("NOT es_predefinido"),
        ),
    )


class Item(Base):
    __tablename__ = "items"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    usuario_id: Mapped[str] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    lista_id: Mapped[str] = mapped_column(
        ForeignKey("listas.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    autor: Mapped[str] = mapped_column(String(90), nullable=False)
    genero_id: Mapped[int | None] = mapped_column(
        ForeignKey("generos.id", ondelete="SET NULL"), nullable=True, index=True
    )
    capitulos: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    sinopsis: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Ruta pública de la imagen subida (por ejemplo /uploads/animes_xxx.jpg) o NULL.
    imagen: Mapped[str | None] = mapped_column(String(500), nullable=True)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ahora_utc
    )
    # Solo cambia al crear el elemento o al modificar sus capítulos (trigger en BD).
    fecha_actualizacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ahora_utc
    )

    genero_rel: Mapped[Genero | None] = relationship("Genero", lazy="joined")

    __table_args__ = (
        CheckConstraint("capitulos BETWEEN 0 AND 99999", name="ck_items_capitulos_rango"),
        CheckConstraint("length(trim(nombre)) BETWEEN 1 AND 100", name="ck_items_nombre_longitud"),
        CheckConstraint("length(trim(autor)) BETWEEN 1 AND 90", name="ck_items_autor_longitud"),
        CheckConstraint(
            "sinopsis IS NULL OR length(sinopsis) <= 1200", name="ck_items_sinopsis_longitud"
        ),
        CheckConstraint("imagen IS NULL OR length(imagen) <= 500", name="ck_items_imagen_longitud"),
        Index(
            "ix_items_listado",
            "usuario_id",
            "lista_id",
            text("fecha_creacion DESC"),
            text("id DESC"),
        ),
    )

    @property
    def genero(self) -> str | None:
        """Nombre del género o None («Nulo»), tal como lo expone la API."""
        return self.genero_rel.nombre if self.genero_rel is not None else None


class Sesion(Base):
    __tablename__ = "sesiones"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    usuario_id: Mapped[str] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # Solo se guarda el hash SHA-256 del token; el token en claro nunca se persiste.
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, index=True)
    creada_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ahora_utc
    )
    expira_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revocada_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    usuario: Mapped[Usuario] = relationship("Usuario", lazy="joined")
