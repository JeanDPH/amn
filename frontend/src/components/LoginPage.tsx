import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from "lucide-react";
import { useState, type CSSProperties, type FormEvent } from "react";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIniciarSesion } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

function PortadaDecorativa({
  letra,
  titulo,
  genero,
  className,
  style,
  oscuro = false,
}: {
  letra: string;
  titulo: string;
  genero: string;
  className?: string;
  style?: CSSProperties;
  oscuro?: boolean;
}) {
  return (
    <div
      className={cn(
        "amn-float absolute w-[148px] overflow-hidden rounded-[18px] border p-3.5 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.8)] sm:w-[168px]",
        oscuro ? "border-ink/10 text-ink" : "border-white/15 text-white",
        className,
      )}
      style={style}
      aria-hidden="true"
    >
      <div
        className={cn(
          "flex items-center justify-between text-[9px] font-bold tracking-[0.18em] uppercase",
          oscuro ? "text-ink/55" : "text-white/65",
        )}
      >
        <span>{genero}</span>
        <span className={cn("size-1.5 rounded-full", oscuro ? "bg-ink/45" : "bg-white/60")} />
      </div>
      <div className="font-display mt-7 text-[88px] leading-[0.8] italic sm:text-[102px]">
        {letra}
      </div>
      <div className={cn("mt-7 border-t pt-2.5", oscuro ? "border-ink/15" : "border-white/15")}>
        <p className="text-[11px] font-bold tracking-[0.08em] uppercase">{titulo}</p>
        <p className={cn("mt-0.5 text-[10px]", oscuro ? "text-ink/55" : "text-white/55")}>
          Tu próxima historia
        </p>
      </div>
    </div>
  );
}

function PanelArte() {
  return (
    <aside className="relative hidden overflow-hidden bg-ink text-[#fffaf3] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      {/* Texturas y halos de fondo */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage:
            "radial-gradient(60% 55% at 88% 18%, rgba(230,92,54,0.32) 0%, transparent 65%), radial-gradient(50% 45% at 8% 95%, rgba(142,164,138,0.2) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10">
        <Brand tone="dark" size="lg" />
      </div>

      <div className="relative z-10 max-w-[540px]">
        <div className="mb-6 flex items-center gap-3 text-[11px] font-bold tracking-[0.22em] text-[#fffaf3]/55 uppercase">
          <span className="h-px w-8 bg-coral" />
          Animes · Mangas · Novelas
        </div>
        <h1 className="font-display text-[clamp(3.4rem,5.4vw,5.5rem)] leading-[0.92] tracking-[-0.025em] text-balance text-[#fffaf3]">
          Cada historia empieza con un{" "}
          <em className="text-coral not-italic">primer capítulo.</em>
        </h1>
        <p className="mt-7 max-w-[390px] text-[15px] leading-relaxed text-[#fffaf3]/62">
          Organiza lo que estás viendo y leyendo. Un solo lugar para todo lo que viene
          después.
        </p>
      </div>

      {/* Composición de portadas */}
      <div className="pointer-events-none absolute top-[15%] right-[-34px] hidden h-[430px] w-[330px] xl:block" aria-hidden="true">
        <PortadaDecorativa
          letra="M"
          titulo="Mangas"
          genero="Vol. 02"
          className="top-6 right-[128px] rotate-[-9deg] bg-[#738d70]"
          style={{ ["--float-rotate" as string]: "-9deg", animationDelay: "-2s" }}
        />
        <PortadaDecorativa
          letra="N"
          titulo="Novelas"
          genero="Cap. 03"
          className="top-12 right-[-18px] rotate-[8deg] bg-[#d8c8b4]"
          style={{ ["--float-rotate" as string]: "8deg", animationDelay: "-4s" }}
          oscuro
        />
        <PortadaDecorativa
          letra="A"
          titulo="Animes"
          genero="Ep. 01"
          className="top-[200px] right-[58px] z-10 rotate-[2deg] bg-coral"
          style={{ ["--float-rotate" as string]: "2deg", animationDelay: "-1s" }}
        />
      </div>

      <div className="relative z-10 flex items-center gap-3 text-xs text-[#fffaf3]/40">
        <span className="size-1.5 rounded-full bg-[#fffaf3]/35" />
        Tu biblioteca personal, siempre a mano.
      </div>
    </aside>
  );
}

export function LoginPage() {
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [errores, setErrores] = useState<{ usuario?: string; password?: string }>({});
  const iniciarSesion = useIniciarSesion();

  const errorServidor = iniciarSesion.error ? iniciarSesion.error.message : null;

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nuevosErrores: typeof errores = {};
    if (nombreUsuario.trim() === "") {
      nuevosErrores.usuario = "Escribe tu nombre de usuario.";
    }
    if (password === "") {
      nuevosErrores.password = "Escribe tu contraseña.";
    }
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;
    iniciarSesion.mutate({ nombreUsuario, password });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background lg:grid lg:grid-cols-[1.06fr_0.94fr]">
      <PanelArte />

      <main className="relative flex flex-1 flex-col overflow-hidden">
        {/* Halos decorativos suaves en móvil */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-coral/10 blur-3xl lg:hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full bg-sage/15 blur-3xl lg:hidden"
          aria-hidden="true"
        />

        <header className="relative z-10 flex items-center justify-between p-6 sm:px-10 lg:hidden">
          <Brand size="md" />
          <span className="rounded-full border border-border bg-card/70 px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
            V1.0
          </span>
        </header>

        <div className="relative z-10 flex flex-1 items-center justify-center px-5 py-8 sm:px-10 lg:px-14 lg:py-12">
          <div className="w-full max-w-[400px]">
            <div className="amn-rise">
              <p className="mb-3 flex items-center gap-2.5 text-[11px] font-bold tracking-[0.2em] text-coral uppercase">
                <span className="h-px w-6 bg-coral" />
                Tu biblioteca
              </p>
              <h2 className="font-display text-[2.9rem] leading-[0.95] tracking-[-0.02em] text-ink sm:text-[3.3rem]">
                Bienvenido
                <br />
                de nuevo.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                Inicia sesión para continuar con tus animes, mangas y novelas.
              </p>
            </div>

            <form
              onSubmit={manejarEnvio}
              noValidate
              className="amn-rise mt-9 space-y-5"
              style={{ animationDelay: "90ms" }}
            >
              {errorServidor && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-destructive/20 bg-destructive/[0.06] px-4 py-3 text-sm font-medium text-destructive"
                >
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive" />
                  {errorServidor}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="login-usuario">Nombre de usuario</Label>
                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute top-1/2 left-3.5 size-[17px] -translate-y-1/2 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                  <Input
                    id="login-usuario"
                    name="usuario"
                    type="text"
                    value={nombreUsuario}
                    onChange={(evento) => {
                      setNombreUsuario(evento.target.value);
                      setErrores((previos) => ({ ...previos, usuario: undefined }));
                      if (iniciarSesion.isError) iniciarSesion.reset();
                    }}
                    placeholder="Tu nombre de usuario"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-invalid={Boolean(errores.usuario)}
                    aria-describedby={errores.usuario ? "error-usuario" : undefined}
                    className="h-12 rounded-2xl border-border bg-card/80 pl-11 text-[15px]"
                  />
                </div>
                {errores.usuario && (
                  <p id="error-usuario" className="text-xs font-medium text-destructive">
                    {errores.usuario}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password">Contraseña</Label>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute top-1/2 left-3.5 size-[17px] -translate-y-1/2 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                  <Input
                    id="login-password"
                    name="password"
                    type={mostrarPassword ? "text" : "password"}
                    value={password}
                    onChange={(evento) => {
                      setPassword(evento.target.value);
                      setErrores((previos) => ({ ...previos, password: undefined }));
                      if (iniciarSesion.isError) iniciarSesion.reset();
                    }}
                    placeholder="Tu contraseña"
                    autoComplete="current-password"
                    aria-invalid={Boolean(errores.password)}
                    aria-describedby={errores.password ? "error-password" : undefined}
                    className="h-12 rounded-2xl border-border bg-card/80 pr-12 pl-11 text-[15px]"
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
                  <p id="error-password" className="text-xs font-medium text-destructive">
                    {errores.password}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={iniciarSesion.isPending}
                className="group h-12 w-full rounded-2xl text-[15px]"
              >
                {iniciarSesion.isPending ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    Entrando…
                  </>
                ) : (
                  <>
                    Iniciar sesión
                    <ArrowRight
                      className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </>
                )}
              </Button>
            </form>

            <div
              className="amn-rise mt-8 flex items-center justify-between gap-4 rounded-2xl border border-dashed border-border bg-card/50 px-4 py-3.5"
              style={{ animationDelay: "180ms" }}
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                  Usuario de prueba
                </p>
                <p className="mt-1 truncate text-[13px] font-semibold text-foreground">
                  yhan <span className="mx-1.5 text-border">/</span>{" "}
                  <span className="font-mono text-xs tracking-wide">0013010</span>
                </p>
              </div>
              <span className="hidden shrink-0 rounded-full bg-sage/20 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#4e664b] uppercase sm:inline-flex">
                Demo
              </span>
            </div>
          </div>
        </div>

        <footer className="relative z-10 px-6 pb-6 text-center text-xs text-muted-foreground/70 sm:px-10 lg:px-14 lg:text-left">
          AMN · Animes, mangas y novelas en un solo lugar.
        </footer>
      </main>
    </div>
  );
}
