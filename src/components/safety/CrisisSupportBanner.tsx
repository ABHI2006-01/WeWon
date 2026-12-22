"use client";

import { motion } from "framer-motion";
import { ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import { CRISIS_HELPLINES } from "@/lib/safety";
import { cn } from "@/lib/utils";

interface CrisisSupportBannerProps {
  className?: string;
  compact?: boolean;
}

export function CrisisSupportBanner({
  className,
  compact = false,
}: CrisisSupportBannerProps) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22 }}
      className={cn(
        "rounded-2xl border border-terracotta/35 bg-terracotta-tint/90 text-charcoal",
        compact ? "p-3.5" : "p-4",
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-terracotta stroke-[2]"
          aria-hidden="true"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-semibold text-terracotta-deep">
              It sounds like you might be going through something really heavy.
              You deserve immediate, trained support.
            </p>
            <p className="text-[11px] leading-[17px] text-charcoal/85">
              WeWon is peer support, not crisis care. Free, confidential help
              is available right now:
            </p>
          </div>

          <ul
            className={cn(
              "grid gap-1.5",
              compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
            )}
          >
            {CRISIS_HELPLINES.map((line) => {
              const isWeb = line.href.startsWith("http");
              return (
                <li key={`${line.region}-${line.label}`}>
                  <a
                    href={line.href}
                    target={isWeb ? "_blank" : undefined}
                    rel={isWeb ? "noopener noreferrer" : undefined}
                    className="flex items-center justify-between gap-2 rounded-xl border border-terracotta/20 bg-card-surface px-3 py-1.5 text-[11px] transition-colors hover:border-terracotta/45 hover:bg-warm-paper"
                  >
                    <span className="min-w-0 truncate">
                      <span className="font-semibold text-charcoal">
                        {line.region}:
                      </span>{" "}
                      <span className="text-slate-muted">{line.label}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums text-terracotta-deep">
                      {isWeb ? (
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <PhoneCall className="h-3 w-3" aria-hidden="true" />
                      )}
                      {line.contact}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </motion.div>
  );
}
