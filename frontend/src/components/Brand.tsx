import { cn } from "@/lib/utils";

interface BrandProps {
  /** "light" = texto oscuro para fondos claros; "dark" = texto claro para fondos oscuros. */
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const tamanos = {
  sm: { marca: "size-8 rounded-[10px] text-[21px]", texto: "text-[17px]", punto: "size-1" },
  md: { marca: "size-10 rounded-[13px] text-[27px]", texto: "text-[21px]", punto: "size-1.5" },
  lg: { marca: "size-12 rounded-[15px] text-[32px]", texto: "text-[25px]", punto: "size-1.5" },
};

export function Brand({ tone = "light", size = "md", className }: BrandProps) {
  const t = tamanos[size];
  return (
    <span className={cn("inline-flex items-center gap-3 select-none", className)}>
      <span
        className={cn(
          "relative grid shrink-0 place-items-center bg-coral text-white shadow-[0_10px_24px_-10px_rgba(230,92,54,0.9)]",
          t.marca,
        )}
        aria-hidden="true"
      >
        <span className="font-display -mt-0.5 translate-x-[-1px] text-[1em] leading-none italic">
          A
        </span>
        <span
          className={cn(
            "absolute right-[6px] bottom-[6px] rounded-full",
            t.punto,
            tone === "dark" ? "bg-ink/80" : "bg-[#5a1b0a]/70",
          )}
        />
      </span>
      <span
        className={cn(
          "font-extrabold tracking-[0.2em]",
          t.texto,
          tone === "dark" ? "text-[#fffaf3]" : "text-ink",
        )}
      >
        AMN
      </span>
    </span>
  );
}
