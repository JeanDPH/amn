from app.schemas import BibliotecaOut

COLUMNAS_CSV = (
    "Lista",
    "Nombre",
    "Autor",
    "Género",
    "Capítulos",
    "Sinopsis",
    "Fecha de actualización",
    "Imagen",
)


def escapar_csv(valor: object) -> str:
    """Escapa un valor según RFC 4180 (comillas dobles, comas y saltos de línea)."""
    texto = "" if valor is None else str(valor)
    if any(caracter in texto for caracter in (",", '"', "\r", "\n")):
        return '"' + texto.replace('"', '""') + '"'
    return texto


def generar_csv(biblioteca: BibliotecaOut) -> str:
    """Genera el CSV (sin BOM) con las mismas columnas que exporta el frontend."""
    from app.domain import fecha_iso_utc

    filas = [",".join(COLUMNAS_CSV)]
    for lista in biblioteca.listas:
        for item in lista.items:
            fila = [
                lista.nombre,
                item.nombre,
                item.autor,
                item.genero or "",
                item.capitulos,
                item.sinopsis or "",
                fecha_iso_utc(item.fecha_actualizacion),
                "Sí" if item.imagen else "No",
            ]
            filas.append(",".join(escapar_csv(valor) for valor in fila))
    return "\r\n".join(filas) + "\r\n"
