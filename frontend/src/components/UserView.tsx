import {
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LogOut,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useActualizarUsuario,
  useCerrarSesion,
  type DatosUsuarioEditado,
} from "@/hooks/useAuth";
import { obtenerInicial } from "@/lib/library";
import { cn } from "@/lib/utils";
import type { Usuario } from "@/types";

interface UserViewProps {
  usuario: Usuario;
}

interface ErroresCuenta {
  nombreUsuario?: string;
  password?: string;
}

export function UserView({ usuario }: UserViewProps) {
  const actualizarUsuario = useActualizarUsuario();
  const cerrarSesion = useCerrarSesion();

  const [nombreUsuario, setNombreUsuario] = useState(usuario.nombreUsuario);
  const [password, setPassword] = useState(usuario.password);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [errores, setErrores] = useState<ErroresCuenta>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  const hayCambios =
    nombreUsuario.trim() !== usuario.nombreUsuario || password !== usuario.password;

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (actualizarUsuario.isPending) return;

    const nuevosErrores: ErroresCuenta = {};
    if (nombreUsuario.trim() === "") {
      nuevosErrores.nombreUsuario = "El nombre de usuario no puede estar vacío.";
    }
    if (password.length === 0) {
      nuevosErrores.password = "La contraseña no puede estar vacía.";
    }

    setErrores(nuevosErrores);
    setErrorGeneral(null);
    if (Object.keys(nuevosErrores).length > 0) return;

    const datos: DatosUsuarioEditado = {
      nombreUsuario: nombreUsuario.trim(),
      password,
    };

    actualizarUsuario.mutate(
      { usuarioId: usuario.id, datos },
      {
        onSuccess: (actualizado) => {
          setNombreUsuario(actualizado.nombreUsuario);
          setPassword(actualizado.password);
          setErrores({});
          setErrorGeneral(null);
          toast.success("Usuario actualizado", {
            description: "Tus nuevos datos de acceso ya están guardados.",
          });
        },
        onError: (error) => {
          const mensaje =
            error instanceof Error ? error.message : "No se pudieron guardar los cambios.";
          setErrorGeneral(mensaje);
          toast.error("No se pudo actualizar el usuario", { description: mensaje });
        },
      },
    );
  }

  function manejarCerrarSesion() {
    if (cerrarSesion.isPending) return;
    cerrarSesion.mutate(undefined, {
      onSuccess: () => {
        toast.success("Sesión cerrada", {
          description: "Vuelve cuando quieras para seguir con tu biblioteca.",
        });
      },
      onError: () => {
        toast.error("No se pudo cerrar la sesión");
      },
    });
  }

  const inicial = obtenerInicial(usuario.nombreUsuario);

  return (
    <section aria-labelledby="titulo-usuario" className="pb-8">
      <header className="amn-rise">
        <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.2em] text-coral uppercase">
          <span className="h-px w-6 bg-coral" />
          Ajustes · Cuenta
        </p>
        <h1
          id="titulo-usuario"
          className="font-display mt-3 text-[3.2rem] leading-[0.9] tracking-[-0.02em] text-ink sm:text-[3.9rem]"
        >
          Usuario<span className="text-coral">.</span>
        </h1>
        <p className="mt-3 max-w-[500px] text-sm leading-relaxed text-muted-foreground">
          Edita tu nombre de usuario y tu contraseña. Los cambios se guardan en este
          navegador y se usan la próxima vez que inicies sesión.
        </p>
      </header>

      <div className="amn-rise mt-8 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6" style={{ animationDelay: "80ms" }}>
        {/* Tarjeta de perfil */}
        <aside className="relative flex flex-col overflow-hidden rounded-[28px] bg-ink p-6 text-[#fffaf3] shadow-[0_30px_60px_-36px_rgba(24,22,20,0.8)] sm:p-7">
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              backgroundImage:
                "radial-gradient(75% 60% at 100% 0%, rgba(230,92,54,0.3) 0%, transparent 68%), radial-gradient(60% 50% at 0% 100%, rgba(142,164,138,0.18) 0%, transparent 70%)",
            }}
            aria-hidden="true"
          />
          <div className="relative z-10">
            <p className="text-[10px] font-bold tracking-[0.22em] text-[#fffaf3]/45 uppercase">
              Tu perfil
            </p>
            <span
              className="mt-6 grid size-[76px] place-items-center rounded-[24px] bg-[#fffaf3] font-display text-[2.6rem] leading-none text-ink italic shadow-[0_18px_30px_-18px_rgba(0,0,0,0.9)]"
              aria-hidden="true"
            >
              {inicial}
            </span>
            <p className="mt-5 text-[11px] font-bold tracking-[0.16em] text-[#fffaf3]/40 uppercase">
              Nombre de usuario
            </p>
            <p
              className="mt-1 text-[22px] leading-tight font-bold break-words text-[#fffaf3]"
              data-testid="usuario-nombre-actual"
            >
              {usuario.nombreUsuario}
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-[#fffaf3]/65">
              <ShieldCheck className="size-3.5 text-sage" aria-hidden="true" />
              Cuenta local
            </p>
          </div>

          <div className="relative z-10 mt-10 border-t border-white/10 pt-5 lg:mt-auto">
            <p className="mb-3 text-xs leading-relaxed text-[#fffaf3]/45">
              ¿Terminaste por hoy? Puedes cerrar tu sesión sin perder tus listas.
            </p>
            <button
              type="button"
              onClick={manejarCerrarSesion}
              disabled={cerrarSesion.isPending}
              data-testid="boton-cerrar-sesion"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-[13px] font-semibold text-[#fffaf3] transition-colors outline-none hover:bg-white/[0.12] focus-visible:ring-2 focus-visible:ring-coral disabled:opacity-60"
            >
              {cerrarSesion.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-4" aria-hidden="true" />
              )}
              Cerrar sesión
            </button>
          </div>
        </aside>

        {/* Formulario */}
        <form
          onSubmit={manejarEnvio}
          noValidate
          className="rounded-[28px] border border-border/85 bg-card p-5 shadow-[0_24px_50px_-42px_rgba(24,22,20,0.5)] sm:p-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-[2rem] leading-none tracking-[-0.01em] text-ink">
                Datos de acceso
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Estos son los datos que usarás al iniciar sesión.
              </p>
            </div>
            <span className="hidden size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-ink/70 sm:grid">
              <KeyRound className="size-5" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {errorGeneral && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-destructive/20 bg-destructive/[0.06] px-4 py-3 text-sm font-medium text-destructive"
              >
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive" />
                {errorGeneral}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="usuario-nombre">Nombre de usuario</Label>
              <div className="relative">
                <UserRound
                  className="pointer-events-none absolute top-1/2 left-3.5 size-[17px] -translate-y-1/2 text-muted-foreground/70"
                  aria-hidden="true"
                />
                <Input
                  id="usuario-nombre"
                  name="nombreUsuario"
                  type="text"
                  value={nombreUsuario}
                  onChange={(evento) => {
                    setNombreUsuario(evento.target.value);
                    setErrores((previos) => ({ ...previos, nombreUsuario: undefined }));
                    if (errorGeneral) setErrorGeneral(null);
                  }}
                  placeholder="Tu nombre de usuario"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={40}
                  aria-invalid={Boolean(errores.nombreUsuario)}
                  aria-describedby={errores.nombreUsuario ? "error-nombre-usuario" : "ayuda-nombre-usuario"}
                  className="h-12 rounded-2xl bg-background/40 pl-11 text-[15px]"
                  data-testid="input-usuario"
                />
              </div>
              {errores.nombreUsuario ? (
                <p
                  id="error-nombre-usuario"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errores.nombreUsuario}
                </p>
              ) : (
                <p id="ayuda-nombre-usuario" className="text-xs text-muted-foreground">
                  Así aparecerá en el menú y al iniciar sesión.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="usuario-password">Contraseña</Label>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute top-1/2 left-3.5 size-[17px] -translate-y-1/2 text-muted-foreground/70"
                  aria-hidden="true"
                />
                <Input
                  id="usuario-password"
                  name="password"
                  type={mostrarPassword ? "text" : "password"}
                  value={password}
                  onChange={(evento) => {
                    setPassword(evento.target.value);
                    setErrores((previos) => ({ ...previos, password: undefined }));
                    if (errorGeneral) setErrorGeneral(null);
                  }}
                  placeholder="Tu contraseña"
                  autoComplete="new-password"
                  maxLength={100}
                  aria-invalid={Boolean(errores.password)}
                  aria-describedby={errores.password ? "error-password-usuario" : undefined}
                  className="h-12 rounded-2xl bg-background/40 pr-12 pl-11 text-[15px]"
                  data-testid="input-password"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword((valor) => !valor)}
                  className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  title={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {mostrarPassword ? (
                    <EyeOff className="size-[17px]" aria-hidden="true" />
                  ) : (
                    <Eye className="size-[17px]" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errores.password && (
                <p
                  id="error-password-usuario"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errores.password}
                </p>
              )}
            </div>
          </div>

          <div className="mt-7 flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className={cn("text-xs", hayCambios ? "font-medium text-coral-dark" : "text-muted-foreground")}>
              {hayCambios ? "Tienes cambios sin guardar." : "No hay cambios pendientes."}
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={actualizarUsuario.isPending}
              className="h-11 rounded-2xl px-6"
              data-testid="boton-guardar-usuario"
            >
              {actualizarUsuario.isPending ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Guardando…
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  Guardar cambios
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
