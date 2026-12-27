import { AlertCircle, CheckCircle2, Info, LoaderCircle } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const CONSULTA_MOVIL = "(max-width: 1023px)";

function suscribirMovil(alCambiar: () => void) {
  const consulta = window.matchMedia(CONSULTA_MOVIL);
  consulta.addEventListener("change", alCambiar);
  return () => consulta.removeEventListener("change", alCambiar);
}

function leerEsMovil() {
  return window.matchMedia(CONSULTA_MOVIL).matches;
}

/**
 * En móvil los avisos aparecen arriba para no tapar los botones fijos de los
 * paneles (por ejemplo, «Aplicar filtros»). En escritorio van abajo.
 */
function useEsMovil() {
  return useSyncExternalStore(suscribirMovil, leerEsMovil, () => false);
}

export function Toaster(props: ToasterProps) {
  const esMovil = useEsMovil();

  return (
    <Sonner
      theme="light"
      position={esMovil ? "top-center" : "bottom-center"}
      offset={20}
      mobileOffset={{ top: 80, bottom: 16, left: 16, right: 16 }}
      visibleToasts={esMovil ? 2 : 3}
      icons={{
        success: <CheckCircle2 className="size-[18px] text-[#ff8a66]" aria-hidden="true" />,
        error: <AlertCircle className="size-[18px] text-[#ff9a86]" aria-hidden="true" />,
        info: <Info className="size-[18px] text-[#ff8a66]" aria-hidden="true" />,
        loading: <LoaderCircle className="size-[18px] animate-spin text-[#ff8a66]" aria-hidden="true" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-2xl !border !border-white/10 !bg-ink !px-4 !py-3.5 !font-sans !text-[#fffaf3] !shadow-[0_26px_55px_-22px_rgba(24,22,20,0.65)] !gap-3",
          title: "!text-sm !font-semibold !text-[#fffaf3]",
          description: "!text-xs !leading-relaxed !text-[#fffaf3]/65",
          icon: "!m-0 !size-5 !items-center",
          success: "!border-white/10 !bg-ink",
          error: "!border-[#ff9a86]/20 !bg-[#2c1815]",
        },
      }}
      {...props}
    />
  );
}
