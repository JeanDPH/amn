import json
from pathlib import Path
from uuid import uuid4

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import Settings, obtener_settings
from app.domain import (
    GENEROS_PREDEFINIDOS,
    genero_canonico,
    normalizar_texto,
    parsear_fecha,
)
from app.images import guardar_imagen_desde_data_url
from app.models import Genero, Item, Lista, Usuario
from app.security import hash_password


def _leer_json(ruta: Path) -> dict:
    if not ruta.exists():
        return {}
    return json.loads(ruta.read_text(encoding="utf-8"))


def _sembrar_usuarios(db: Session, directorio_datos: Path) -> None:
    if db.scalar(select(func.count()).select_from(Usuario)):
        return

    datos = _leer_json(directorio_datos / "usuarios.json")
    for registro in datos.get("usuarios", []):
        nombre = str(registro["nombreUsuario"]).strip()
        if not nombre or len(nombre) > 40:
            continue
        db.add(
            Usuario(
                id=str(registro.get("id") or f"usr_{uuid4().hex}"),
                nombre_usuario=nombre,
                nombre_usuario_normalizado=normalizar_texto(nombre),
                # La contraseña en claro del JSON de semillas solo se usa para generar el hash.
                password_hash=hash_password(str(registro["password"])),
                fecha_creacion=parsear_fecha(registro.get("fechaCreacion")),
            )
        )
    db.flush()


def _sembrar_catalogo_listas(db: Session, directorio_datos: Path) -> None:
    """Las tres listas son un catálogo fijo; se crean una sola vez."""
    datos = _leer_json(directorio_datos / "listas.json")
    for orden, registro in enumerate(datos.get("listas", [])):
        lista_id = str(registro["id"])
        if db.get(Lista, lista_id) is not None:
            continue
        db.add(
            Lista(
                id=lista_id,
                nombre=str(registro["nombre"]),
                tipo=str(registro["tipo"]),
                orden=orden,
            )
        )
    db.flush()


def _sembrar_generos_predefinidos(db: Session) -> None:
    for nombre in GENEROS_PREDEFINIDOS:
        clave = normalizar_texto(nombre)
        existente = db.scalar(
            select(Genero).where(
                Genero.es_predefinido.is_(True),
                Genero.nombre_normalizado == clave,
            )
        )
        if existente is None:
            db.add(
                Genero(
                    nombre=nombre,
                    nombre_normalizado=clave,
                    es_predefinido=True,
                    usuario_id=None,
                )
            )
    db.flush()


def _genero_semilla(db: Session, usuario_id: str, genero: str | None) -> Genero | None:
    """Resuelve el género de un ítem semilla sin duplicar predefinidos ni personalizados."""
    if not genero:
        return None
    canonico = genero_canonico(str(genero))
    clave = normalizar_texto(canonico)
    if not clave:
        return None

    es_predefinido = any(normalizar_texto(p) == clave for p in GENEROS_PREDEFINIDOS)
    if es_predefinido:
        existente = db.scalar(
            select(Genero).where(
                Genero.es_predefinido.is_(True),
                Genero.nombre_normalizado == clave,
            )
        )
    else:
        existente = db.scalar(
            select(Genero).where(
                Genero.usuario_id == usuario_id,
                Genero.es_predefinido.is_(False),
                Genero.nombre_normalizado == clave,
            )
        )
    if existente is not None:
        return existente

    genero_nuevo = Genero(
        nombre=canonico,
        nombre_normalizado=clave,
        es_predefinido=es_predefinido,
        usuario_id=None if es_predefinido else usuario_id,
    )
    db.add(genero_nuevo)
    db.flush()
    return genero_nuevo


def _usuario_dueno_semilla(db: Session, directorio_datos: Path) -> Usuario | None:
    datos = _leer_json(directorio_datos / "usuarios.json")
    for registro in datos.get("usuarios", []):
        usuario = db.get(Usuario, str(registro.get("id", "")))
        if usuario is not None:
            return usuario
    return db.scalar(select(Usuario).order_by(Usuario.fecha_creacion, Usuario.id))


def _imagen_inicial(item_id: str, valor) -> str | None:
    if not isinstance(valor, str) or not valor:
        return None
    if valor.startswith("data:image/"):
        return guardar_imagen_desde_data_url(item_id, valor)
    if valor.startswith("/uploads/"):
        return valor
    return None


def _sembrar_items_y_generos_personalizados(db: Session, directorio_datos: Path) -> None:
    """Carga los ítems y géneros personalizados del JSON asignados al usuario semilla."""
    if db.scalar(select(func.count()).select_from(Item)):
        return
    usuario = _usuario_dueno_semilla(db, directorio_datos)
    if usuario is None:
        return

    datos = _leer_json(directorio_datos / "listas.json")

    # Géneros personalizados declarados explícitamente en el JSON.
    for genero in datos.get("generosPersonalizados", []):
        canonico = genero_canonico(str(genero))
        if canonico and normalizar_texto(canonico):
            _genero_semilla(db, usuario.id, canonico)

    for registro in datos.get("listas", []):
        lista = db.get(Lista, str(registro["id"]))
        if lista is None:
            continue
        for datos_item in registro.get("items", []):
            item_id = str(datos_item.get("id") or f"itm_{uuid4().hex}")
            fecha = parsear_fecha(datos_item.get("fechaActualizacion"))
            db.add(
                Item(
                    id=item_id,
                    usuario_id=usuario.id,
                    lista_id=lista.id,
                    nombre=str(datos_item.get("nombre", "")).strip(),
                    autor=str(datos_item.get("autor", "")).strip(),
                    genero_rel=_genero_semilla(db, usuario.id, datos_item.get("genero")),
                    capitulos=int(datos_item.get("capitulos", 0)),
                    sinopsis=datos_item.get("sinopsis") or None,
                    imagen=_imagen_inicial(item_id, datos_item.get("imagen")),
                    fecha_creacion=fecha,
                    fecha_actualizacion=fecha,
                )
            )


def sembrar_base_de_datos(db: Session, settings: Settings | None = None) -> None:
    """Carga las semillas JSON de /data (idempotente).

    - Catálogo de listas y géneros predefinidos: se crean si faltan.
    - Usuarios: solo si la tabla está vacía.
    - Ítems y géneros personalizados: solo si no hay ítems; se asignan al usuario semilla.
    """
    settings = settings or obtener_settings()
    _sembrar_usuarios(db, settings.directorio_datos)
    _sembrar_catalogo_listas(db, settings.directorio_datos)
    _sembrar_generos_predefinidos(db)
    _sembrar_items_y_generos_personalizados(db, settings.directorio_datos)
    db.commit()
