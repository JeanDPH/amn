import {
  CalendarClock,
  Check,
  ImagePlus,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { ItemCover } from "@/components/ItemCover";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAgregarItem, useBiblioteca, useEditarItem } from "@/hooks/useLibrary";
import {
  INFO_LISTA,
  OPCION_AGREGAR_GENERO,
  SIN_GENERO,
} from "@/lib/constants";
import { fechaHoyLegible, formatearFecha } from "@/lib/dates";
import { procesarImagen } from "@/lib/image";
import {
  esGeneroPredefinido,
  normalizarTexto,
  obtenerGenerosDisponibles,
  soloLetras,
  tieneLetras,
} from "@/lib/library";
import { cn } from "@/lib/utils";
import type { Item, ItemInput, Lista } from "@/types";

interface ItemFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lista: Lista;
  item: Item | null;
}

interface ErroresFormulario {
  nombre?: string;
  autor?: string;
  genero?: string;
  capitulos?: string;
  imagen?: string;
}

function tituloDialogo(lista: Lista, esEdicion: boolean): string {
  const info = INFO_LISTA[lista.tipo];
  if (esEdicion) return `Editar ${info.singular}`;
  return `${lista.tipo === "novela" ? "Nueva" : "Nuevo"} ${info.singular}`;
}

function mensajeError(error: unknown): string {
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return "No hay espacio suficiente en este navegador. Prueba con una imagen más pequeña o elimina algún elemento.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "No se pudo guardar. Inténtalo de nuevo.";
}

/**
 * Envoltorio: el formulario solo se monta cuando el diálogo está abierto.
 * Así los campos se reinician solos en cada apertura.
 */
export function ItemFormDialog({ open, onOpenChange, lista, item }: ItemFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <FormularioItem lista={lista} item={item} onOpenChange={onOpenChange} />
      )}
    </Dialog>
  );
}

function FormularioItem({
  lista,
  item,
  onOpenChange,
}: {
  lista: Lista;
  item: Item | null;
  onOpenChange: (open: boolean) => void;
}) {
  const esEdicion = item !== null;
  const info = INFO_LISTA[lista.tipo];
  const deLaLista = info.articulo === "el" ? "del" : "de la";

  const bibliotecaQuery = useBiblioteca();
  const agregarItem = useAgregarItem();
  const editarItem = useEditarItem();
  const guardando = agregarItem.isPending || editarItem.isPending;

  const generosDisponibles = obtenerGenerosDisponibles(
    bibliotecaQuery.data?.listas.flatMap((l) => l.items) ?? [],
    bibliotecaQuery.data?.generosPersonalizados ?? [],
  );
  const generosPersonalizados = generosDisponibles.filter(
    (genero) => !esGeneroPredefinido(genero),
  );

  const [nombre, setNombre] = useState(item?.nombre ?? "");
  const [autor, setAutor] = useState(item?.autor ?? "");
  const [generoSeleccion, setGeneroSeleccion] = useState<string>(
    item ? (item.genero ?? SIN_GENERO) : SIN_GENERO,
  );
  const [generoPersonalizado, setGeneroPersonalizado] = useState("");
  const [capitulos, setCapitulos] = useState(item ? String(item.capitulos) : "");
  const [sinopsis, setSinopsis] = useState(item?.sinopsis ?? "");
  const [imagen, setImagen] = useState<string | null>(item?.imagen ?? null);
  const [procesandoImagen, setProcesandoImagen] = useState(false);
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  const inputArchivoRef = useRef<HTMLInputElement>(null);

  const agregandoGenero = generoSeleccion === OPCION_AGREGAR_GENERO;
  const capitulosCambiaron = esEdicion
    ? Number(capitulos) !== item.capitulos
    : true;

  const itemVistaPrevia: Item = {
    id: item?.id ?? "vista-previa",
    nombre: nombre.trim() || info.singular,
    autor: autor.trim() || "Autor",
    genero: null,
    capitulos: 1,
    sinopsis: null,
    imagen,
    fechaActualizacion: item?.fechaActualizacion ?? new Date().toISOString(),
  };

  function limpiarError(campo: keyof ErroresFormulario) {
    setErrores((previos) => {
      if (!previos[campo]) return previos;
      const copia = { ...previos };
      delete copia[campo];
      return copia;
    });
    if (errorGeneral) setErrorGeneral(null);
  }

  async function manejarArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;

    limpiarError("imagen");
    setProcesandoImagen(true);
    try {
      const dataUrl = await procesarImagen(archivo);
      setImagen(dataUrl);
    } catch (error) {
      setErrores((previos) => ({
        ...previos,
        imagen: error instanceof Error ? error.message : "No se pudo procesar la imagen.",
      }));
    } finally {
      setProcesandoImagen(false);
    }
  }

  function manejarCambioOpen(siguiente: boolean) {
    if (!siguiente && (guardando || procesandoImagen)) return;
    onOpenChange(siguiente);
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (guardando || procesandoImagen) return;

    const nuevosErrores: ErroresFormulario = {};
    const nombreLimpio = nombre.trim();
    const autorLimpio = autor.trim();

    if (nombreLimpio === "") {
      nuevosErrores.nombre = "El nombre es obligatorio.";
    } else if (!tieneLetras(nombreLimpio)) {
      nuevosErrores.nombre = "El nombre debe incluir al menos una letra.";
    }

    if (autorLimpio === "") {
      nuevosErrores.autor = "El autor es obligatorio.";
    }

    let generoFinal: string | null = null;
    let nuevoGenero: string | null = null;

    if (agregandoGenero) {
      const texto = soloLetras(generoPersonalizado).trim();
      if (texto === "") {
        nuevosErrores.genero = "Escribe un género o elige otra opción.";
      } else {
        const existente = generosDisponibles.find(
          (genero) => normalizarTexto(genero) === normalizarTexto(texto),
        );
        generoFinal = existente ?? texto;
        nuevoGenero = existente ? null : texto;
      }
    } else if (generoSeleccion === SIN_GENERO) {
      generoFinal = null;
    } else {
      generoFinal = generoSeleccion;
    }

    const capitulosTexto = capitulos.trim();
    const capitulosNumero = Number(capitulosTexto);
    if (capitulosTexto === "") {
      nuevosErrores.capitulos = "Los capítulos son obligatorios.";
    } else if (!Number.isInteger(capitulosNumero) || capitulosNumero < 1) {
      nuevosErrores.capitulos = "Escribe un número entero mayor o igual a 1.";
    } else if (capitulosNumero > 99999) {
      nuevosErrores.capitulos = "El máximo permitido es 99999.";
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const datos: ItemInput = {
      nombre: nombreLimpio,
      autor: autorLimpio,
      genero: generoFinal,
      capitulos: capitulosNumero,
      sinopsis: sinopsis.trim() === "" ? null : sinopsis.trim(),
      imagen,
    };

    try {
      if (esEdicion && item) {
        await editarItem.mutateAsync({
          itemId: item.id,
          datos,
          nuevoGenero,
        });
        toast.success("Cambios guardados", {
          description: `${item.nombre} se actualizó correctamente.`,
        });
      } else {
        await agregarItem.mutateAsync({
          listaId: lista.id,
          datos,
          nuevoGenero,
        });
        toast.success(`${nombreLimpio} se agregó a ${lista.nombre}`, {
          description: "Ya puedes verlo en tu lista.",
        });
      }
      onOpenChange(false);
    } catch (error) {
      const mensaje = mensajeError(error);
      setErrorGeneral(mensaje);
      toast.error("No se pudo guardar", { description: mensaje });
    }
  }

  return (
    <DialogContent
      className="max-w-[760px]"
      onOpenAutoFocus={(evento) => {
        // En móvil evitamos que el teclado aparezca automáticamente.
        if (window.matchMedia("(max-width: 639px)").matches) evento.preventDefault();
      }}
      onEscapeKeyDown={(evento) => {
        if (guardando || procesandoImagen) evento.preventDefault();
      }}
      onPointerDownOutside={(evento) => {
        if (guardando || procesandoImagen) evento.preventDefault();
      }}
    >
      <DialogHeader>
        <DialogTitle>{tituloDialogo(lista, esEdicion)}</DialogTitle>
        <DialogDescription>
          {esEdicion
            ? `Actualiza los datos ${deLaLista} ${info.singular}. Todos los campos son obligatorios salvo género y sinopsis.`
            : `Completa los datos ${deLaLista} ${info.singular}. Todos los campos son obligatorios salvo género y sinopsis.`}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={manejarEnvio} noValidate className="space-y-5">
        {errorGeneral && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-destructive/20 bg-destructive/[0.06] px-4 py-3 text-sm font-medium text-destructive"
          >
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive" />
            {errorGeneral}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6">
          {/* Portada */}
          <div className="space-y-2.5">
            <Label>Portada (opcional)</Label>
            <div className="relative mx-auto w-[148px] overflow-hidden rounded-2xl border border-border bg-card shadow-[0_18px_36px_-28px_rgba(24,22,20,0.5)] sm:mx-0 sm:w-full">
              <ItemCover
                item={itemVistaPrevia}
                tipo={lista.tipo}
                className="aspect-[3/4] w-full"
              />
              {procesandoImagen && (
                <div className="absolute inset-0 z-20 grid place-items-center bg-ink/65 text-white backdrop-blur-[2px]">
                  <div className="flex flex-col items-center gap-2 text-xs font-semibold">
                    <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                    Procesando…
                  </div>
                </div>
              )}
            </div>

            <input
              ref={inputArchivoRef}
              id="item-imagen"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="sr-only"
              onChange={manejarArchivo}
            />

            <div className="mx-auto flex w-[148px] items-center gap-2 sm:mx-0 sm:w-full">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={procesandoImagen || guardando}
                onClick={() => inputArchivoRef.current?.click()}
                className="min-w-0 flex-1 px-3"
              >
                <ImagePlus className="size-4" aria-hidden="true" />
                <span className="truncate">{imagen ? "Cambiar" : "Subir imagen"}</span>
              </Button>
              {imagen && (
                <Button
                  type="button"
                  variant="outline"
                  size="iconSm"
                  disabled={procesandoImagen || guardando}
                  onClick={() => {
                    setImagen(null);
                    limpiarError("imagen");
                  }}
                  aria-label="Quitar imagen"
                  title="Quitar imagen"
                  className="size-9 shrink-0 text-muted-foreground hover:border-destructive/30 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              )}
            </div>

            <p className="mx-auto max-w-[148px] text-center text-[11px] leading-relaxed text-muted-foreground/80 sm:mx-0 sm:max-w-none sm:text-left">
              JPG, PNG, WEBP o GIF. Máximo 8 MB. Se recorta a formato vertical.
            </p>
            {errores.imagen && (
              <p role="alert" className="text-center text-xs font-medium text-destructive sm:text-left">
                {errores.imagen}
              </p>
            )}
          </div>

          {/* Datos principales */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="item-nombre">
                Nombre <span className="text-coral">*</span>
              </Label>
              <Input
                id="item-nombre"
                name="nombre"
                value={nombre}
                onChange={(evento) => {
                  setNombre(evento.target.value);
                  limpiarError("nombre");
                }}
                placeholder={`Nombre ${deLaLista} ${info.singular}`}
                maxLength={100}
                autoComplete="off"
                autoFocus
                aria-invalid={Boolean(errores.nombre)}
                aria-describedby={errores.nombre ? "error-nombre" : undefined}
              />
              {errores.nombre && (
                <p id="error-nombre" className="text-xs font-medium text-destructive">
                  {errores.nombre}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="item-autor">
                Autor <span className="text-coral">*</span>
              </Label>
              <Input
                id="item-autor"
                name="autor"
                value={autor}
                onChange={(evento) => {
                  setAutor(evento.target.value);
                  limpiarError("autor");
                }}
                placeholder="Nombre del autor"
                maxLength={90}
                autoComplete="off"
                aria-invalid={Boolean(errores.autor)}
                aria-describedby={errores.autor ? "error-autor" : undefined}
              />
              {errores.autor && (
                <p id="error-autor" className="text-xs font-medium text-destructive">
                  {errores.autor}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[440px]:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="item-genero">Género</Label>
                <Select
                  value={generoSeleccion}
                  onValueChange={(valor) => {
                    setGeneroSeleccion(valor);
                    limpiarError("genero");
                    if (valor !== OPCION_AGREGAR_GENERO) setGeneroPersonalizado("");
                  }}
                >
                  <SelectTrigger
                    id="item-genero"
                    aria-invalid={Boolean(errores.genero)}
                    aria-describedby={errores.genero ? "error-genero" : undefined}
                  >
                    <SelectValue placeholder="Elige un género" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Predefinidos</SelectLabel>
                      {generosDisponibles
                        .filter((genero) => esGeneroPredefinido(genero))
                        .map((genero) => (
                          <SelectItem key={genero} value={genero}>
                            {genero}
                          </SelectItem>
                        ))}
                    </SelectGroup>

                    {generosPersonalizados.length > 0 && (
                      <>
                        <SelectSeparator />
                        <SelectGroup>
                          <SelectLabel>Personalizados</SelectLabel>
                          {generosPersonalizados.map((genero) => (
                            <SelectItem key={genero} value={genero}>
                              {genero}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </>
                    )}

                    <SelectSeparator />
                    <SelectItem value={OPCION_AGREGAR_GENERO}>Agregar género…</SelectItem>
                    <SelectItem value={SIN_GENERO}>Nulo (sin género)</SelectItem>
                  </SelectContent>
                </Select>

                {agregandoGenero && (
                  <div className="space-y-1.5 pt-1">
                    <Label
                      htmlFor="item-genero-personalizado"
                      className="text-xs font-semibold text-muted-foreground"
                    >
                      Nuevo género
                    </Label>
                    <Input
                      id="item-genero-personalizado"
                      name="generoPersonalizado"
                      value={generoPersonalizado}
                      onChange={(evento) => {
                        setGeneroPersonalizado(soloLetras(evento.target.value).slice(0, 24));
                        limpiarError("genero");
                      }}
                      placeholder="Ej.: Fantasía"
                      autoComplete="off"
                      autoFocus
                      aria-invalid={Boolean(errores.genero)}
                      aria-describedby="ayuda-genero"
                      className="h-10"
                    />
                    <p id="ayuda-genero" className="text-[11px] leading-relaxed text-muted-foreground">
                      Solo letras, sin espacios ni números.
                    </p>
                    {errores.genero && (
                      <p id="error-genero" role="alert" className="text-xs font-medium text-destructive">
                        {errores.genero}
                      </p>
                    )}
                  </div>
                )}

                {!agregandoGenero && errores.genero && (
                  <p id="error-genero" role="alert" className="text-xs font-medium text-destructive">
                    {errores.genero}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-capitulos">
                  Capítulos <span className="text-coral">*</span>
                </Label>
                <Input
                  id="item-capitulos"
                  name="capitulos"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={capitulos}
                  onChange={(evento) => {
                    setCapitulos(evento.target.value.replace(/\D/g, "").slice(0, 5));
                    limpiarError("capitulos");
                  }}
                  placeholder="Ej.: 12"
                  autoComplete="off"
                  aria-invalid={Boolean(errores.capitulos)}
                  aria-describedby={errores.capitulos ? "error-capitulos" : undefined}
                />
                {errores.capitulos && (
                  <p id="error-capitulos" className="text-xs font-medium text-destructive">
                    {errores.capitulos}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="item-sinopsis">Sinopsis (opcional)</Label>
          <Textarea
            id="item-sinopsis"
            name="sinopsis"
            value={sinopsis}
            onChange={(evento) => setSinopsis(evento.target.value)}
            placeholder="De qué trata la historia…"
            maxLength={1200}
            rows={3}
            className="min-h-[96px] resize-y"
          />
          <p className="text-right text-[11px] text-muted-foreground/70 tabular-nums">
            {sinopsis.length}/1200
          </p>
        </div>

        <DialogFooter className="items-center gap-3 border-t border-border/70 pt-4 sm:justify-between">
          <p className="flex items-center gap-1.5 text-left text-[11px] leading-snug font-medium text-muted-foreground sm:max-w-[46%]">
            <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" />
            {!esEdicion
              ? `Fecha de hoy: ${fechaHoyLegible()}. Se actualizará si cambias los capítulos.`
              : capitulosCambiaron
                ? "La fecha se actualizará al guardar porque cambiaste los capítulos."
                : `Actualizado el ${formatearFecha(item.fechaActualizacion)}. Cambiará si editas los capítulos.`}
          </p>

          <div className="flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="outline"
              disabled={guardando || procesandoImagen}
              onClick={() => manejarCambioOpen(false)}
              className="sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={guardando || procesandoImagen}
              className={cn("min-w-[150px]", guardando && "opacity-80")}
            >
              {guardando ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Guardando…
                </>
              ) : (
                <>
                  <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
                  {esEdicion ? "Guardar cambios" : "Agregar"}
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
