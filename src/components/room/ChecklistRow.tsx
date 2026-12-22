"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { calmSpring, snappySpring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { ChecklistItemRecord } from "@/types/database";

interface ChecklistRowProps {
  item: ChecklistItemRecord;
  canEdit: boolean;
  onToggle: (item: ChecklistItemRecord) => void;
  onDelete: (item: ChecklistItemRecord) => void;
}

export function ChecklistRow({
  item,
  canEdit,
  onToggle,
  onDelete,
}: ChecklistRowProps) {
  const [rippleKey, setRippleKey] = useState(0);

  function handleToggle() {
    if (!canEdit) return;
    if (!item.is_completed) {
      setRippleKey((prev) => prev + 1);
    }
    onToggle(item);
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -24, scale: 0.97 }}
      transition={{ layout: calmSpring, default: snappySpring }}
      className={cn(
        "group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-200",
        item.is_completed
          ? "border-sage/25 bg-sage-tint/70"
          : "border-warm-stone bg-card-surface"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={item.is_completed}
          aria-label={`${item.is_completed ? "Mark incomplete" : "Complete"}: ${item.title}`}
          disabled={!canEdit}
          onClick={handleToggle}
          className={cn(
            "relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage",
            canEdit ? "cursor-pointer active:scale-90" : "cursor-default",
            item.is_completed
              ? "border-sage bg-sage text-white"
              : "border-warm-stone bg-card-surface hover:border-sage/50"
          )}
        >
          {/* Circular Sage Ripple (fires only on user completion toggle) */}
          <AnimatePresence>
            {rippleKey > 0 && item.is_completed && (
              <motion.span
                key={rippleKey}
                aria-hidden="true"
                initial={{ scale: 0.8, opacity: 0.5 }}
                animate={{ scale: 1.9, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.42, ease: "easeOut" }}
                className="pointer-events-none absolute inset-0 rounded-full bg-sage"
              />
            )}
          </AnimatePresence>

          <svg
            viewBox="0 0 16 16"
            fill="none"
            className="relative z-10 h-3.5 w-3.5"
            aria-hidden="true"
          >
            <motion.path
              d="M3.5 8.5L6.5 11.5L12.5 5"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{
                pathLength: item.is_completed ? 1 : 0,
                opacity: item.is_completed ? 1 : 0,
              }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            />
          </svg>
        </button>

        <span className="relative min-w-0 text-sm leading-[20px]">
          <span
            className={cn(
              "break-words transition-colors duration-200",
              item.is_completed ? "text-sage-deep/75" : "text-charcoal"
            )}
          >
            {item.title}
          </span>
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ scaleX: item.is_completed ? 1 : 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            style={{ transformOrigin: "left center" }}
            className="pointer-events-none absolute left-0 right-0 top-1/2 h-[1.5px] -translate-y-1/2 rounded-full bg-sage-deep/55"
          />
        </span>
      </div>

      {canEdit && (
        <button
          type="button"
          onClick={() => onDelete(item)}
          aria-label={`Remove step: ${item.title}`}
          className="rounded-full p-1.5 text-slate-muted/60 opacity-100 transition-all hover:bg-terracotta-tint hover:text-terracotta-deep focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta cursor-pointer sm:opacity-0 sm:group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
        </button>
      )}
    </motion.li>
  );
}
