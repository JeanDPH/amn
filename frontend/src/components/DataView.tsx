import { Database, Download, FileSpreadsheet, HardDrive, Info } from "lucide-react";
import { toast } from "sonner";
import { getListaIcono } from "@/components/listaIcons";
import { Button } from "@/components/ui/button";
import { descargarArchivo, generarCsvBiblioteca, nombreArchivoCsv } from "@/lib/csv";
import type { Biblioteca } from "@/types";

interface DataViewProps {
  biblioteca: Biblioteca;
}

const COLUMNAS_CSV = [
  "Lista",
  "Nombre",
  "Autor",
  "Género",
  "Capítulos",
  "Sinopsis",
  "Fecha de actualización",
  "Imagen",
];

export function DataView({ biblioteca }: DataViewProps) {
  const totalItems = biblioteca.listas.reduce((total, lista) => total + lista.items.length, 0);
  const nombreArchivo = nombreArchivoCsv();

  function exportarCsv() {
    const contenido = generarCsvBiblioteca(biblioteca);
    descargarArchivo(nombreArchivo, contenido);
    toast.success("CSV exportado", {
      description:
        totalItems === 0
          ? "Aún no hay elementos: el archivo solo incluye los encabezados."
          : `Se exportaron ${totalItems} ${totalItems === 1 ? "elemento" : "elementos"} de tus ${biblioteca.listas.length} listas.`,
    });
  }

  return (
    <section aria-labelledby="titulo-datos" className="pb-8">
      <header className="amn-rise">
        <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.2em] text-coral uppercase">
          <span className="h-px w-6 bg-coral" />
          Ajustes · Datos
        </p>
        <h1
          id="titulo-datos"
          className="font-display mt-3 text-[3.2rem] leading-[0.9] tracking-[-0.02em] text-ink sm:text-[3.9rem]"
        >
          Datos<span className="text-coral">.</span>
        </h1>
        <p className="mt-3 max-w-[560px] text-sm leading-relaxed text-muted-foreground">
          Lleva tu biblioteca contigo. Descarga un archivo CSV con todas tus listas y sus
          elementos para abrirlo en Excel, Numbers o Google Sheets.
        </p>
      </header>

      <div className="amn-rise mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_310px] lg:gap-6" style={{ animationDelay: "80ms" }}>
        {/* Exportación */}
        <div className="overflow-hidden rounded-[28px] border border-border/85 bg-card shadow-[0_24px_50px_-42px_rgba(24,22,20,0.5)]">
          <div className="relative overflow-hidden bg-ink px-6 py-7 text-[#fffaf3] sm:px-8 sm:py-8">
            <div
              className="pointer-events-none absolute inset-0 opacity-80"
              style={{
                backgroundImage:
                  "radial-gradient(70% 90% at 100% 0%, rgba(230,92,54,0.32) 0%, transparent 70%), radial-gradient(60% 70% at 0% 100%, rgba(142,164,138,0.18) 0%, transparent 70%)",
              }}
              aria-hidden="true"
            />
            <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] text-[#fffaf3]/50 uppercase">
                  <FileSpreadsheet className="size-3.5 text-coral" aria-hidden="true" />
                  Archivo CSV
                </p>
                <h2 className="font-display mt-3 text-[2.2rem] leading-[0.95] tracking-[-0.015em] text-[#fffaf3] sm:text-[2.5rem]">
                  Exporta tu biblioteca
                </h2>
                <p className="mt-2.5 max-w-[420px] text-sm leading-relaxed text-[#fffaf3]/58">
                  Un solo archivo con las tres listas, sus elementos y todas sus etiquetas.
                </p>
              </div>
              <span className="grid size-16 shrink-0 place-items-center rounded-[22px] border border-white/12 bg-white/[0.07] text-[#fffaf3] sm:size-[72px]">
                <Database className="size-7" strokeWidth={1.7} aria-hidden="true" />
              </span>
            </div>
          </div>

          <div className="space-y-6 p-5 sm:p-7">
            <div>
              <h3 className="text-sm font-bold tracking-[-0.01em] text-ink">
                Contenido de la exportación
              </h3>
              <div className="mt-3 overflow-hidden rounded-2xl border border-border/80">
                {biblioteca.listas.map((lista, indice) => {
                  const Icono = getListaIcono(lista.tipo);
                  return (
                    <div
                      key={lista.id}
                      className={`flex items-center gap-3 px-4 py-3.5 ${
                        indice > 0 ? "border-t border-border/70" : ""
                      }`}
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-ink/70">
                        <Icono className="size-[17px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">{lista.nombre}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {lista.items.length === 0
                            ? "Sin elementos por ahora"
                            : `${lista.items.length} ${lista.items.length === 1 ? "elemento" : "elementos"}`}
                        </p>
                      </div>
                      <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-secondary px-2.5 text-xs font-bold text-ink/75 tabular-nums">
                        {lista.items.length}
                      </span>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-background/50 px-4 py-3">
                  <span className="text-xs font-bold tracking-[0.1em] text-muted-foreground uppercase">
                    Total a exportar
                  </span>
                  <span className="text-sm font-extrabold text-ink tabular-nums" data-testid="total-exportar">
                    {totalItems} {totalItems === 1 ? "elemento" : "elementos"}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold tracking-[-0.01em] text-ink">
                Columnas incluidas
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {COLUMNAS_CSV.map((columna) => (
                  <span
                    key={columna}
                    className="rounded-full bg-secondary/80 px-2.5 py-1 text-[11px] font-semibold text-ink/65"
                  >
                    {columna}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                <Download className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate font-medium text-ink/70">{nombreArchivo}</span>
              </p>
              <Button
                type="button"
                size="lg"
                onClick={exportarCsv}
                className="h-12 rounded-2xl px-6"
                data-testid="boton-exportar-csv"
              >
                <Download className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
                Exportar CSV
              </Button>
            </div>
          </div>
        </div>

        {/* Nota informativa */}
        <aside className="h-fit rounded-[28px] border border-border/80 bg-card/60 p-5 sm:p-6">
          <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-ink/70">
            <HardDrive className="size-5" aria-hidden="true" />
          </span>
          <h2 className="font-display mt-4 text-[1.7rem] leading-none text-ink">
            ¿Dónde viven tus datos?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Por ahora, tus listas, tu usuario y tus imágenes se guardan en el{" "}
            <span className="font-semibold text-ink/80">almacenamiento local</span> de este
            navegador. No se envían a ningún servidor.
          </p>
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border/80 bg-background/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden="true" />
            <p>
              Si borras los datos del navegador o cambias de dispositivo, tus listas no
              estarán disponibles. Exporta un CSV si quieres conservar una copia.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
