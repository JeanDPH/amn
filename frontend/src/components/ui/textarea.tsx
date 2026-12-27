import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-[112px] w-full rounded-xl border border-input bg-card px-3.5 py-3 text-sm leading-relaxed text-foreground shadow-[inset_0_1px_2px_rgba(24,22,20,0.04)] transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground/65 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/10",
        className,
      )}
      {...props}
    />
  );
}
