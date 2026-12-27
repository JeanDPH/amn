import { BIBLIOTECA_SEED, USUARIOS_SEED, clonar } from "@/data/seed";
import { STORAGE_KEYS } from "@/lib/constants";
import type { Biblioteca, Item, Lista, Sesion, Usuario } from "@/types";

/**
 * Capa de acceso a localStorage.
 * Todo lo que se guarda aquí son datos "planos" (JSON), fáciles de migrar
 * más adelante a los endpoints de FastAPI.
 */

function leerJson<T>(clave: string): T | null {
  try {
    const texto = window.localStorage.getItem(clave);
    return texto ? (JSON.parse(texto) as T) : null;
  } catch {
    return null;
  }
}

function escribirJson(clave: string, valor: unknown): void {
  // Si localStorage está lleno, setItem lanza QuotaExceededError.
  // Dejamos que el error suba para poder avisar al usuario.
  window.localStorage.setItem(clave, JSON.stringify(valor));
}

/* ----------------------------- Usuarios ----------------------------- */

function esUsuarioValido(valor: unknown): valor is Usuario {
  if (!valor || typeof valor !== "object") return false;
  const u = valor as Partial<Usuario>;
  return (
    typeof u.id === "string" &&
    typeof u.nombreUsuario === "string" &&
    u.nombreUsuario.trim().length > 0 &&
    typeof u.password === "string" &&
    u.password.length > 0
  );
}

export function cargarUsuarios(): Usuario[] {
  const guardados = leerJson<Usuario[]>(STORAGE_KEYS.usuarios);
  if (Array.isArray(guardados) && guardados.length > 0 && guardados.every(esUsuarioValido)) {
    return guardados;
  }

  const semilla = clonar(USUARIOS_SEED);
  try {
    escribirJson(STORAGE_KEYS.usuarios, semilla);
  } catch {
    // Sin localStorage la app sigue funcionando en memoria durante esta sesión.
  }
  return semilla;
}

export function guardarUsuarios(usuarios: Usuario[]): void {
  escribirJson(STORAGE_KEYS.usuarios, usuarios);
}

/* ------------------------------ Sesión ------------------------------ */

export function cargarSesion(): Sesion | null {
  const sesion = leerJson<Sesion>(STORAGE_KEYS.sesion);
  if (sesion && typeof sesion.usuarioId === "string") return sesion;
  return null;
}

export function guardarSesion(usuarioId: string): void {
  escribirJson(STORAGE_KEYS.sesion, { usuarioId } satisfies Sesion);
}

export function borrarSesion(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.sesion);
  } catch {
    // Nada que hacer: la sesión en memoria se limpia igualmente.
  }
}

/* ----------------------------- Biblioteca --------------------------- */

function esItemValido(valor: unknown): valor is Item {
  if (!valor || typeof valor !== "object") return false;
  const item = valor as Partial<Item>;
  return (
    typeof item.id === "string" &&
    typeof item.nombre === "string" &&
    typeof item.autor === "string" &&
    typeof item.capitulos === "number" &&
    Number.isFinite(item.capitulos) &&
    typeof item.fechaActualizacion === "string" &&
    (item.genero === null || typeof item.genero === "string") &&
    (item.sinopsis === null || typeof item.sinopsis === "string") &&
    (item.imagen === null || typeof item.imagen === "string")
  );
}

function normalizarBiblioteca(valor: unknown): Biblioteca | null {
  if (!valor || typeof valor !== "object") return null;
  const bruto = valor as { listas?: unknown; generosPersonalizados?: unknown };
  if (!Array.isArray(bruto.listas)) return null;

  const listasSemilla = BIBLIOTECA_SEED.listas;
  const listas: Lista[] = listasSemilla.map((listaBase) => {
    const encontrada = (bruto.listas as Partial<Lista>[]).find(
      (lista) => lista && lista.id === listaBase.id,
    );
    const items = Array.isArray(encontrada?.items)
      ? encontrada.items.filter(esItemValido)
      : [];
    return { ...listaBase, items };
  });

  const generos = Array.isArray(bruto.generosPersonalizados)
    ? bruto.generosPersonalizados.filter(
        (genero): genero is string => typeof genero === "string" && genero.trim().length > 0,
      )
    : [];

  return { listas, generosPersonalizados: generos };
}

export function cargarBiblioteca(): Biblioteca {
  const guardada = leerJson<Biblioteca>(STORAGE_KEYS.biblioteca);
  const normalizada = normalizarBiblioteca(guardada);

  if (normalizada) {
    // Rellenamos listas que falten (por ejemplo, si en el futuro se añade una nueva).
    try {
      escribirJson(STORAGE_KEYS.biblioteca, normalizada);
    } catch {
      // Sin espacio: seguimos usando la copia en memoria.
    }
    return normalizada;
  }

  const semilla = clonar(BIBLIOTECA_SEED);
  try {
    escribirJson(STORAGE_KEYS.biblioteca, semilla);
  } catch {
    // Seguimos en memoria.
  }
  return semilla;
}

export function guardarBiblioteca(biblioteca: Biblioteca): void {
  escribirJson(STORAGE_KEYS.biblioteca, biblioteca);
}
