import { LoaderCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Brand } from "@/components/Brand";
import { LoginPage } from "@/components/LoginPage";
import { Toaster } from "@/components/ui/sonner";
import { useUsuarioActual } from "@/hooks/useAuth";

export default function App() {
  const { usuario, cargando } = useUsuarioActual();

  return (
    <>
      {cargando ? (
        <div className="grid min-h-dvh place-items-center bg-background">
          <div className="flex flex-col items-center gap-5">
            <Brand size="lg" />
            <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin text-coral" aria-hidden="true" />
              Preparando tu biblioteca…
            </span>
          </div>
        </div>
      ) : usuario ? (
        <AppShell usuario={usuario} />
      ) : (
        <LoginPage />
      )}
      <Toaster />
    </>
  );
}
