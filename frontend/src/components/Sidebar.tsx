import {
  ChevronDown,
  Database,
  Menu,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { getListaIcono } from "@/components/listaIcons";
import { cn } from "@/lib/utils";
import { obtenerInicial } from "@/lib/library";
import type { Biblioteca, Usuario, Vista } from "@/types";

interface SidebarContenidoProps {
  usuario: Usuario;
  biblioteca: Biblioteca;
  vista: Vista;
  colapsado: boolean;
  /** En escritorio alterna retraer/expandir; en móvil cierra el panel. */
  onRetraer: () => void;
  /** Solo se usa en escritorio cuando el menú está retraído. */
  onExpandir?: () => void;
  onNavegar: (vista: Vista) => void;
}

const ICONOS_AJUSTES: { vista: "usuario" | "datos"; etiqueta: string; icono: LucideIcon }[] = [
  { vista: "usuario", etiqueta: "Usuario", icono: UserRound },
  { vista: "datos", etiqueta: "Datos", icono: Database },
];

export function SidebarContenido({
  usuario,
  biblioteca,
  vista,
  colapsado,
  onRetraer,
  onExpandir,
  onNavegar,
}: SidebarContenidoProps) {
  const [ajustesAbierto, setAjustesAbierto] = useState(false);

  const enAjustes = vista.tipo === "usuario" || vista.tipo === "datos";
  const mostrarOpciones = ajustesAbierto && !colapsado;

  // Si se entra a Usuario o Datos, mantenemos visible el submenú de Ajustes.
  useEffect(() => {
    if (enAjustes) setAjustesAbierto(true);
  }, [enAjustes]);

  function alternarAjustes() {
    if (colapsado) {
      onExpandir?.();
      setAjustesAbierto(true);
      return;
    }
    setAjustesAbierto((abierto) => !abierto);
  }

  function irALista(listaId: string) {
    onNavegar({ tipo: "lista", listaId });
    setAjustesAbierto(false);
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-ink text-[#fffaf3]">
      {/* Halos decorativos muy sutiles */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-70"
        style={{
          backgroundImage:
            "radial-gradient(90% 80% at 15% 0%, rgba(230,92,54,0.22) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(80% 80% at 100% 100%, rgba(142,164,138,0.16) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      {/* Cabecera: usuario + botón de 3 líneas */}
      <div
        className={cn(
          "relative z-10 flex items-center border-b border-white/[0.07]",
          colapsado ? "flex-col gap-3 px-3 py-4" : "justify-between gap-3 px-4 py-4",
        )}
      >
        <div className={cn("flex min-w-0 items-center gap-3", colapsado && "justify-center")}>
          <span
            className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-[#fffaf3] text-[15px] font-extrabold text-ink shadow-[0_8px_18px_-8px_rgba(0,0,0,0.6)]"
            aria-hidden="true"
          >
            {obtenerInicial(usuario.nombreUsuario)}
          </span>
          {!colapsado && (
            <div className="min-w-0">
              <p
                className="truncate text-[15px] leading-tight font-bold text-[#fffaf3]"
                title={usuario.nombreUsuario}
                data-testid="sidebar-username"
              >
                {usuario.nombreUsuario}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#fffaf3]/45">
                Tu biblioteca
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onRetraer}
          aria-label="Retraer menú"
          title="Retraer menú"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.05] text-[#fffaf3]/80 transition-colors outline-none hover:bg-white/[0.11] hover:text-white focus-visible:ring-2 focus-visible:ring-coral"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Listas */}
      <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-5" aria-label="Listas">
        {colapsado ? (
          <div className="mx-auto mb-4 h-px w-8 bg-white/10" aria-hidden="true" />
        ) : (
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.24em] text-[#fffaf3]/38 uppercase">
            Tus listas
          </p>
        )}

        <ul className="space-y-1.5">
          {biblioteca.listas.map((lista) => {
            const Icono = getListaIcono(lista.tipo);
            const activa = vista.tipo === "lista" && vista.listaId === lista.id;
            const cantidad = lista.items.length;

            return (
              <li key={lista.id}>
                <button
                  type="button"
                  onClick={() => irALista(lista.id)}
                  title={colapsado ? `${lista.nombre} (${cantidad})` : undefined}
                  aria-label={`${lista.nombre}, ${cantidad} ${cantidad === 1 ? "elemento" : "elementos"}`}
                  aria-current={activa ? "page" : undefined}
                  data-testid={`nav-${lista.id}`}
                  className={cn(
                    "group relative flex w-full items-center rounded-2xl text-sm font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-coral",
                    colapsado ? "h-12 justify-center" : "gap-3 px-3 py-3",
                    activa
                      ? "bg-[#fffaf3] text-ink shadow-[0_14px_30px_-18px_rgba(0,0,0,0.9)]"
                      : "text-[#fffaf3]/66 hover:bg-white/[0.06] hover:text-[#fffaf3]",
                  )}
                >
                  <Icono
                    className={cn(
                      "size-[19px] shrink-0 transition-colors",
                      activa ? "text-coral" : "text-[#fffaf3]/50 group-hover:text-[#fffaf3]/85",
                    )}
                    aria-hidden="true"
                  />
                  {!colapsado && (
                    <>
                      <span className="truncate">{lista.nombre}</span>
                      <span
                        className={cn(
                          "ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-bold tabular-nums",
                          activa
                            ? "bg-ink/[0.07] text-ink/70"
                            : "bg-white/[0.07] text-[#fffaf3]/55",
                        )}
                      >
                        {cantidad}
                      </span>
                    </>
                  )}
                  {colapsado && cantidad > 0 && (
                    <span
                      className={cn(
                        "absolute top-2 right-2.5 size-1.5 rounded-full",
                        activa ? "bg-coral" : "bg-coral/80",
                      )}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Ajustes */}
      <div className="relative z-10 border-t border-white/[0.07] p-3">
        <button
          type="button"
          onClick={alternarAjustes}
          aria-expanded={mostrarOpciones}
          aria-controls="ajustes-opciones"
          title={colapsado ? "Ajustes" : undefined}
          data-testid="boton-ajustes"
          className={cn(
            "flex w-full items-center rounded-2xl text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-coral",
            colapsado ? "h-12 justify-center" : "gap-3 px-3 py-3",
            enAjustes || mostrarOpciones
              ? "bg-white/[0.07] text-[#fffaf3]"
              : "text-[#fffaf3]/66 hover:bg-white/[0.06] hover:text-[#fffaf3]",
          )}
        >
          <Settings
            className={cn(
              "size-[19px] shrink-0 transition-transform duration-300",
              (enAjustes || mostrarOpciones) && "text-coral",
              mostrarOpciones && "rotate-45",
            )}
            aria-hidden="true"
          />
          {!colapsado && (
            <>
              <span>Ajustes</span>
              <ChevronDown
                className={cn(
                  "ml-auto size-4 text-[#fffaf3]/40 transition-transform duration-300",
                  mostrarOpciones && "rotate-180",
                )}
                aria-hidden="true"
              />
            </>
          )}
          {colapsado && enAjustes && (
            <span className="absolute top-2 right-2.5 size-1.5 rounded-full bg-coral" aria-hidden="true" />
          )}
        </button>

        <div
          id="ajustes-opciones"
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
            mostrarOpciones ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <div className="relative mt-1 ml-[21px] flex flex-col gap-1 border-l border-white/10 py-1 pl-3">
              {ICONOS_AJUSTES.map(({ vista: tipoVista, etiqueta, icono: Icono }) => {
                const activa = vista.tipo === tipoVista;
                return (
                  <button
                    key={tipoVista}
                    type="button"
                    onClick={() => onNavegar({ tipo: tipoVista })}
                    tabIndex={mostrarOpciones ? 0 : -1}
                    aria-current={activa ? "page" : undefined}
                    data-testid={`nav-${tipoVista}`}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-coral",
                      activa
                        ? "bg-coral/15 text-[#ffe2d8]"
                        : "text-[#fffaf3]/52 hover:bg-white/[0.05] hover:text-[#fffaf3]/90",
                    )}
                  >
                    <Icono
                      className={cn("size-4 shrink-0", activa ? "text-coral" : "text-[#fffaf3]/40")}
                      aria-hidden="true"
                    />
                    {etiqueta}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
