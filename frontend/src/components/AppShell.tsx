import { AlertTriangle, LoaderCircle, Menu, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Brand } from "@/components/Brand";
import { DataView } from "@/components/DataView";
import { ListView } from "@/components/ListView";
import { SidebarContenido } from "@/components/Sidebar";
import { UserView } from "@/components/UserView";
import { WelcomeView } from "@/components/WelcomeView";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useBiblioteca } from "@/hooks/useLibrary";
import { cn } from "@/lib/utils";
import type { Usuario, Vista } from "@/types";

export function AppShell({ usuario }: { usuario: Usuario }) {
  const [vista, setVista] = useState<Vista>({ tipo: "bienvenida" });
  const [menuColapsado, setMenuColapsado] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const bibliotecaQuery = useBiblioteca();
  const biblioteca = bibliotecaQuery.data;

  const listaActiva = vista.tipo === "lista"
    ? biblioteca?.listas.find((lista) => lista.id === vista.listaId) ?? null
    : null;

  const tituloPagina =
    vista.tipo === "lista"
      ? (listaActiva?.nombre ?? "Lista")
      : vista.tipo === "usuario"
        ? "Usuario"
        : vista.tipo === "datos"
          ? "Datos"
          : "Inicio";

  useEffect(() => {
    document.title = `AMN · ${tituloPagina}`;
  }, [tituloPagina]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [vista]);

  function navegar(nuevaVista: Vista) {
    setVista(nuevaVista);
    setMenuMovilAbierto(false);
  }

  function alternarMenuEscritorio() {
    setMenuColapsado((colapsado) => !colapsado);
  }

  function renderizarContenido() {
    if (bibliotecaQuery.isPending) {
      return (
        <div className="grid min-h-[60dvh] place-items-center">
          <div className="flex flex-col items-center gap-3 text-sm font-medium text-muted-foreground">
            <LoaderCircle className="size-6 animate-spin text-coral" aria-hidden="true" />
            Cargando tu biblioteca…
          </div>
        </div>
      );
    }

    if (bibliotecaQuery.isError || !biblioteca) {
      return (
        <div className="mx-auto mt-16 max-w-md rounded-[28px] border border-border bg-card p-7 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <h1 className="font-display mt-4 text-3xl text-ink">No se pudo cargar tu biblioteca</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Revisa que tu navegador permita usar el almacenamiento local e inténtalo de nuevo.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void bibliotecaQuery.refetch()}
            className="mt-5"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Reintentar
          </Button>
        </div>
      );
    }

    switch (vista.tipo) {
      case "bienvenida":
        return <WelcomeView nombreUsuario={usuario.nombreUsuario} />;
      case "lista": {
        if (!listaActiva) {
          return <WelcomeView nombreUsuario={usuario.nombreUsuario} />;
        }
        return (
          <ListView
            key={listaActiva.id}
            lista={listaActiva}
            generosPersonalizados={biblioteca.generosPersonalizados}
          />
        );
      }
      case "usuario":
        return <UserView usuario={usuario} />;
      case "datos":
        return <DataView biblioteca={biblioteca} />;
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      {/* Menú lateral fijo en escritorio */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden overflow-hidden border-r border-white/[0.06] bg-ink transition-[width] duration-300 ease-out lg:block",
          menuColapsado ? "w-[84px]" : "w-[280px]",
        )}
        data-testid="sidebar-escritorio"
        data-colapsado={menuColapsado}
      >
        {biblioteca && (
          <SidebarContenido
            usuario={usuario}
            biblioteca={biblioteca}
            vista={vista}
            colapsado={menuColapsado}
            onRetraer={alternarMenuEscritorio}
            onExpandir={() => setMenuColapsado(false)}
            onNavegar={navegar}
          />
        )}
      </aside>

      {/* Menú desplegable en móvil y tablet */}
      <Sheet open={menuMovilAbierto} onOpenChange={setMenuMovilAbierto}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[304px] max-w-[88vw] gap-0 border-r-0 bg-ink p-0"
          data-testid="menu-movil"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Menú de navegación</SheetTitle>
            <SheetDescription>Listas y ajustes de tu biblioteca.</SheetDescription>
          </SheetHeader>
          {biblioteca && (
            <SidebarContenido
              usuario={usuario}
              biblioteca={biblioteca}
              vista={vista}
              colapsado={false}
              onRetraer={() => setMenuMovilAbierto(false)}
              onNavegar={navegar}
            />
          )}
        </SheetContent>
      </Sheet>

      {/* Contenido */}
      <div
        className={cn(
          "flex min-h-dvh min-w-0 flex-col transition-[padding-left] duration-300 ease-out",
          menuColapsado ? "lg:pl-[84px]" : "lg:pl-[280px]",
        )}
      >
        {/* Barra superior móvil */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/70 bg-background/85 px-4 py-3 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            onClick={() => setMenuMovilAbierto(true)}
            aria-label="Abrir menú"
            title="Abrir menú"
            data-testid="boton-abrir-menu"
            className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card text-ink shadow-[0_8px_18px_-14px_rgba(24,22,20,0.5)] transition-colors outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-coral"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>

          <Brand size="sm" />

          <span
            className="grid size-10 place-items-center rounded-xl border border-border bg-card text-[13px] font-extrabold text-ink"
            aria-label={`Sesión de ${usuario.nombreUsuario}`}
            title={usuario.nombreUsuario}
          >
            {usuario.nombreUsuario.slice(0, 1).toUpperCase()}
          </span>
        </header>

        <main className="flex-1">
          <div className="mx-auto w-full max-w-[1440px] px-4 pt-6 pb-10 sm:px-6 sm:pt-8 lg:px-9 lg:pt-10 xl:px-12">
            {renderizarContenido()}
          </div>
        </main>
      </div>
    </div>
  );
}
