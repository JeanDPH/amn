"""Triggers de base de datos que refuerzan reglas de negocio.

Regla: `items.fecha_actualizacion` solo cambia cuando cambian los capítulos.
Así ningún cliente (ORM, SQL directo, otra herramienta) puede romperla.
"""

from sqlalchemy import Connection, event

from app.models import Item

NOMBRE_FUNCION_FECHA = "amn_actualizar_fecha_item"
NOMBRE_TRIGGER_FECHA = "trg_items_fecha_actualizacion"

SENTENCIAS_POSTGRESQL: tuple[str, ...] = (
    f"""
    CREATE OR REPLACE FUNCTION {NOMBRE_FUNCION_FECHA}() RETURNS trigger AS $$
    BEGIN
        IF NEW.capitulos IS DISTINCT FROM OLD.capitulos THEN
            NEW.fecha_actualizacion := now();
        ELSE
            NEW.fecha_actualizacion := OLD.fecha_actualizacion;
        END IF;
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
    """,
    f"DROP TRIGGER IF EXISTS {NOMBRE_TRIGGER_FECHA} ON items",
    f"""
    CREATE TRIGGER {NOMBRE_TRIGGER_FECHA}
    BEFORE UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION {NOMBRE_FUNCION_FECHA}()
    """,
)

# SQLite no admite BEFORE UPDATE que modifique NEW; se usan dos trigger AFTER UPDATE.
SENTENCIAS_SQLITE: tuple[str, ...] = (
    f"""
    CREATE TRIGGER IF NOT EXISTS {NOMBRE_TRIGGER_FECHA}_conservar
    AFTER UPDATE OF nombre, autor, genero_id, capitulos, sinopsis, imagen, lista_id ON items
    FOR EACH ROW WHEN NEW.capitulos IS OLD.capitulos
    BEGIN
        UPDATE items
        SET fecha_actualizacion = OLD.fecha_actualizacion
        WHERE id = NEW.id;
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS {NOMBRE_TRIGGER_FECHA}_cambiar
    AFTER UPDATE OF capitulos ON items
    FOR EACH ROW WHEN NEW.capitulos IS NOT OLD.capitulos
    BEGIN
        UPDATE items
        SET fecha_actualizacion = strftime('%Y-%m-%d %H:%M:%f', 'now')
        WHERE id = NEW.id;
    END
    """,
)


def instalar_triggers(conexion: Connection) -> None:
    """Crea (o reemplaza) los triggers según el dialecto de la conexión."""
    dialecto = conexion.dialect.name
    if dialecto == "postgresql":
        sentencias = SENTENCIAS_POSTGRESQL
    elif dialecto == "sqlite":
        sentencias = SENTENCIAS_SQLITE
    else:
        return
    for sentencia in sentencias:
        conexion.exec_driver_sql(sentencia)


def _al_crear_tabla_items(_destino, conexion: Connection, **_kwargs) -> None:
    instalar_triggers(conexion)


def registrar_triggers() -> None:
    """Registra la instalación automática cuando se crea la tabla `items`."""
    if not event.contains(Item.__table__, "after_create", _al_crear_tabla_items):
        event.listen(Item.__table__, "after_create", _al_crear_tabla_items)
