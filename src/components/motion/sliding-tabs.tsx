"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SlidingTabOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  activeClassName?: string;
  pillClassName?: string;
}

interface SlidingTabsProps<T extends string> {
  options: SlidingTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  ariaLabel: string;
  className?: string;
}

export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  className,
}: SlidingTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center rounded-full border border-warm-stone bg-surface-container p-1",
        className
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer",
              isActive
                ? option.activeClassName ?? "text-charcoal"
                : "text-slate-muted hover:text-charcoal"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 360, damping: 30 }}
                className={cn(
                  "absolute inset-0 rounded-full border border-warm-stone bg-card-surface shadow-[0_2px_8px_-2px_rgba(36,41,38,0.08)]",
                  option.pillClassName
                )}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
