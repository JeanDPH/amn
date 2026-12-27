import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Item } from "@/types";

interface ItemMenuProps {
  item: Item;
  onEditar: (item: Item) => void;
  onEliminar: (item: Item) => void;
  className?: string;
}

export function ItemMenu({ item, onEditar, onEliminar, className }: ItemMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Opciones de ${item.nombre}`}
          title="Opciones"
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-ink/55 text-white shadow-[0_8px_18px_-8px_rgba(0,0,0,0.75)] backdrop-blur-md transition-all duration-200 outline-none hover:bg-ink/80 focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=open]:bg-ink/85",
            className,
          )}
        >
          <MoreHorizontal className="size-[18px]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="min-w-[9.5rem]">
        <DropdownMenuItem onSelect={() => onEditar(item)}>
          <Pencil aria-hidden="true" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => onEliminar(item)}>
          <Trash2 aria-hidden="true" />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
