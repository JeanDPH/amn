import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Check,
  LayoutGrid,
  List as ListIcon,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AUTOR_TODOS,
  CAMPOS_FILTRO,
  ETIQUETA_CAMPO,
  SIN_GENERO,
  crearFiltrosPorDefecto,
} from "@/lib/constants";
import {
  camposDeTexto,
  filtrarYOrdenarItems,
  obtenerAutoresDisponibles,
  obtenerGenerosDisponibles,
  ordenarCampos,
} from "@/lib/library";
import { cn } from "@/lib/utils";
import type {
  CampoFiltro,
  FiltrosBiblioteca,
  Item,
  ModoCapitulos,
} from "@/types";

const TODOS_LOS_GENEROS = "__todos_los_generos__";

const MODOS_CAPITULOS: { valor: ModoCapitulos; etiqueta: string }[] = [
  { valor: "mayor", etiqueta: "Mayor que" },
  { valor: "menor", etiqueta: "Menor que" },
  { valor: "rango", etiqueta: "Rango" },
];

interface FilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filtros: FiltrosBiblioteca;
  onAplicar: (filtros: FiltrosBiblioteca) => void;
  items: Item[];
  generosPersonalizados: string[];
  consulta: string;
}

export function FilterSheet({
  open,
  onOpenChange,
  filtros,
  onAplicar,
  items,
  generosPersonalizados,
  consulta,
}: FilterSheetProps) {
  const [borrador, setBorrador] = useState<FiltrosBiblioteca>(filtros);

  // Cada vez que se abre el panel partimos de los filtros que están aplicados.
  useEffect(() => {
    if (open) setBorrador({ ...filtros, campos: [...filtros.campos] });
  }, [open, filtros]);

  const autores = useMemo(() => obtenerAutoresDisponibles(items), [items]);
  const generos = useMemo(
    () => obtenerGenerosDisponibles(items, generosPersonalizados),
    [items, generosPersonalizados],
  );

  const autoresOpciones =
    borrador.autor !== AUTOR_TODOS && !autores.includes(borrador.autor)
      ? [borrador.autor, ...autores]
      : autores;

  const generosOpciones =
    borrador.genero !== "" &&
    borrador.genero !== SIN_GENERO &&
    !generos.some((genero) => genero === borrador.genero)
      ? [borrador.genero, ...generos]
      : generos;

  const errorRango = useMemo(() => {
    if (!borrador.campos.includes("capitulos")) return null;
    if (borrador.capitulosModo !== "rango") return null;
    if (borrador.capitulosMin === "" || borrador.capitulosMax === "") return null;
    return Number(borrador.capitulosMin) > Number(borrador.capitulosMax)
      ? "El mínimo no puede ser mayor que el máximo."
      : null;
  }, [borrador]);

  const cantidadResultados = useMemo(() => {
    if (errorRango) return 0;
    return filtrarYOrdenarItems(items, borrador, consulta).length;
  }, [items, borrador, consulta, errorRango]);

  function actualizar(cambios: Partial<FiltrosBiblioteca>) {
    setBorrador((actual) => ({ ...actual, ...cambios }));
  }

  function alternarCampo(campo: CampoFiltro) {
    const activo = borrador.campos.includes(campo);
    if (activo && borrador.campos.length === 1) return; // Siempre debe quedar al menos uno.

    const campos = activo
      ? ordenarCampos(borrador.campos.filter((c) => c !== campo))
      : ordenarCampos([...borrador.campos, campo]);

    const cambios: Partial<FiltrosBiblioteca> = {
      campos,
      // Al cambiar la selección, el orden vuelve al primer campo seleccionado.
      ordenCampo: campos[0],
    };
    if (activo && campo === "autor") cambios.autor = AUTOR_TODOS;
    if (activo && campo === "genero") cambios.genero = "";

    actualizar(cambios);
  }

  function limpiar() {
    setBorrador(crearFiltrosPorDefecto());
  }

  function aplicar() {
    if (errorRango) return;
    onAplicar({ ...borrador, campos: [...borrador.campos] });
    onOpenChange(false);
  }

  function soloDigitos(valor: string): string {
    return valor.replace(/\D/g, "").slice(0, 5);
  }

  const hayCamposDeTexto = camposDeTexto(borrador.campos).length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full max-w-[440px] gap-0 sm:w-[92vw]"
        data-testid="panel-filtros"
      >
        <SheetHeader className="border-b border-border/70 pr-14">
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-coral uppercase">
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            Filtros
          </p>
          <SheetTitle>Filtrar y ordenar</SheetTitle>
          <SheetDescription>
            Elige qué campos usar, ajusta los filtros y decide cómo ver tu lista.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {/* Campos de filtrado */}
          <section aria-labelledby="titulo-filtrar-por" className="space-y-3">
            <div>
              <h3
                id="titulo-filtrar-por"
                className="text-sm font-bold tracking-[-0.01em] text-ink"
              >
                Filtrar por
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Puedes elegir varios campos. La búsqueda de texto usa Nombre y/o Autor.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CAMPOS_FILTRO.map(({ valor, etiqueta }) => {
                const activo = borrador.campos.includes(valor);
                const esElUnico = activo && borrador.campos.length === 1;
                return (
                  <div
                    key={valor}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors",
                      activo
                        ? "border-ink/15 bg-secondary/70"
                        : "border-border bg-card/60 hover:border-ink/15",
                    )}
                  >
                    <Checkbox
                      id={`filtro-campo-${valor}`}
                      checked={activo}
                      disabled={esElUnico}
                      onCheckedChange={() => alternarCampo(valor)}
                    />
                    <Label
                      htmlFor={`filtro-campo-${valor}`}
                      className={cn(
                        "cursor-pointer text-[13px] font-semibold",
                        esElUnico && "cursor-not-allowed opacity-70",
                      )}
                    >
                      {etiqueta}
                    </Label>
                  </div>
                );
              })}
            </div>
            {!hayCamposDeTexto && (
              <p className="rounded-xl bg-secondary/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                Sin Nombre ni Autor activos, la barra de búsqueda de texto queda en pausa.
              </p>
            )}
          </section>

          {/* Filtros adicionales */}
          {(borrador.campos.includes("autor") ||
            borrador.campos.includes("genero") ||
            borrador.campos.includes("capitulos")) && (
            <section aria-labelledby="titulo-ajustes" className="space-y-4">
              <h3
                id="titulo-ajustes"
                className="text-sm font-bold tracking-[-0.01em] text-ink"
              >
                Ajustes del filtro
              </h3>

              {borrador.campos.includes("autor") && (
                <div className="space-y-2">
                  <Label htmlFor="filtro-autor">Autor</Label>
                  <Select
                    value={borrador.autor}
                    onValueChange={(valor) => actualizar({ autor: valor })}
                  >
                    <SelectTrigger id="filtro-autor">
                      <SelectValue placeholder="Todos los autores" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={AUTOR_TODOS}>Todos los autores</SelectItem>
                      {autoresOpciones.map((autor) => (
                        <SelectItem key={autor} value={autor}>
                          {autor}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    Puedes combinar la búsqueda por texto con un autor específico.
                  </p>
                </div>
              )}

              {borrador.campos.includes("genero") && (
                <div className="space-y-2">
                  <Label htmlFor="filtro-genero">Género</Label>
                  <Select
                    value={borrador.genero === "" ? TODOS_LOS_GENEROS : borrador.genero}
                    onValueChange={(valor) =>
                      actualizar({ genero: valor === TODOS_LOS_GENEROS ? "" : valor })
                    }
                  >
                    <SelectTrigger id="filtro-genero">
                      <SelectValue placeholder="Todos los géneros" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={TODOS_LOS_GENEROS}>Todos los géneros</SelectItem>
                      {generosOpciones.map((genero) => (
                        <SelectItem key={genero} value={genero}>
                          {genero}
                        </SelectItem>
                      ))}
                      <SelectItem value={SIN_GENERO}>Sin género</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {borrador.campos.includes("capitulos") && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>Capítulos</Label>
                    <div
                      role="group"
                      aria-label="Tipo de filtro de capítulos"
                      className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/50 p-1"
                    >
                      {MODOS_CAPITULOS.map(({ valor, etiqueta }) => {
                        const activo = borrador.capitulosModo === valor;
                        return (
                          <button
                            key={valor}
                            type="button"
                            aria-pressed={activo}
                            onClick={() => actualizar({ capitulosModo: valor })}
                            className={cn(
                              "rounded-lg px-2 py-2 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              activo
                                ? "bg-card text-ink shadow-[0_4px_10px_-6px_rgba(24,22,20,0.4)]"
                                : "text-muted-foreground hover:text-ink",
                            )}
                          >
                            {etiqueta}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {borrador.capitulosModo === "rango" ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="filtro-capitulos-min"
                            className="text-xs font-semibold text-muted-foreground"
                          >
                            Mínimo
                          </Label>
                          <Input
                            id="filtro-capitulos-min"
                            type="text"
                            inputMode="numeric"
                            value={borrador.capitulosMin}
                            onChange={(evento) =>
                              actualizar({ capitulosMin: soloDigitos(evento.target.value) })
                            }
                            placeholder="0"
                            aria-invalid={Boolean(errorRango)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="filtro-capitulos-max"
                            className="text-xs font-semibold text-muted-foreground"
                          >
                            Máximo
                          </Label>
                          <Input
                            id="filtro-capitulos-max"
                            type="text"
                            inputMode="numeric"
                            value={borrador.capitulosMax}
                            onChange={(evento) =>
                              actualizar({ capitulosMax: soloDigitos(evento.target.value) })
                            }
                            placeholder="Sin límite"
                            aria-invalid={Boolean(errorRango)}
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Se incluyen los capítulos dentro del rango (ambos extremos cuentan).
                      </p>
                      {errorRango && (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {errorRango}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="filtro-capitulos-valor"
                        className="text-xs font-semibold text-muted-foreground"
                      >
                        {borrador.capitulosModo === "mayor"
                          ? "Capítulos mayores que"
                          : "Capítulos menores que"}
                      </Label>
                      <Input
                        id="filtro-capitulos-valor"
                        type="text"
                        inputMode="numeric"
                        value={borrador.capitulosValor}
                        onChange={(evento) =>
                          actualizar({ capitulosValor: soloDigitos(evento.target.value) })
                        }
                        placeholder="Ej.: 24"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        {borrador.capitulosModo === "mayor"
                          ? "Solo se muestran elementos con más capítulos que ese número."
                          : "Solo se muestran elementos con menos capítulos que ese número."}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Orden */}
          <section aria-labelledby="titulo-ordenar" className="space-y-4">
            <h3
              id="titulo-ordenar"
              className="text-sm font-bold tracking-[-0.01em] text-ink"
            >
              Ordenar
            </h3>

            <div className="space-y-2">
              <Label htmlFor="filtro-orden-campo">Ordenar por</Label>
              <Select
                value={borrador.ordenCampo}
                onValueChange={(valor) =>
                  actualizar({ ordenCampo: valor as CampoFiltro })
                }
              >
                <SelectTrigger id="filtro-orden-campo">
                  <SelectValue placeholder="Campo de orden" />
                </SelectTrigger>
                <SelectContent>
                  {borrador.campos.map((campo) => (
                    <SelectItem key={campo} value={campo}>
                      {ETIQUETA_CAMPO[campo]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                Por defecto se usa el primer campo seleccionado arriba.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Dirección</Label>
              <div
                role="group"
                aria-label="Dirección de orden"
                className="grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  aria-pressed={borrador.ordenDireccion === "asc"}
                  onClick={() => actualizar({ ordenDireccion: "asc" })}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    borrador.ordenDireccion === "asc"
                      ? "border-ink/15 bg-ink text-[#fffaf3]"
                      : "border-border bg-card/60 text-muted-foreground hover:border-ink/15 hover:text-ink",
                  )}
                >
                  <ArrowUpNarrowWide className="size-4" aria-hidden="true" />
                  Menor a mayor
                </button>
                <button
                  type="button"
                  aria-pressed={borrador.ordenDireccion === "desc"}
                  onClick={() => actualizar({ ordenDireccion: "desc" })}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    borrador.ordenDireccion === "desc"
                      ? "border-ink/15 bg-ink text-[#fffaf3]"
                      : "border-border bg-card/60 text-muted-foreground hover:border-ink/15 hover:text-ink",
                  )}
                >
                  <ArrowDownWideNarrow className="size-4" aria-hidden="true" />
                  Mayor a menor
                </button>
              </div>
            </div>
          </section>

          {/* Visualización */}
          <section aria-labelledby="titulo-visualizacion" className="space-y-3">
            <h3
              id="titulo-visualizacion"
              className="text-sm font-bold tracking-[-0.01em] text-ink"
            >
              Visualización
            </h3>
            <div role="group" aria-label="Tipo de visualización" className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={borrador.vista === "cuadricula"}
                onClick={() => actualizar({ vista: "cuadricula" })}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  borrador.vista === "cuadricula"
                    ? "border-coral/40 bg-coral/10 text-coral-dark"
                    : "border-border bg-card/60 text-muted-foreground hover:border-ink/15 hover:text-ink",
                )}
              >
                <LayoutGrid className="size-4" aria-hidden="true" />
                Cuadrícula
              </button>
              <button
                type="button"
                aria-pressed={borrador.vista === "lista"}
                onClick={() => actualizar({ vista: "lista" })}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  borrador.vista === "lista"
                    ? "border-coral/40 bg-coral/10 text-coral-dark"
                    : "border-border bg-card/60 text-muted-foreground hover:border-ink/15 hover:text-ink",
                )}
              >
                <ListIcon className="size-4" aria-hidden="true" />
                Lista
              </button>
            </div>
          </section>
        </div>

        <SheetFooter className="border-t border-border/70 bg-card">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Resultados con estos ajustes</span>
            <span className="font-bold text-ink tabular-nums">
              {errorRango ? "—" : `${cantidadResultados} de ${items.length}`}
            </span>
          </div>
          <div className="flex gap-2.5">
            <Button type="button" variant="outline" onClick={limpiar} className="flex-1">
              Restablecer
            </Button>
            <Button
              type="button"
              onClick={aplicar}
              disabled={Boolean(errorRango)}
              className="flex-[1.35]"
            >
              <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
              Aplicar filtros
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
