export type TipoLista = "anime" | "manga" | "novela";

export interface Item {
  id: string;
  nombre: string;
  autor: string;
  /** `null` significa "Nulo" (sin género). */
  genero: string | null;
  capitulos: number;
  sinopsis: string | null;
  /** Imagen optimizada en formato data URL, o `null` si no tiene imagen. */
  imagen: string | null;
  /** Fecha ISO 8601. Se actualiza al crear el item o al cambiar sus capítulos. */
  fechaActualizacion: string;
}

export interface Lista {
  id: "animes" | "mangas" | "novelas" | string;
  nombre: string;
  tipo: TipoLista;
  items: Item[];
}

export interface Biblioteca {
  listas: Lista[];
  generosPersonalizados: string[];
}

export interface Usuario {
  id: string;
  nombreUsuario: string;
  password: string;
  fechaCreacion: string;
}

export interface Sesion {
  usuarioId: string;
}

export interface ItemInput {
  nombre: string;
  autor: string;
  genero: string | null;
  capitulos: number;
  sinopsis: string | null;
  imagen: string | null;
}

export type Vista =
  | { tipo: "bienvenida" }
  | { tipo: "lista"; listaId: string }
  | { tipo: "usuario" }
  | { tipo: "datos" };

export type CampoFiltro = "nombre" | "autor" | "capitulos" | "genero";
export type DireccionOrden = "asc" | "desc";
export type ModoVista = "cuadricula" | "lista";
export type ModoCapitulos = "mayor" | "menor" | "rango";

export interface FiltrosBiblioteca {
  /** Siempre hay al menos un campo seleccionado. El orden es el orden de la interfaz. */
  campos: CampoFiltro[];
  autor: string;
  genero: string;
  capitulosModo: ModoCapitulos;
  capitulosValor: string;
  capitulosMin: string;
  capitulosMax: string;
  ordenCampo: CampoFiltro;
  ordenDireccion: DireccionOrden;
  vista: ModoVista;
}
