import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold leading-4 tracking-[0.2px] transition-colors",
  {
    variants: {
      variant: {
        healer: "border-warm-stone bg-sage-tint text-sage-deep",
        ally: "border-warm-stone bg-sunrise-tint text-sunrise-deep",
        celebration:
          "border-transparent bg-sunrise text-charcoal ring-4 ring-sunrise-tint",
        neutral: "border-warm-stone bg-surface-container text-slate-muted",
        danger: "border-terracotta/25 bg-terracotta-tint text-terracotta-deep",
      },
    },
    defaultVariants: {
      variant: "healer",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
