import { INFO_LISTA } from "@/lib/constants";
import { obtenerInicial } from "@/lib/library";
import { cn } from "@/lib/utils";
import type { Item, TipoLista } from "@/types";

const PALETAS = [
  { desde: "#e65c36", hasta: "#bd411e", texto: "#fff9f4", suave: "rgba(255,249,244,0.62)" },
  { desde: "#85a082", hasta: "#506b50", texto: "#fffdf8", suave: "rgba(255,253,248,0.65)" },
  { desde: "#322d27", hasta: "#13110f", texto: "#fff8ef", suave: "rgba(255,248,239,0.5)" },
  { desde: "#d5a05f", hasta: "#aa7132", texto: "#fffaf0", suave: "rgba(255,250,240,0.68)" },
  { desde: "#b06c5c", hasta: "#7c453a", texto: "#fff8f4", suave: "rgba(255,248,244,0.64)" },
  { desde: "#8093a6", hasta: "#4f6376", texto: "#f9fcff", suave: "rgba(249,252,255,0.62)" },
] as const;

const DESPLAZAMIENTO_POR_TIPO: Record<TipoLista, number> = {
  anime: 0,
  manga: 1,
  novela: 2,
};

function elegirPaleta(item: Item, tipo: TipoLista) {
  let suma = DESPLAZAMIENTO_POR_TIPO[tipo] ?? 0;
  const clave = `${item.id}${item.nombre}`;
  for (let i = 0; i < clave.length; i += 1) {
    suma += clave.charCodeAt(i);
  }
  return PALETAS[suma % PALETAS.length];
}

interface ItemCoverProps {
  item: Item;
  tipo: TipoLista;
  variante?: "tarjeta" | "miniatura";
  className?: string;
}

export function ItemCover({ item, tipo, variante = "tarjeta", className }: ItemCoverProps) {
  const inicial = obtenerInicial(item.nombre);
  const esMiniatura = variante === "miniatura";

  if (item.imagen) {
    return (
      <div
        className={cn(
          "relative isolate overflow-hidden bg-secondary",
          esMiniatura ? "rounded-xl" : "rounded-t-[21px]",
          className,
        )}
      >
        <img
          src={item.imagen}
          alt={`Portada de ${item.nombre}`}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        />
        {!esMiniatura && (
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/30 via-transparent to-ink/5"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  const paleta = elegirPaleta(item, tipo);

  return (
    <div
      role="img"
      aria-label={`Portada provisional de ${item.nombre} con la letra ${inicial}`}
      className={cn(
        "relative isolate overflow-hidden",
        esMiniatura ? "rounded-xl" : "rounded-t-[21px]",
        className,
      )}
      style={{
        backgroundImage: `linear-gradient(150deg, ${paleta.desde} 0%, ${paleta.hasta} 100%)`,
      }}
    >
      {/* Formas decorativas */}
      <span
        className={cn(
          "pointer-events-none absolute rounded-full border",
          esMiniatura
            ? "-top-3 -right-3 size-10"
            : "-top-12 -right-12 size-44 border-white/15",
        )}
        style={{ borderColor: esMiniatura ? paleta.suave : undefined }}
        aria-hidden="true"
      />
      {!esMiniatura && (
        <>
          <span
            className="pointer-events-none absolute top-[22%] -left-10 size-28 rounded-full opacity-[0.07]"
            style={{ backgroundColor: paleta.texto }}
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute right-[16%] bottom-[20%] size-1.5 rounded-full"
            style={{ backgroundColor: paleta.suave }}
            aria-hidden="true"
          />
          <div
            className="relative z-10 flex items-center justify-between px-4 pt-4"
            aria-hidden="true"
          >
            <span
              className="rounded-full border border-white/15 bg-black/10 px-2.5 py-1 text-[9px] font-bold tracking-[0.18em] uppercase backdrop-blur-sm"
              style={{ color: paleta.texto }}
            >
              {INFO_LISTA[tipo].singular}
            </span>
            <span
              className="h-px w-7"
              style={{ backgroundColor: paleta.suave }}
              aria-hidden="true"
            />
          </div>
        </>
      )}

      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className={cn(
            "font-display leading-none italic select-none",
            esMiniatura ? "text-[2.1rem]" : "mt-2 text-[6.8rem] xl:text-[7.6rem]",
          )}
          style={{
            color: paleta.texto,
            textShadow: esMiniatura ? "none" : "0 14px 30px rgba(0,0,0,0.18)",
          }}
          aria-hidden="true"
        >
          {inicial}
        </span>
      </div>

      {!esMiniatura && (
        <div
          className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between"
          aria-hidden="true"
        >
          <span
            className="text-[9px] font-bold tracking-[0.2em] uppercase"
            style={{ color: paleta.suave }}
          >
            AMN
          </span>
          <span className="h-px flex-1 mx-3" style={{ backgroundColor: paleta.suave, opacity: 0.35 }} />
          <span
            className="text-[9px] font-bold tracking-[0.2em] uppercase"
            style={{ color: paleta.suave }}
          >
            {INFO_LISTA[tipo].plural}
          </span>
        </div>
      )}
    </div>
  );
}

/** Colores suaves para la etiqueta de género en las tarjetas. */
export function estilosGenero(genero: string | null): string {
  if (!genero) return "border border-dashed border-border bg-transparent text-muted-foreground";
  const clave = genero.trim().toLowerCase();
  if (clave === "isekai") return "bg-[#e7edf4] text-[#41566d]";
  if (clave === "gore") return "bg-[#f5e0da] text-[#8a3b2d]";
  if (clave === "romance") return "bg-[#f6e3e9] text-[#87435c]";
  return "bg-secondary text-ink/70";
}
