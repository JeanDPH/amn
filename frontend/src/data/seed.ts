import listasJson from "../../../data/listas.json";
import usuariosJson from "../../../data/usuarios.json";
import type { Biblioteca, Usuario } from "@/types";

/**
 * Los JSON de /data son la fuente inicial de datos.
 * El frontend los copia a localStorage la primera vez que se abre la app.
 */
export const USUARIOS_SEED = usuariosJson.usuarios as Usuario[];
export const BIBLIOTECA_SEED = listasJson as unknown as Biblioteca;

export function clonar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}
