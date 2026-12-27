import type { Biblioteca, Item } from "@/types";

const COLUMNAS = [
  "Lista",
  "Nombre",
  "Autor",
  "Género",
  "Capítulos",
  "Sinopsis",
  "Fecha de actualización",
  "Imagen",
] as const;

/** Escapa un valor según RFC 4180 (comillas dobles, comas y saltos de línea). */
function escaparCsv(valor: string | number | null | undefined): string {
  const texto = valor === null || valor === undefined ? "" : String(valor);
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function filaCsv(item: Item, nombreLista: string): string {
  return [
    nombreLista,
    item.nombre,
    item.autor,
    item.genero ?? "",
    item.capitulos,
    item.sinopsis ?? "",
    item.fechaActualizacion,
    item.imagen ? "Sí" : "No",
  ]
    .map(escaparCsv)
    .join(",");
}

/**
 * Genera un CSV con todas las listas y sus items.
 * Incluye BOM UTF-8 para que Excel reconozca bien las tildes y la ñ.
 */
export function generarCsvBiblioteca(biblioteca: Biblioteca): string {
  const filas: string[] = [COLUMNAS.join(",")];

  for (const lista of biblioteca.listas) {
    for (const item of lista.items) {
      filas.push(filaCsv(item, lista.nombre));
    }
  }

  return `\uFEFF${filas.join("\r\n")}\r\n`;
}

export function descargarArchivo(
  nombreArchivo: string,
  contenido: string,
  tipoMime = "text/csv;charset=utf-8",
): void {
  const blob = new Blob([contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}

export function nombreArchivoCsv(fecha = new Date()): string {
  const yyyy = fecha.getFullYear();
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  const dd = String(fecha.getDate()).padStart(2, "0");
  return `amn-datos-${yyyy}-${mm}-${dd}.csv`;
}
