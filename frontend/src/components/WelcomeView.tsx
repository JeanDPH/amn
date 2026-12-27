import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";

function Portada({
  letra,
  categoria,
  tono,
  className,
  style,
}: {
  letra: string;
  categoria: string;
  tono: "coral" | "sage" | "ink";
  className?: string;
  style?: CSSProperties;
}) {
  const estilos = {
    coral: {
      fondo: "bg-coral text-white",
      borde: "border-white/20",
      suave: "text-white/65",
      linea: "border-white/20",
    },
    sage: {
      fondo: "bg-[#7f987c] text-[#fffdf8]",
      borde: "border-white/20",
      suave: "text-white/65",
      linea: "border-white/20",
    },
    ink: {
      fondo: "bg-ink text-[#fffaf3]",
      borde: "border-white/10",
      suave: "text-[#fffaf3]/50",
      linea: "border-white/12",
    },
  }[tono];

  return (
    <div
      className={`absolute overflow-hidden rounded-[22px] border p-4 shadow-[0_34px_60px_-28px_rgba(24,22,20,0.65)] ${estilos.fondo} ${estilos.borde} ${className ?? ""}`}
      style={style}
      aria-hidden="true"
    >
      <div className={`flex items-center justify-between text-[9px] font-bold tracking-[0.2em] uppercase ${estilos.suave}`}>
        <span>{categoria}</span>
        <span className="size-1.5 rounded-full bg-current opacity-70" />
      </div>
      <div className="font-display mt-9 text-[104px] leading-[0.78] italic">{letra}</div>
      <div className={`mt-9 flex items-center justify-between border-t pt-3 ${estilos.linea}`}>
        <span className={`text-[9px] font-bold tracking-[0.18em] uppercase ${estilos.suave}`}>
          AMN · Colección
        </span>
        <ArrowUpRight className="size-3.5 opacity-60" />
      </div>
    </div>
  );
}

function IlustracionBienvenida() {
  return (
    <div className="relative mx-auto h-[340px] w-full max-w-[400px] sm:h-[400px]" aria-hidden="true">
      {/* Halo y círculos de fondo */}
      <div className="absolute top-1/2 left-1/2 size-[290px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#eadfce] sm:size-[330px]" />
      <div className="absolute top-[12%] right-[6%] size-16 rounded-full border border-dashed border-ink/15" />
      <div className="absolute bottom-[9%] left-[2%] size-3 rounded-full bg-coral" />
      <div className="absolute top-[22%] left-[8%] size-2 rounded-full bg-sage" />

      <Portada
        letra="M"
        categoria="Mangas"
        tono="sage"
        className="top-[38px] left-[14%] h-[250px] w-[168px] rotate-[-10deg] sm:h-[280px] sm:w-[188px]"
      />
      <Portada
        letra="N"
        categoria="Novelas"
        tono="ink"
        className="top-[52px] right-[3%] h-[250px] w-[168px] rotate-[9deg] sm:h-[280px] sm:w-[188px]"
      />
      <Portada
        letra="A"
        categoria="Animes"
        tono="coral"
        className="top-[94px] left-1/2 z-10 h-[258px] w-[174px] -translate-x-1/2 rotate-[1.5deg] sm:h-[288px] sm:w-[194px]"
      />
      <div className="absolute bottom-[10px] left-1/2 z-20 -translate-x-1/2 rounded-full border border-border bg-card px-4 py-2 text-[11px] font-bold tracking-[0.08em] text-ink shadow-[0_12px_24px_-14px_rgba(24,22,20,0.45)]">
        Animes · Mangas · Novelas
      </div>
    </div>
  );
}

export function WelcomeView({ nombreUsuario }: { nombreUsuario: string }) {
  return (
    <section className="flex min-h-[calc(100dvh-9.5rem)] flex-col justify-center py-2 lg:min-h-[calc(100dvh-5rem)]">
      <div className="grid items-center gap-10 xl:grid-cols-[1.05fr_0.95fr] xl:gap-8">
        <div className="amn-rise">
          <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.22em] text-coral uppercase">
            <span className="h-px w-7 bg-coral" />
            Tu biblioteca personal
          </p>
          <h1 className="mt-5 text-balance text-[2.75rem] leading-[0.96] font-extrabold tracking-[-0.04em] text-ink sm:text-[3.6rem] xl:text-[4.35rem]">
            Bienvenido,{" "}
            <span className="font-display text-coral italic">{nombreUsuario}.</span>
          </h1>
          <p className="mt-6 max-w-[480px] text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            Este es tu espacio para registrar los animes, mangas y novelas que estás
            viendo, leyendo o quieres empezar. Todo queda ordenado y a tu ritmo.
          </p>
          <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3 text-sm text-muted-foreground">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[#fffaf3]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="size-4"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h10" />
              </svg>
            </span>
            <span>
              Elige una lista en el menú para empezar.
            </span>
          </div>
        </div>

        <div className="amn-rise" style={{ animationDelay: "120ms" }}>
          <IlustracionBienvenida />
        </div>
      </div>
    </section>
  );
}
