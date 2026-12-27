import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  agregarItem,
  editarItem,
  eliminarItem,
  type ResultadoItem,
} from "@/lib/library";
import { cargarBiblioteca, guardarBiblioteca } from "@/lib/storage";
import type { Biblioteca, Item, ItemInput } from "@/types";

const CLAVE_BIBLIOTECA = ["biblioteca"] as const;

export function useBiblioteca() {
  return useQuery({
    queryKey: CLAVE_BIBLIOTECA,
    queryFn: cargarBiblioteca,
    staleTime: Infinity,
  });
}

interface GuardarItemVariables {
  listaId?: string;
  itemId?: string;
  datos: ItemInput;
  nuevoGenero?: string | null;
}

export function useAgregarItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      listaId,
      datos,
      nuevoGenero,
    }: GuardarItemVariables): Promise<ResultadoItem> => {
      if (!listaId) throw new Error("No se indicó la lista donde guardar el elemento.");
      const actual = cargarBiblioteca();
      const resultado = agregarItem(actual, listaId, datos, nuevoGenero);
      guardarBiblioteca(resultado.biblioteca);
      return { biblioteca: resultado.biblioteca, item: resultado.item };
    },
    onSuccess: (resultado) => {
      queryClient.setQueryData<Biblioteca>(CLAVE_BIBLIOTECA, resultado.biblioteca);
    },
  });
}

export function useEditarItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemId,
      datos,
      nuevoGenero,
    }: GuardarItemVariables): Promise<ResultadoItem> => {
      if (!itemId) throw new Error("No se indicó el elemento que se va a editar.");
      const actual = cargarBiblioteca();
      const resultado = editarItem(actual, itemId, datos, nuevoGenero);
      guardarBiblioteca(resultado.biblioteca);
      return resultado;
    },
    onSuccess: (resultado) => {
      queryClient.setQueryData<Biblioteca>(CLAVE_BIBLIOTECA, resultado.biblioteca);
    },
  });
}

export function useEliminarItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string): Promise<Biblioteca> => {
      const actual = cargarBiblioteca();
      const siguiente = eliminarItem(actual, itemId);
      guardarBiblioteca(siguiente);
      return siguiente;
    },
    onSuccess: (biblioteca) => {
      queryClient.setQueryData<Biblioteca>(CLAVE_BIBLIOTECA, biblioteca);
    },
  });
}

export function useItemPorId(itemId: string | null | undefined): Item | null {
  const { data } = useBiblioteca();
  if (!itemId || !data) return null;
  for (const lista of data.listas) {
    const encontrado = lista.items.find((item) => item.id === itemId);
    if (encontrado) return encontrado;
  }
  return null;
}
