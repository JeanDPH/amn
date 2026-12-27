import { BookMarked, BookOpen, Clapperboard, type LucideIcon } from "lucide-react";
import type { TipoLista } from "@/types";

const ICONOS_LISTA: Record<TipoLista, LucideIcon> = {
  anime: Clapperboard,
  manga: BookOpen,
  novela: BookMarked,
};

export function getListaIcono(tipo: TipoLista): LucideIcon {
  return ICONOS_LISTA[tipo] ?? BookOpen;
}
