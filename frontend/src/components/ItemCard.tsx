import { CalendarDays } from "lucide-react";
import { ItemCover, estilosGenero } from "@/components/ItemCover";
import { ItemMenu } from "@/components/ItemMenu";
import { formatearFecha } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Item, TipoLista } from "@/types";

interface ItemCardProps {
  item: Item;
  tipo: TipoLista;
  onEditar: (item: Item) => void;
  onEliminar: (item: Item) => void;
}

export function ItemCard({ item, tipo, onEditar, onEliminar }: ItemCardProps) {
  return (
    <article className="group relative">
      <div className="relative overflow-hidden rounded-[22px] border border-border/85 bg-card shadow-[0_20px_40px_-34px_rgba(24,22,20,0.5)] transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:border-ink/15 group-hover:shadow-[0_28px_48px_-28px_rgba(24,22,20,0.38)]">
        <button
          type="button"
          onClick={() => onEditar(item)}
          className="block w-full rounded-[22px] text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral"
          aria-label={`Editar ${item.nombre}`}
        >
          <ItemCover item={item} tipo={tipo} className="aspect-[3/4] w-full" />

          <div className="px-4 pt-3.5 pb-4">
            <h3
              className="line-clamp-2 text-[15px] leading-snug font-bold tracking-[-0.01em] text-ink"
              title={item.nombre}
            >
              {item.nombre}
            </h3>
            <p className="mt-1 line-clamp-1 text-[13px] text-muted-foreground" title={item.autor}>
              {item.autor}
            </p>

            <div className="mt-3.5 flex items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex min-w-0 max-w-[62%] items-center truncate rounded-full px-2.5 py-1 text-[11px] font-semibold",
                  estilosGenero(item.genero),
                )}
                title={item.genero ?? "Sin género"}
              >
                <span className="truncate">{item.genero ?? "Sin género"}</span>
              </span>
              <span className="shrink-0 text-xs font-bold text-ink/75 tabular-nums">
                {item.capitulos}{" "}
                <span className="font-medium text-muted-foreground">
                  {item.capitulos === 1 ? "cap." : "caps."}
                </span>
              </span>
            </div>

            <p className="mt-3 flex items-center gap-1.5 border-t border-border/70 pt-3 text-[11px] font-medium text-muted-foreground/85">
              <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              <span className="truncate">Actualizado {formatearFecha(item.fechaActualizacion)}</span>
            </p>
          </div>
        </button>

        <div className="absolute top-3 right-3 z-20">
          <ItemMenu item={item} onEditar={onEditar} onEliminar={onEliminar} />
        </div>
      </div>
    </article>
  );
}
