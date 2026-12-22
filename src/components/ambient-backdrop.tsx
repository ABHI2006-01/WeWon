import { cn } from "@/lib/utils";

interface AmbientBackdropProps {
  variant?: "hero" | "auth" | "subtle";
  className?: string;
}

export function AmbientBackdrop({
  variant = "hero",
  className,
}: AmbientBackdropProps) {
  if (variant === "auth") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden",
          className
        )}
      >
        <div className="absolute left-1/2 top-1/4 h-[340px] w-[340px] -translate-x-[72%] rounded-full bg-sage/10 blur-[88px]" />
        <div className="absolute left-1/2 bottom-1/4 h-[300px] w-[300px] -translate-x-[15%] rounded-full bg-sunrise/12 blur-[88px]" />
      </div>
    );
  }

  if (variant === "subtle") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden",
          className
        )}
      >
        <div className="absolute left-1/2 top-12 h-[280px] w-[420px] -translate-x-1/2 rounded-full bg-sage/8 blur-[90px]" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
    >
      <div className="absolute -left-20 top-8 h-[380px] w-[380px] rounded-full bg-sage/10 blur-[96px] sm:left-[6%] sm:h-[440px] sm:w-[440px]" />
      <div className="absolute -right-24 top-28 h-[360px] w-[360px] rounded-full bg-sunrise/12 blur-[96px] sm:right-[6%] sm:h-[420px] sm:w-[420px]" />
      <div className="absolute bottom-0 left-1/2 h-[260px] w-[520px] -translate-x-1/2 rounded-full bg-sage/6 blur-[100px]" />
    </div>
  );
}
