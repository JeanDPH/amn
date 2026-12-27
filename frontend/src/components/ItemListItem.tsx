import { CalendarDays } from "lucide-react";
import { ItemCover, estilosGenero } from "@/components/ItemCover";
import { ItemMenu } from "@/components/ItemMenu";
import { formatearFecha } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Item, TipoLista } from "@/types";

interface ItemListItemProps {
  item: Item;
  tipo: TipoLista;
  onEditar: (item: Item) => void;
  onEliminar: (item: Item) => void;
}

export function ItemListItem({ item, tipo, onEditar, onEliminar }: ItemListItemProps) {
  return (
    <article className="group relative">
      <div className="relative flex items-stretch rounded-[22px] border border-border/85 bg-card shadow-[0_20px_40px_-36px_rgba(24,22,20,0.45)] transition-all duration-300 ease-out group-hover:border-ink/15 group-hover:shadow-[0_24px_44px_-30px_rgba(24,22,20,0.35)]">
        <button
          type="button"
          onClick={() => onEditar(item)}
          className="flex w-full min-w-0 flex-1 items-center gap-3.5 rounded-[22px] p-3 pr-13 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral sm:gap-4 sm:p-3.5 sm:pr-14"
          aria-label={`Editar ${item.nombre}`}
        >
          <ItemCover
            item={item}
            tipo={tipo}
            variante="miniatura"
            className="aspect-[3/4] w-[60px] shrink-0 shadow-[0_12px_22px_-14px_rgba(24,22,20,0.55)] sm:w-[68px]"
          />

          <div className="min-w-0 flex-1 py-0.5">
            <h3
              className="line-clamp-2 text-[15px] leading-snug font-bold tracking-[-0.01em] text-ink sm:text-base"
              title={item.nombre}
            >
              {item.nombre}
            </h3>
            <p className="mt-1 line-clamp-1 text-[13px] text-muted-foreground" title={item.autor}>
              {item.autor}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                  estilosGenero(item.genero),
                )}
              >
                {item.genero ?? "Sin género"}
              </span>
              <span className="text-xs font-bold text-ink/75 tabular-nums">
                {item.capitulos}{" "}
                <span className="font-medium text-muted-foreground">
                  {item.capitulos === 1 ? "cap." : "caps."}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground/85">
                <CalendarDays className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                {formatearFecha(item.fechaActualizacion)}
              </span>
            </div>
          </div>
        </button>

        <div className="absolute top-3 right-3 z-20">
          <ItemMenu item={item} onEditar={onEditar} onEliminar={onEliminar} />
        </div>
      </div>
    </article>
  );
}
