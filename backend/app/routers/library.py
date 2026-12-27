from datetime import datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, File, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import obtener_settings
from app.csv_export import generar_csv
from app.deps import SesionBD, UsuarioActual
from app.domain import resolver_genero
from app.errors import ErrorNoEncontrado, ErrorValidacion
from app.images import (
    TIPOS_PERMITIDOS,
    eliminar_imagen_guardada,
    guardar_imagen,
    nombre_archivo_imagen,
    procesar_imagen,
)
from app.models import Genero, Item, Lista, ahora_utc
from app.schemas import (
    BibliotecaOut,
    ItemActualizar,
    ItemCrear,
    ItemOut,
    ListaOut,
)

router = APIRouter(prefix="/api", tags=["Biblioteca"])


def _obtener_lista(db: Session, lista_id: str) -> Lista:
    lista = db.get(Lista, lista_id)
    if lista is None:
        raise ErrorNoEncontrado("La lista indicada no existe.")
    return lista


def _obtener_item(
    db: Session,
    item_id: str,
    usuario_id: str,
    mensaje: str = "El elemento indicado no existe.",
) -> Item:
    item = db.scalar(select(Item).where(Item.id == item_id, Item.usuario_id == usuario_id))
    if item is None:
        raise ErrorNoEncontrado(mensaje)
    return item


def _items_del_usuario(db: Session, usuario_id: str, lista_id: str | None = None) -> list[Item]:
    consulta = select(Item).where(Item.usuario_id == usuario_id)
    if lista_id is not None:
        consulta = consulta.where(Item.lista_id == lista_id)
    consulta = consulta.order_by(Item.fecha_creacion.desc(), Item.id.desc())
    return list(db.scalars(consulta).all())


def construir_biblioteca(db: Session, usuario_id: str) -> BibliotecaOut:
    """Arma la misma estructura que `Biblioteca` en el frontend y en /data,
    con las listas y los ítems del usuario indicado."""
    listas = db.scalars(select(Lista).order_by(Lista.orden, Lista.id)).all()
    items = _items_del_usuario(db, usuario_id)
    items_por_lista: dict[str, list[ItemOut]] = {}
    for item in items:
        items_por_lista.setdefault(item.lista_id, []).append(ItemOut.model_validate(item))

    generos = db.scalars(
        select(Genero.nombre)
        .where(Genero.usuario_id == usuario_id, Genero.es_predefinido.is_(False))
        .order_by(Genero.id)
    ).all()
    return BibliotecaOut(
        listas=[
            ListaOut(
                id=lista.id,
                nombre=lista.nombre,
                tipo=lista.tipo,
                items=items_por_lista.get(lista.id, []),
            )
            for lista in listas
        ],
        generos_personalizados=list(generos),
    )


@router.get(
    "/biblioteca",
    response_model=BibliotecaOut,
    summary="Todas las listas del usuario con sus elementos y sus géneros personalizados",
)
def obtener_biblioteca(usuario: UsuarioActual, db: SesionBD) -> BibliotecaOut:
    return construir_biblioteca(db, usuario.id)


@router.get(
    "/listas/{lista_id}",
    response_model=ListaOut,
    summary="Una lista con los elementos del usuario",
)
def obtener_lista(lista_id: str, usuario: UsuarioActual, db: SesionBD) -> ListaOut:
    lista = _obtener_lista(db, lista_id)
    return ListaOut(
        id=lista.id,
        nombre=lista.nombre,
        tipo=lista.tipo,
        items=[
            ItemOut.model_validate(item)
            for item in _items_del_usuario(db, usuario.id, lista_id=lista.id)
        ],
    )


@router.post(
    "/listas/{lista_id}/items",
    response_model=ItemOut,
    status_code=status.HTTP_201_CREATED,
    summary="Agregar un elemento a una lista del usuario",
)
def crear_item(lista_id: str, datos: ItemCrear, usuario: UsuarioActual, db: SesionBD) -> Item:
    lista = _obtener_lista(db, lista_id)
    ahora = ahora_utc()
    item = Item(
        id=f"itm_{uuid4().hex}",
        usuario_id=usuario.id,
        lista_id=lista.id,
        nombre=datos.nombre,
        autor=datos.autor,
        genero_rel=resolver_genero(db, usuario.id, datos.genero),
        capitulos=datos.capitulos,
        sinopsis=datos.sinopsis,
        imagen=None,
        fecha_creacion=ahora,
        fecha_actualizacion=ahora,
    )
    db.add(item)
    db.commit()
    return item


@router.get(
    "/items/{item_id}",
    response_model=ItemOut,
    summary="Consultar un elemento del usuario",
)
def obtener_item(item_id: str, usuario: UsuarioActual, db: SesionBD) -> Item:
    return _obtener_item(db, item_id, usuario.id)


@router.patch(
    "/items/{item_id}",
    response_model=ItemOut,
    summary="Editar un elemento (solo cambia la fecha si cambian los capítulos)",
)
def actualizar_item(
    item_id: str, datos: ItemActualizar, usuario: UsuarioActual, db: SesionBD
) -> Item:
    item = _obtener_item(db, item_id, usuario.id, "El elemento que intentas editar ya no existe.")
    campos = datos.model_fields_set

    if "nombre" in campos and datos.nombre is not None:
        item.nombre = datos.nombre
    if "autor" in campos and datos.autor is not None:
        item.autor = datos.autor
    if "genero" in campos:
        item.genero_rel = resolver_genero(db, usuario.id, datos.genero)
    if "sinopsis" in campos:
        item.sinopsis = datos.sinopsis
    if "capitulos" in campos and datos.capitulos is not None:
        item.capitulos = datos.capitulos
    # `fecha_actualizacion` la decide el trigger de la base de datos: solo cambia si
    # cambian los capítulos. Tras el commit se refresca para devolver el valor real.
    db.commit()
    db.refresh(item)
    return item


@router.delete(
    "/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar un elemento del usuario y su imagen si tiene una",
)
def eliminar_item(item_id: str, usuario: UsuarioActual, db: SesionBD) -> Response:
    item = _obtener_item(db, item_id, usuario.id)
    ruta_imagen = item.imagen
    db.delete(item)
    db.commit()
    eliminar_imagen_guardada(ruta_imagen)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/items/{item_id}/imagen",
    response_model=ItemOut,
    summary="Subir o reemplazar la imagen de un elemento del usuario",
)
async def subir_imagen(
    item_id: str,
    usuario: UsuarioActual,
    db: SesionBD,
    archivo: Annotated[UploadFile, File(description="JPG, PNG, WEBP, GIF o AVIF (máx. 8 MB).")],
) -> Item:
    item = _obtener_item(db, item_id, usuario.id)
    settings = obtener_settings()

    if archivo.content_type not in TIPOS_PERMITIDOS:
        raise ErrorValidacion("Formato no válido. Usa JPG, PNG, WEBP, GIF o AVIF.")

    limite = settings.tamano_maximo_imagen
    datos = await archivo.read(limite + 1)
    await archivo.close()
    if len(datos) > limite:
        megas = limite // (1024 * 1024)
        raise ErrorValidacion(f"La imagen pesa demasiado. El máximo es {megas} MB.")
    if not datos:
        raise ErrorValidacion("El archivo está vacío.")

    # Pillow valida que sea una imagen real, recorta a 3:4 y guarda un JPEG 420×560.
    jpeg = procesar_imagen(datos)
    ruta_anterior = item.imagen
    ruta_nueva = guardar_imagen(jpeg, nombre_archivo_imagen(item.id))
    item.imagen = ruta_nueva
    try:
        db.commit()
    except Exception:
        eliminar_imagen_guardada(ruta_nueva)
        raise
    eliminar_imagen_guardada(ruta_anterior)
    db.refresh(item)
    return item


@router.delete(
    "/items/{item_id}/imagen",
    response_model=ItemOut,
    summary="Quitar la imagen de un elemento del usuario",
)
def quitar_imagen(item_id: str, usuario: UsuarioActual, db: SesionBD) -> Item:
    item = _obtener_item(db, item_id, usuario.id)
    ruta_anterior = item.imagen
    item.imagen = None
    db.commit()
    eliminar_imagen_guardada(ruta_anterior)
    db.refresh(item)
    return item


@router.get(
    "/export/csv",
    summary="Exportar las listas y elementos del usuario a CSV",
    responses={200: {"content": {"text/csv": {}}}},
)
def exportar_csv(usuario: UsuarioActual, db: SesionBD) -> Response:
    biblioteca = construir_biblioteca(db, usuario.id)
    # BOM UTF-8 para que Excel reconozca tildes y ñ, igual que en el frontend.
    contenido = "\ufeff" + generar_csv(biblioteca)
    nombre = f"amn-datos-{datetime.now().strftime('%Y-%m-%d')}.csv"
    return Response(
        content=contenido.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{nombre}"'},
    )
