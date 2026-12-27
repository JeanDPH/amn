"""El esquema debe poder migrarse a PostgreSQL sin cambios.

Estas pruebas no necesitan un servidor PostgreSQL: compilan el DDL con el dialecto
de PostgreSQL y comprueban que el driver psycopg v3 esté disponible.
"""

from sqlalchemy import create_engine
from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateIndex, CreateTable

from app.config import Settings, obtener_settings
from app.database import Base
from app.models import Genero, Item, Lista, Sesion, Usuario
from app.triggers import SENTENCIAS_POSTGRESQL


def test_url_por_defecto_apunta_a_postgresql_con_psycopg():
    campo = Settings.model_fields["database_url"]
    assert campo.default == "postgresql+psycopg://amn:amn@localhost:5432/amn"


def test_driver_psycopg_v3_disponible():
    motor_pg = create_engine("postgresql+psycopg://amn:amn@localhost:5432/amn")
    assert motor_pg.dialect.driver == "psycopg"
    assert motor_pg.dialect.name == "postgresql"


def test_tablas_del_modelo():
    assert set(Base.metadata.tables) == {
        "usuarios",
        "listas",
        "items",
        "generos",
        "sesiones",
    }


def test_ddl_compila_para_postgresql():
    dialecto = postgresql.dialect()
    ddl_usuarios = str(CreateTable(Usuario.__table__).compile(dialect=dialecto))
    ddl_items = str(CreateTable(Item.__table__).compile(dialect=dialecto))
    ddl_listas = str(CreateTable(Lista.__table__).compile(dialect=dialecto))
    ddl_generos = str(CreateTable(Genero.__table__).compile(dialect=dialecto))
    ddl_sesiones = str(CreateTable(Sesion.__table__).compile(dialect=dialecto))

    assert "CREATE TABLE usuarios" in ddl_usuarios
    indice = next(
        i for i in Usuario.__table__.indexes if i.name == "ix_usuarios_nombre_usuario_normalizado"
    )
    indice_usuario = str(CreateIndex(indice).compile(dialect=dialecto))
    assert "CREATE UNIQUE INDEX ix_usuarios_nombre_usuario_normalizado" in indice_usuario

    assert "CREATE TABLE listas" in ddl_listas
    assert "CHECK (tipo IN ('anime', 'manga', 'novela'))" in ddl_listas

    assert "CREATE TABLE items" in ddl_items
    assert "FOREIGN KEY(usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE" in ddl_items
    assert "FOREIGN KEY(lista_id) REFERENCES listas (id) ON DELETE RESTRICT" in ddl_items
    assert "FOREIGN KEY(genero_id) REFERENCES generos (id) ON DELETE SET NULL" in ddl_items
    assert "CHECK (capitulos BETWEEN 0 AND 99999)" in ddl_items
    assert "TIMESTAMP WITH TIME ZONE" in ddl_items

    assert "CREATE TABLE generos" in ddl_generos
    assert "CONSTRAINT ck_generos_predefinido_usuario" in ddl_generos
    assert "CONSTRAINT ck_generos_personalizado_longitud" in ddl_generos

    assert "CREATE TABLE sesiones" in ddl_sesiones
    assert "token_hash VARCHAR(64) NOT NULL" in ddl_sesiones
    assert "FOREIGN KEY(usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE" in ddl_sesiones

    # Los índices que aceleran las consultas y las unicidades parciales.
    indices = {
        indice.name: indice for tabla in Base.metadata.tables.values() for indice in tabla.indexes
    }
    assert "ix_usuarios_nombre_usuario_normalizado" in indices
    assert "ix_items_listado" in indices
    assert "ix_sesiones_token_hash" in indices
    indice_listado = str(CreateIndex(indices["ix_items_listado"]).compile(dialect=dialecto))
    assert "(usuario_id, lista_id, fecha_creacion DESC, id DESC)" in indice_listado
    indice_predefinidos = str(
        CreateIndex(indices["uq_generos_predefinidos_nombre_normalizado"]).compile(dialect=dialecto)
    )
    assert "UNIQUE INDEX" in indice_predefinidos and "WHERE es_predefinido" in indice_predefinidos
    indice_personalizados = str(
        CreateIndex(indices["uq_generos_usuario_nombre_normalizado"]).compile(dialect=dialecto)
    )
    assert "UNIQUE INDEX" in indice_personalizados
    assert "(usuario_id, nombre_normalizado) WHERE NOT es_predefinido" in indice_personalizados


def test_sql_de_triggers_para_postgresql():
    sql = "\n".join(SENTENCIAS_POSTGRESQL)
    assert "CREATE OR REPLACE FUNCTION amn_actualizar_fecha_item()" in sql
    assert "NEW.capitulos IS DISTINCT FROM OLD.capitulos" in sql
    assert "NEW.fecha_actualizacion := now()" in sql
    assert "NEW.fecha_actualizacion := OLD.fecha_actualizacion" in sql
    assert "BEFORE UPDATE ON items" in sql
    assert "EXECUTE FUNCTION amn_actualizar_fecha_item()" in sql


def test_configuracion_de_pruebas_usa_sqlite_temporal():
    settings = obtener_settings()
    assert settings.database_url.startswith("sqlite+pysqlite:///")
    assert settings.iteraciones_pbkdf2 == 1000
    assert settings.tamano_maximo_imagen == 8 * 1024 * 1024
    assert not hasattr(settings, "secret_key")
