import {
  AUTOR_TODOS,
  CAMPOS_FILTRO,
  GENEROS_PREDEFINIDOS,
  SIN_GENERO,
} from "@/lib/constants";
import type {
  Biblioteca,
  CampoFiltro,
  FiltrosBiblioteca,
  Item,
  ItemInput,
} from "@/types";

/* ----------------------------- Utilidades ---------------------------- */

/** Quita tildes, pasa a minúsculas y elimina espacios de los extremos. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

/** Primera letra (Unicode) del nombre, en mayúscula y sin símbolos. */
export function obtenerInicial(nombre: string): string {
  const letra = nombre.match(/\p{L}/u)?.[0];
  return letra ? letra.toLocaleUpperCase("es") : "?";
}

export function crearId(prefijo: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefijo}_${crypto.randomUUID()}`;
  }
  return `${prefijo}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function tieneLetras(texto: string): boolean {
  return /\p{L}/u.test(texto);
}

export function soloLetras(texto: string): string {
  return texto.replace(/[^\p{L}]/gu, "");
}

/** Ordena los campos según el orden fijo de la interfaz. */
export function ordenarCampos(campos: CampoFiltro[]): CampoFiltro[] {
  return CAMPOS_FILTRO.map((campo) => campo.valor).filter((campo) =>
    campos.includes(campo),
  );
}

/* ------------------------------- Géneros ----------------------------- */

export function esGeneroPredefinido(genero: string): boolean {
  return GENEROS_PREDEFINIDOS.some(
    (predefinido) => normalizarTexto(predefinido) === normalizarTexto(genero),
  );
}

/** Devuelve el nombre canónico: "isekai" -> "Isekai", "GORE" -> "Gore". */
export function generoCanonico(genero: string): string {
  const predefinido = GENEROS_PREDEFINIDOS.find(
    (valor) => normalizarTexto(valor) === normalizarTexto(genero),
  );
  if (predefinido) return predefinido;
  return genero.trim();
}

/** Lista única de géneros: predefinidos + personalizados + los usados en items. */
export function obtenerGenerosDisponibles(
  items: Item[],
  personalizados: string[],
): string[] {
  const mapa = new Map<string, string>();
  const agregar = (genero: string | null) => {
    if (!genero) return;
    const clave = normalizarTexto(genero);
    if (!mapa.has(clave)) mapa.set(clave, generoCanonico(genero));
  };

  GENEROS_PREDEFINIDOS.forEach(agregar);
  personalizados.forEach(agregar);
  items.forEach((item) => agregar(item.genero));

  return [...mapa.values()].sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base" }),
  );
}

export function obtenerAutoresDisponibles(items: Item[]): string[] {
  const mapa = new Map<string, string>();
  items.forEach((item) => {
    const clave = normalizarTexto(item.autor);
    if (!mapa.has(clave)) mapa.set(clave, item.autor.trim());
  });
  return [...mapa.values()].sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base" }),
  );
}

/* --------------------------- Mutaciones puras ------------------------ */

export interface ResultadoItem {
  biblioteca: Biblioteca;
  item: Item;
}

function registrarGenero(
  personalizados: string[],
  nuevoGenero: string | null | undefined,
): { generos: string[]; genero: string | null } {
  if (!nuevoGenero) return { generos: personalizados, genero: null };

  const canonico = generoCanonico(nuevoGenero);
  if (esGeneroPredefinido(canonico)) {
    return { generos: personalizados, genero: canonico };
  }

  const existente = personalizados.find(
    (genero) => normalizarTexto(genero) === normalizarTexto(canonico),
  );
  if (existente) return { generos: personalizados, genero: existente };

  return { generos: [...personalizados, canonico], genero: canonico };
}

export function agregarItem(
  biblioteca: Biblioteca,
  listaId: string,
  datos: ItemInput,
  nuevoGenero?: string | null,
  ahora: string = new Date().toISOString(),
): ResultadoItem & { listaId: string } {
  const { generos, genero } = registrarGenero(
    biblioteca.generosPersonalizados,
    nuevoGenero,
  );

  const item: Item = {
    id: crearId("itm"),
    nombre: datos.nombre.trim(),
    autor: datos.autor.trim(),
    genero: genero ?? (datos.genero ? generoCanonico(datos.genero) : null),
    capitulos: datos.capitulos,
    sinopsis: datos.sinopsis?.trim() ? datos.sinopsis.trim() : null,
    imagen: datos.imagen,
    fechaActualizacion: ahora,
  };

  const listas = biblioteca.listas.map((lista) =>
    lista.id === listaId ? { ...lista, items: [item, ...lista.items] } : lista,
  );

  return {
    biblioteca: { listas, generosPersonalizados: generos },
    item,
    listaId,
  };
}

export function editarItem(
  biblioteca: Biblioteca,
  itemId: string,
  datos: ItemInput,
  nuevoGenero?: string | null,
  ahora: string = new Date().toISOString(),
): ResultadoItem {
  const { generos, genero } = registrarGenero(
    biblioteca.generosPersonalizados,
    nuevoGenero,
  );

  let itemEditado: Item | null = null;

  const listas = biblioteca.listas.map((lista) => {
    if (!lista.items.some((item) => item.id === itemId)) return lista;

    return {
      ...lista,
      items: lista.items.map((item) => {
        if (item.id !== itemId) return item;

        const capitulosCambiaron = datos.capitulos !== item.capitulos;
        itemEditado = {
          ...item,
          nombre: datos.nombre.trim(),
          autor: datos.autor.trim(),
          genero: genero ?? (datos.genero ? generoCanonico(datos.genero) : null),
          capitulos: datos.capitulos,
          sinopsis: datos.sinopsis?.trim() ? datos.sinopsis.trim() : null,
          imagen: datos.imagen,
          // La fecha solo cambia si se editó la etiqueta "Capítulos".
          fechaActualizacion: capitulosCambiaron ? ahora : item.fechaActualizacion,
        };
        return itemEditado;
      }),
    };
  });

  if (!itemEditado) {
    throw new Error("El elemento que intentas editar ya no existe.");
  }

  return {
    biblioteca: { listas, generosPersonalizados: generos },
    item: itemEditado,
  };
}

export function eliminarItem(biblioteca: Biblioteca, itemId: string): Biblioteca {
  return {
    ...biblioteca,
    listas: biblioteca.listas.map((lista) => ({
      ...lista,
      items: lista.items.filter((item) => item.id !== itemId),
    })),
  };
}

/* -------------------------- Búsqueda y orden ------------------------- */

export function camposDeTexto(campos: CampoFiltro[]): CampoFiltro[] {
  return campos.filter((campo) => campo === "nombre" || campo === "autor");
}

export function campoDeOrdenEfectivo(filtros: FiltrosBiblioteca): CampoFiltro {
  if (filtros.campos.includes(filtros.ordenCampo)) return filtros.ordenCampo;
  return filtros.campos[0] ?? "nombre";
}

function numero(valor: string): number | null {
  if (valor.trim() === "") return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

function cumpleCapitulos(item: Item, filtros: FiltrosBiblioteca): boolean {
  switch (filtros.capitulosModo) {
    case "mayor": {
      const valor = numero(filtros.capitulosValor);
      return valor === null || item.capitulos > valor;
    }
    case "menor": {
      const valor = numero(filtros.capitulosValor);
      return valor === null || item.capitulos < valor;
    }
    case "rango": {
      const minimo = numero(filtros.capitulosMin);
      const maximo = numero(filtros.capitulosMax);
      if (minimo !== null && item.capitulos < minimo) return false;
      if (maximo !== null && item.capitulos > maximo) return false;
      return true;
    }
  }
}

function compararTextos(a: string, b: string): number {
  return a.localeCompare(b, "es", { sensitivity: "base", numeric: true });
}

function compararItems(
  a: Item,
  b: Item,
  campo: CampoFiltro,
  direccion: FiltrosBiblioteca["ordenDireccion"],
): number {
  const factor = direccion === "asc" ? 1 : -1;
  let resultado = 0;

  if (campo === "capitulos") {
    resultado = (a.capitulos - b.capitulos) * factor;
  } else if (campo === "genero") {
    // "Sin género" siempre queda al final, sin importar la dirección.
    if (a.genero === null && b.genero === null) resultado = 0;
    else if (a.genero === null) return 1;
    else if (b.genero === null) return -1;
    else resultado = compararTextos(a.genero, b.genero) * factor;
  } else {
    resultado = compararTextos(a[campo], b[campo]) * factor;
  }

  // Desempate estable y siempre alfabético por nombre.
  if (resultado === 0 && campo !== "nombre") {
    return compararTextos(a.nombre, b.nombre);
  }
  return resultado;
}

/**
 * Aplica la búsqueda de texto, los filtros adicionales y el orden.
 * - La búsqueda solo mira Nombre y/o Autor, según los campos activos.
 * - Autor, Género y Capítulos filtran cuando sus campos están activos.
 * - El orden usa el campo elegido (o el primero activo por defecto).
 */
export function filtrarYOrdenarItems(
  items: Item[],
  filtros: FiltrosBiblioteca,
  consulta: string,
): Item[] {
  const campos = filtros.campos.length > 0 ? filtros.campos : (["nombre"] as CampoFiltro[]);
  const camposTexto = camposDeTexto(campos);
  const texto = normalizarTexto(consulta);

  const filtrados = items.filter((item) => {
    // 1) Búsqueda por texto (nombre y/o autor).
    if (texto !== "" && camposTexto.length > 0) {
      const coincide = camposTexto.some((campo) => {
        const valor = campo === "nombre" ? item.nombre : item.autor;
        return normalizarTexto(valor).includes(texto);
      });
      if (!coincide) return false;
    }

    // 2) Filtro adicional por autor.
    if (
      campos.includes("autor") &&
      filtros.autor !== AUTOR_TODOS &&
      normalizarTexto(item.autor) !== normalizarTexto(filtros.autor)
    ) {
      return false;
    }

    // 3) Filtro adicional por género.
    if (campos.includes("genero") && filtros.genero !== "") {
      if (filtros.genero === SIN_GENERO) {
        if (item.genero !== null) return false;
      } else if (normalizarTexto(item.genero ?? "") !== normalizarTexto(filtros.genero)) {
        return false;
      }
    }

    // 4) Filtro adicional por capítulos.
    if (campos.includes("capitulos") && !cumpleCapitulos(item, filtros)) {
      return false;
    }

    return true;
  });

  const campoOrden = campos.includes(filtros.ordenCampo)
    ? filtros.ordenCampo
    : (campos[0] ?? "nombre");

  return [...filtrados].sort((a, b) =>
    compararItems(a, b, campoOrden, filtros.ordenDireccion),
  );
}

/** ¿Hay algo distinto a la configuración inicial? Sirve para el botón "Limpiar". */
export function filtrosModificados(
  filtros: FiltrosBiblioteca,
  consulta: string,
): boolean {
  const base = crearFiltrosBase();
  return (
    consulta.trim() !== "" ||
    JSON.stringify({ ...filtros, ordenCampo: base.ordenCampo }) !==
      JSON.stringify({ ...base, ordenCampo: base.ordenCampo })
  );
}

function crearFiltrosBase(): FiltrosBiblioteca {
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
