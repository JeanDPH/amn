import {
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FilterSheet } from "@/components/FilterSheet";
import { ItemCard } from "@/components/ItemCard";
import { ItemFormDialog } from "@/components/ItemFormDialog";
import { ItemListItem } from "@/components/ItemListItem";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEliminarItem } from "@/hooks/useLibrary";
import {
  AUTOR_TODOS,
  ETIQUETA_CAMPO,
  INFO_LISTA,
  crearFiltrosPorDefecto,
} from "@/lib/constants";
import {
  campoDeOrdenEfectivo,
  camposDeTexto,
  filtrarYOrdenarItems,
} from "@/lib/library";
import { cn } from "@/lib/utils";
import type { FiltrosBiblioteca, Item, Lista } from "@/types";

interface ListViewProps {
  lista: Lista;
  generosPersonalizados: string[];
}

export function ListView({ lista, generosPersonalizados }: ListViewProps) {
  const info = INFO_LISTA[lista.tipo];
  const totalItems = lista.items.length;

  const [consulta, setConsulta] = useState("");
  const [filtros, setFiltros] = useState<FiltrosBiblioteca>(crearFiltrosPorDefecto);
  const [panelFiltrosAbierto, setPanelFiltrosAbierto] = useState(false);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [itemEditando, setItemEditando] = useState<Item | null>(null);
  const [itemAEliminar, setItemAEliminar] = useState<Item | null>(null);

  const eliminarItem = useEliminarItem();

  const camposTexto = useMemo(() => camposDeTexto(filtros.campos), [filtros.campos]);
  const busquedaDeTextoActiva = camposTexto.length > 0;

  const resultados = useMemo(
    () => filtrarYOrdenarItems(lista.items, filtros, consulta),
    [lista.items, filtros, consulta],
  );

  const hayAjustesActivos =
    filtros.campos.length > 1 ||
    (filtros.campos.includes("autor") && filtros.autor !== AUTOR_TODOS) ||
    (filtros.campos.includes("genero") && filtros.genero !== "") ||
    (filtros.campos.includes("capitulos") &&
      (filtros.capitulosModo !== "mayor" ||
        filtros.capitulosValor !== "" ||
        filtros.capitulosMin !== "" ||
        filtros.capitulosMax !== "")) ||
    campoDeOrdenEfectivo(filtros) !== "nombre" ||
    filtros.ordenDireccion === "desc" ||
    filtros.vista === "lista";

  const mensajeFiltro = camposTexto.map((campo) => ETIQUETA_CAMPO[campo]).join(", ");

  function abrirNuevo() {
    setItemEditando(null);
    setFormularioAbierto(true);
  }

  function abrirEditar(item: Item) {
    setItemEditando(item);
    setFormularioAbierto(true);
  }

  function limpiarTodo() {
    setConsulta("");
    setFiltros(crearFiltrosPorDefecto());
  }

  function confirmarEliminacion() {
    if (!itemAEliminar) return;
    const eliminado = itemAEliminar;
    eliminarItem.mutate(eliminado.id, {
      onSuccess: () => {
        setItemAEliminar(null);
        toast.success(`${eliminado.nombre} se eliminó de ${lista.nombre}`, {
          description: "Puedes volver a agregarlo cuando quieras.",
        });
      },
      onError: (error) => {
        toast.error("No se pudo eliminar", {
          description:
            error instanceof Error ? error.message : "Inténtalo de nuevo en unos segundos.",
        });
      },
    });
  }

  return (
    <section aria-labelledby="titulo-lista" className="pb-6">
      {/* Cabecera de la lista */}
      <header className="amn-rise flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div className="min-w-0">
          <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.2em] text-coral uppercase">
            <span className="h-px w-6 bg-coral" />
            Tu lista · {totalItems} {totalItems === 1 ? "elemento" : "elementos"}
          </p>
          <h1
            id="titulo-lista"
            className="font-display mt-3 text-[3.2rem] leading-[0.9] tracking-[-0.02em] text-ink sm:text-[3.9rem]"
          >
            {lista.nombre}
            <span className="text-coral">.</span>
          </h1>
          <p className="mt-3 max-w-[440px] text-sm leading-relaxed text-muted-foreground">
            {info.descripcion}
          </p>
        </div>

        {totalItems > 0 && (
          <Button
            type="button"
            onClick={abrirNuevo}
            size="lg"
            className="group h-12 rounded-2xl px-5"
            data-testid="boton-agregar"
          >
            <Plus
              className="size-[18px] transition-transform duration-200 group-hover:rotate-90"
              strokeWidth={2.5}
              aria-hidden="true"
            />
            Agregar {info.singular}
          </Button>
        )}
      </header>

      {totalItems === 0 ? (
        /* Lista vacía: gran icono de + para agregar el primer elemento */
        <div className="amn-rise mt-8 grid min-h-[52vh] place-items-center" style={{ animationDelay: "80ms" }}>
          <button
            type="button"
            onClick={abrirNuevo}
            data-testid="estado-vacio-agregar"
            className="group flex w-full max-w-[560px] flex-col items-center rounded-[32px] border border-dashed border-ink/15 bg-card/45 px-6 py-12 text-center transition-all duration-300 outline-none hover:border-coral/45 hover:bg-card hover:shadow-[0_30px_60px_-40px_rgba(24,22,20,0.4)] focus-visible:ring-2 focus-visible:ring-coral sm:px-10 sm:py-14"
          >
            <span className="relative grid size-[84px] place-items-center rounded-[28px] bg-ink text-[#fffaf3] shadow-[0_22px_38px_-20px_rgba(24,22,20,0.75)] transition-all duration-300 group-hover:-translate-y-1 group-hover:rotate-3 group-hover:bg-coral">
              <span
                className="absolute -inset-2 rounded-[34px] border border-dashed border-ink/15 transition-colors group-hover:border-coral/30"
                aria-hidden="true"
              />
              <Plus className="size-10" strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="font-display mt-7 max-w-[420px] text-[2.1rem] leading-[0.98] tracking-[-0.015em] text-balance text-ink sm:text-[2.5rem]">
              Tu lista de {lista.nombre.toLowerCase()} está vacía
            </h2>
            <p className="mt-3 max-w-[380px] text-sm leading-relaxed text-muted-foreground">
              Toca el signo + para agregar {info.articulo === "el" ? "tu primer" : "tu primera"}{" "}
              {info.singular} y empezar a armar tu colección.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-xs font-bold text-ink transition-colors group-hover:bg-coral group-hover:text-white">
              <Plus className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
              Agregar {info.singular}
            </span>
          </button>
        </div>
      ) : (
        <>
          {/* Barra de búsqueda + botón de filtrado */}
          <div className="amn-rise mt-7" style={{ animationDelay: "70ms" }}>
            <div className="flex items-center gap-2.5">
              <div className="relative min-w-0 flex-1">
                <Search
                  className={cn(
                    "pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2",
                    busquedaDeTextoActiva ? "text-muted-foreground/70" : "text-muted-foreground/35",
                  )}
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={consulta}
                  onChange={(evento) => setConsulta(evento.target.value)}
                  disabled={!busquedaDeTextoActiva}
                  placeholder={
                    busquedaDeTextoActiva
                      ? `Buscar por ${mensajeFiltro.toLowerCase()}…`
                      : "Activa Nombre o Autor para buscar"
                  }
                  aria-label={
                    busquedaDeTextoActiva
                      ? `Buscar por ${mensajeFiltro.toLowerCase()}`
                      : "Búsqueda de texto en pausa"
                  }
                  className="h-12 rounded-2xl border-border bg-card pr-11 pl-11 text-[15px] shadow-[0_12px_28px_-24px_rgba(24,22,20,0.45)] focus-visible:ring-primary/12 disabled:cursor-not-allowed disabled:bg-secondary/50 disabled:opacity-70 [&::-webkit-search-cancel-button]:hidden"
                  data-testid="buscador"
                />
                {consulta !== "" && (
                  <button
                    type="button"
                    onClick={() => setConsulta("")}
                    className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    aria-label="Limpiar búsqueda"
                    title="Limpiar búsqueda"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => setPanelFiltrosAbierto(true)}
                className={cn(
                  "relative h-12 shrink-0 gap-2 rounded-2xl border-border bg-card px-3.5 text-[13px] shadow-[0_12px_28px_-24px_rgba(24,22,20,0.45)] hover:border-ink/20 hover:bg-card sm:px-5 sm:text-sm",
                  panelFiltrosAbierto && "border-ink/20",
                )}
                aria-haspopup="dialog"
                aria-expanded={panelFiltrosAbierto}
                data-testid="boton-filtros"
              >
                <SlidersHorizontal className="size-[17px]" aria-hidden="true" />
                <span>Filtrar</span>
                {hayAjustesActivos && (
                  <span
                    className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-background bg-coral"
                    aria-label="Hay filtros u orden personalizados"
                    title="Hay filtros u orden personalizados"
                  />
                )}
              </Button>
            </div>

            <div className="mt-2.5 flex min-h-5 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-xs">
              {consulta.trim() !== "" ? (
                <p className="text-muted-foreground" data-testid="mensaje-filtro">
                  Resultados para{" "}
                  <span className="font-semibold text-ink">"{consulta.trim()}"</span>
                </p>
              ) : busquedaDeTextoActiva ? (
                <p className="text-muted-foreground" data-testid="mensaje-filtro">
                  Filtro por{" "}
                  <span className="font-semibold text-ink">"{mensajeFiltro}"</span>
                </p>
              ) : (
                <p className="text-muted-foreground" data-testid="mensaje-filtro">
                  Búsqueda de texto en pausa. Activa{" "}
                  <span className="font-semibold text-ink">Nombre</span> o{" "}
                  <span className="font-semibold text-ink">Autor</span> en Filtrar.
                </p>
              )}

              <p className="shrink-0 font-medium text-muted-foreground tabular-nums" data-testid="conteo-resultados">
                {resultados.length} de {totalItems}{" "}
                {totalItems === 1 ? "elemento" : "elementos"}
              </p>
            </div>
          </div>

          {resultados.length === 0 ? (
            <div className="mt-7 rounded-[28px] border border-dashed border-ink/15 bg-card/50 px-6 py-14 text-center sm:py-16">
              <span className="mx-auto grid size-16 place-items-center rounded-[22px] bg-secondary text-ink/65">
                <SearchX className="size-7" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h2 className="font-display mt-5 text-[2rem] leading-none text-ink">
                Sin resultados
              </h2>
              <p className="mx-auto mt-3 max-w-[380px] text-sm leading-relaxed text-muted-foreground">
                No hay elementos que coincidan con tu búsqueda y filtros actuales.
                Prueba con otras palabras o restablece los filtros.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={limpiarTodo}
                className="mt-6 bg-card"
                data-testid="boton-limpiar-todo"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Limpiar búsqueda y filtros
              </Button>
            </div>
          ) : filtros.vista === "cuadricula" ? (
            <div
              className="mt-6 grid grid-cols-2 gap-3 min-[400px]:gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
              data-testid="items-cuadricula"
            >
              {resultados.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  tipo={lista.tipo}
                  onEditar={abrirEditar}
                  onEliminar={setItemAEliminar}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 flex flex-col gap-2.5" data-testid="items-lista">
              {resultados.map((item) => (
                <ItemListItem
                  key={item.id}
                  item={item}
                  tipo={lista.tipo}
                  onEditar={abrirEditar}
                  onEliminar={setItemAEliminar}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Panel de filtros, orden y visualización */}
      <FilterSheet
        open={panelFiltrosAbierto}
        onOpenChange={setPanelFiltrosAbierto}
        filtros={filtros}
        onAplicar={setFiltros}
        items={lista.items}
        generosPersonalizados={generosPersonalizados}
        consulta={consulta}
      />

      {/* Crear / editar item */}
      <ItemFormDialog
        open={formularioAbierto}
        onOpenChange={setFormularioAbierto}
        lista={lista}
        item={itemEditando}
      />

      {/* Confirmar eliminación */}
      <AlertDialog
        open={itemAEliminar !== null}
        onOpenChange={(abierto) => {
          if (!abierto && !eliminarItem.isPending) setItemAEliminar(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <span className="mb-1 grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
              <Trash2 className="size-5" aria-hidden="true" />
            </span>
            <AlertDialogTitle>
              ¿Eliminar “{itemAEliminar?.nombre}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará de forma permanente de tu lista de {lista.nombre}. Esta acción
              no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminarItem.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={eliminarItem.isPending}
              onClick={(evento) => {
                evento.preventDefault();
                confirmarEliminacion();
              }}
            >
              {eliminarItem.isPending ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Eliminando…
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Eliminar
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
