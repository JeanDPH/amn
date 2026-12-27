import type { CampoFiltro, FiltrosBiblioteca, TipoLista } from "@/types";

export const STORAGE_KEYS = {
  usuarios: "amn:usuarios",
  sesion: "amn:sesion",
  biblioteca: "amn:biblioteca",
} as const;

export const GENEROS_PREDEFINIDOS = ["Isekai", "Gore", "Romance"] as const;
export const SIN_GENERO = "__sin_genero__";
export const OPCION_AGREGAR_GENERO = "__agregar_genero__";
export const AUTOR_TODOS = "__todos__";

export const CAMPOS_FILTRO: { valor: CampoFiltro; etiqueta: string }[] = [
  { valor: "nombre", etiqueta: "Nombre" },
  { valor: "autor", etiqueta: "Autor" },
  { valor: "capitulos", etiqueta: "Capítulos" },
  { valor: "genero", etiqueta: "Género" },
];

export const ETIQUETA_CAMPO: Record<CampoFiltro, string> = {
  nombre: "Nombre",
  autor: "Autor",
  capitulos: "Capítulos",
  genero: "Género",
};

export const INFO_LISTA: Record<
  TipoLista,
  { singular: string; plural: string; articulo: string; descripcion: string }
> = {
  anime: {
    singular: "anime",
    plural: "Animes",
    articulo: "el",
    descripcion: "Series y películas que estás viendo o quieres ver.",
  },
  manga: {
    singular: "manga",
    plural: "Mangas",
    articulo: "el",
    descripcion: "Historias que estás leyendo o tienes pendientes.",
  },
  novela: {
    singular: "novela",
    plural: "Novelas",
    articulo: "la",
    descripcion: "Libros y novelas que quieres leer o estás leyendo.",
  },
};

export function crearFiltrosPorDefecto(): FiltrosBiblioteca {
  return {
    campos: ["nombre"],
    autor: AUTOR_TODOS,
    genero: "",
    capitulosModo: "mayor",
    capitulosValor: "",
    capitulosMin: "",
    capitulosMax: "",
    ordenCampo: "nombre",
    ordenDireccion: "asc",
    vista: "cuadricula",
  };
}
