import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  borrarSesion,
  cargarSesion,
  cargarUsuarios,
  guardarSesion,
  guardarUsuarios,
} from "@/lib/storage";
import { normalizarTexto } from "@/lib/library";
import type { Sesion, Usuario } from "@/types";

const CLAVE_USUARIOS = ["usuarios"] as const;
const CLAVE_SESION = ["sesion"] as const;

export function useUsuarios() {
  return useQuery({
    queryKey: CLAVE_USUARIOS,
    queryFn: cargarUsuarios,
    staleTime: Infinity,
  });
}

export function useSesion() {
  return useQuery({
    queryKey: CLAVE_SESION,
    queryFn: cargarSesion,
    staleTime: Infinity,
  });
}

/** Usuario dueño de la sesión actual, o `null` si no hay sesión válida. */
export function useUsuarioActual(): {
  usuario: Usuario | null;
  cargando: boolean;
} {
  const usuariosQuery = useUsuarios();
  const sesionQuery = useSesion();

  const usuario = useMemo(() => {
    const sesion = sesionQuery.data;
    if (!sesion) return null;
    return usuariosQuery.data?.find((u) => u.id === sesion.usuarioId) ?? null;
  }, [sesionQuery.data, usuariosQuery.data]);

  return {
    usuario,
    cargando: usuariosQuery.isPending || sesionQuery.isPending,
  };
}

export function useIniciarSesion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      nombreUsuario,
      password,
    }: {
      nombreUsuario: string;
      password: string;
    }): Promise<Usuario> => {
      const usuarios = cargarUsuarios();
      const buscado = normalizarTexto(nombreUsuario);
      const usuario = usuarios.find(
        (u) => normalizarTexto(u.nombreUsuario) === buscado,
      );

      if (!usuario || usuario.password !== password) {
        throw new Error("Usuario o contraseña incorrectos. Vuelve a intentarlo.");
      }

      guardarSesion(usuario.id);
      return usuario;
    },
    onSuccess: (usuario) => {
      queryClient.setQueryData<Sesion | null>(CLAVE_SESION, {
        usuarioId: usuario.id,
      });
      void queryClient.invalidateQueries({ queryKey: CLAVE_USUARIOS });
    },
  });
}

export function useCerrarSesion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      borrarSesion();
    },
    onSuccess: () => {
      queryClient.setQueryData<Sesion | null>(CLAVE_SESION, null);
    },
  });
}

export interface DatosUsuarioEditado {
  nombreUsuario: string;
  password: string;
}

export function useActualizarUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      usuarioId,
      datos,
    }: {
      usuarioId: string;
      datos: DatosUsuarioEditado;
    }): Promise<Usuario> => {
      const usuarios = cargarUsuarios();
      const indice = usuarios.findIndex((u) => u.id === usuarioId);
      if (indice === -1) {
        throw new Error("No se encontró el usuario que quieres editar.");
      }

      const nombreUsuario = datos.nombreUsuario.trim();
      if (nombreUsuario.length === 0) {
        throw new Error("El nombre de usuario no puede estar vacío.");
      }
      if (datos.password.length === 0) {
        throw new Error("La contraseña no puede estar vacía.");
      }

      const nombreOcupado = usuarios.some(
        (u, i) =>
          i !== indice &&
          normalizarTexto(u.nombreUsuario) === normalizarTexto(nombreUsuario),
      );
      if (nombreOcupado) {
        throw new Error("Ese nombre de usuario ya está en uso.");
      }

      const actualizado: Usuario = {
        ...usuarios[indice],
        nombreUsuario,
        password: datos.password,
      };
      const siguientes = usuarios.map((u, i) => (i === indice ? actualizado : u));
      guardarUsuarios(siguientes);
      return actualizado;
    },
    onSuccess: (usuario) => {
      queryClient.setQueryData<Usuario[]>(CLAVE_USUARIOS, (anteriores) =>
        anteriores?.map((u) => (u.id === usuario.id ? usuario : u)) ?? [usuario],
      );
    },
  });
}
