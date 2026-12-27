import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_12px_24px_-12px_rgba(230,92,54,0.9)] hover:bg-coral-dark active:translate-y-px",
        dark: "bg-ink text-[#fffaf5] shadow-[0_12px_24px_-14px_rgba(24,22,20,0.9)] hover:bg-ink-soft active:translate-y-px",
        outline:
          "border border-border bg-card/70 text-foreground hover:border-ink/20 hover:bg-card active:translate-y-px",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[#e4dccf] active:translate-y-px",
        ghost: "text-foreground hover:bg-ink/[0.06] active:bg-ink/[0.09]",
        destructive:
          "bg-destructive text-destructive-foreground shadow-[0_12px_24px_-14px_rgba(197,61,47,0.8)] hover:bg-[#ad3125] active:translate-y-px",
        link: "rounded-md text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 gap-1.5 px-3.5 text-[13px]",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-10",
        iconSm: "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
