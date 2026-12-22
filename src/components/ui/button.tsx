import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-warm-paper disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-sage text-white shadow-[0_6px_18px_-8px_rgba(79,122,101,0.45)] hover:bg-sage-hover hover:shadow-[0_10px_24px_-10px_rgba(79,122,101,0.5)]",
        secondary:
          "bg-sunrise text-charcoal shadow-[0_6px_18px_-8px_rgba(230,159,69,0.5)] hover:bg-sunrise-hover",
        outline:
          "border border-warm-stone bg-card-surface text-charcoal hover:border-sage/30 hover:bg-sage-tint/40",
        ghost:
          "text-slate-muted hover:bg-surface-container hover:text-charcoal",
        destructive:
          "bg-terracotta text-white hover:opacity-90",
        link: "text-sage underline-offset-4 hover:underline rounded-md active:scale-100",
      },
      size: {
        default: "h-10 px-6 py-2",
        sm: "h-8 px-4 text-xs",
        lg: "h-11 px-7 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
