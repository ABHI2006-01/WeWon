"use client";

import { useRef, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RotateCcw, Sparkles, Sprout, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pressable, SlidingTabs, type SlidingTabOption } from "@/components/motion";
import { cn } from "@/lib/utils";

type DemoMode = "ally" | "healer";

const MODE_OPTIONS: SlidingTabOption<DemoMode>[] = [
  {
    value: "ally",
    label: "Ally Mode",
    icon: <Sun className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />,
    activeClassName: "text-sunrise-deep",
    pillClassName: "border-sunrise/30 bg-sunrise-tint",
  },
  {
    value: "healer",
    label: "Healer Mode",
    icon: <Sprout className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />,
    activeClassName: "text-sage-deep",
    pillClassName: "border-sage/30 bg-sage-tint",
  },
];

const DEMO_STEPS: Record<DemoMode, { id: string; label: string }[]> = {
  ally: [
    { id: "write", label: "Write down what's stressing me out" },
    { id: "walk", label: "Take a 10-minute walk" },
    { id: "check-in", label: "Check in with my Ally" },
  ],
  healer: [
    { id: "write", label: "Write down what's stressing me out" },
    { id: "walk", label: "Take a 10-minute walk" },
    { id: "check-in", label: "Share one small step with my Healer" },
  ],
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function WeWonLoopDemo() {
  const cardRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [mode, setMode] = useState<DemoMode>("ally");
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [hasWon, setHasWon] = useState(false);

  const steps = DEMO_STEPS[mode];
  const completedCount = steps.filter((step) => checkedIds[step.id]).length;
  const progress = Math.round((completedCount / steps.length) * 100);
  const isAlly = mode === "ally";

  function fireWarmConfetti() {
    if (shouldReduceMotion) return;

    let originX = 0.5;
    let originY = 0.55;

    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      originX = clamp((rect.left + rect.width / 2) / window.innerWidth, 0.2, 0.8);
      originY = clamp((rect.top + rect.height * 0.42) / window.innerHeight, 0.2, 0.78);
    }

    confetti({
      particleCount: 44,
      spread: 64,
      startVelocity: 26,
      gravity: 0.9,
      scalar: 0.88,
      ticks: 160,
      origin: { x: originX, y: originY },
      colors: ["#4F7A65", "#7A9E8C", "#E69F45", "#F2C17D", "#FAF8F5"],
      disableForReducedMotion: true,
    });
  }

  function handleToggleStep(id: string) {
    if (hasWon) return;

    const nextChecked = {
      ...checkedIds,
      [id]: !checkedIds[id],
    };
    setCheckedIds(nextChecked);

    const nextCompleted = steps.filter((step) => nextChecked[step.id]).length;
    if (nextCompleted === steps.length) {
      window.setTimeout(() => {
        setHasWon(true);
        fireWarmConfetti();
      }, shouldReduceMotion ? 0 : 260);
    }
  }

  function handleReset() {
    setHasWon(false);
    setCheckedIds({});
  }

  function handleModeChange(nextMode: DemoMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setHasWon(false);
    setCheckedIds({});
  }

  return (
    <div ref={cardRef} className="w-full max-w-2xl">
      <article
        className={cn(
          "wewon-card-hover relative flex w-full flex-col gap-5 overflow-hidden rounded-2xl border border-warm-stone bg-card-surface p-6 text-left shadow-[0_14px_36px_-18px_rgba(79,122,101,0.16)]",
          hasWon && "border-sunrise/40 bg-gradient-to-b from-sunrise-tint/55 via-card-surface to-card-surface"
        )}
      >
        {/* Top Row: Avatars + Interactive Mode Switcher */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-warm-stone pb-4">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center -space-x-2">
              <div
                role="img"
                aria-label="Anonymous peer Quiet Cedar geometric avatar"
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-warm-stone bg-sage-tint"
              >
                <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
                  <rect width="36" height="36" fill="#EEF4F0" />
                  <circle cx="14" cy="14" r="9" fill="#4F7A65" opacity="0.85" />
                  <circle cx="24" cy="23" r="7" fill="#E69F45" opacity="0.75" />
                </svg>
              </div>
              <div
                role="img"
                aria-label="Anonymous peer Warm Finch geometric avatar"
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-warm-stone bg-sunrise-tint"
              >
                <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
                  <rect width="36" height="36" fill="#FDF6EB" />
                  <path d="M6 28 L18 8 L30 28 Z" fill="#E69F45" opacity="0.85" />
                  <circle cx="24" cy="13" r="5" fill="#4F7A65" opacity="0.8" />
                </svg>
              </div>
            </div>
            <div className="flex flex-col">
              <h2 className="font-sans text-[16px] font-semibold leading-5 text-charcoal">
                Try the WeWon Loop
              </h2>
              <p className="text-[13px] leading-[19px] text-slate-muted">
                Check off all 3 steps to see how a win unlocks.
              </p>
            </div>
          </div>

          <SlidingTabs
            options={MODE_OPTIONS}
            value={mode}
            onChange={handleModeChange}
            layoutId="hero-demo-mode-pill"
            ariaLabel="Preview collaboration mode"
          />
        </header>

        {/* Progress Bar */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-muted">
              Shared progress ({completedCount}/{steps.length})
            </span>
            <span
              className={cn(
                "tabular-nums transition-colors duration-200",
                progress === 100
                  ? "text-sunrise-deep"
                  : isAlly
                    ? "text-sunrise-deep"
                    : "text-sage-deep"
              )}
            >
              {progress}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Demo checklist progress"
            className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container"
          >
            <motion.div
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ type: "spring", stiffness: 220, damping: 26 }}
              className={cn(
                "h-full rounded-full transition-colors duration-300",
                progress === 100
                  ? "bg-gradient-to-r from-sage to-sunrise"
                  : isAlly
                    ? "bg-sunrise"
                    : "bg-sage"
              )}
            />
          </div>
        </div>

        {/* Checklist vs. Celebration Transition */}
        <AnimatePresence mode="wait" initial={false}>
          {hasWon ? (
            <motion.div
              key="won"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className="flex flex-col items-center gap-3 rounded-xl border border-sunrise/35 bg-sunrise-tint/70 px-6 py-7 text-center"
            >
              <motion.div
                initial={{ scale: 0.6, rotate: -18 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 340, damping: 20, delay: 0.05 }}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-sunrise text-charcoal ring-4 ring-sunrise-tint"
              >
                <Sparkles className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </motion.div>

              <Badge variant="celebration" className="tabular-nums">
                <Sun className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                We Won • 100%
              </Badge>

              <h3 className="font-serif text-[24px] font-semibold leading-8 text-charcoal">
                We Won — together.
              </h3>
              <p className="max-w-md text-pretty text-sm leading-[21px] text-slate-muted">
                Every small step counted. In a real WeWon room, both partners
                confirm completion to log a shared win and leave an anonymous
                note of encouragement.
              </p>

              <Pressable className="mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  className="bg-card-surface"
                >
                  <RotateCcw className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                  Reset Demo
                </Button>
              </Pressable>
            </motion.div>
          ) : (
            <motion.ul
              key={`checklist-${mode}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              className="flex flex-col gap-2.5"
              aria-label="Interactive checklist demo"
            >
              {steps.map((step) => {
                const isChecked = Boolean(checkedIds[step.id]);
                return (
                  <li key={step.id}>
                    <motion.button
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => handleToggleStep(step.id)}
                      className={cn(
                        "flex w-full items-center gap-3.5 rounded-xl border px-4 py-3 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer",
                        isChecked
                          ? isAlly
                            ? "border-sunrise/35 bg-sunrise-tint/75"
                            : "border-sage/30 bg-sage-tint/85"
                          : "border-warm-stone bg-warm-paper/65 hover:border-sage/30 hover:bg-sage-tint/35"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                          isChecked
                            ? isAlly
                              ? "border-sunrise bg-sunrise text-charcoal"
                              : "border-sage bg-sage text-white"
                            : "border-warm-stone bg-card-surface"
                        )}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          className="h-3.5 w-3.5"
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
                              pathLength: isChecked ? 1 : 0,
                              opacity: isChecked ? 1 : 0,
                            }}
                            transition={{ duration: 0.24, ease: "easeOut" }}
                          />
                        </svg>
                      </span>

                      <span className="relative text-sm leading-[21px] text-charcoal">
                        <span
                          className={cn(
                            "transition-colors duration-200",
                            isChecked
                              ? isAlly
                                ? "text-sunrise-deep/80"
                                : "text-sage-deep/80"
                              : "text-charcoal"
                          )}
                        >
                          {step.label}
                        </span>
                        <motion.span
                          aria-hidden="true"
                          initial={false}
                          animate={{ scaleX: isChecked ? 1 : 0 }}
                          transition={{ duration: 0.24, ease: "easeOut" }}
                          style={{ transformOrigin: "left center" }}
                          className={cn(
                            "pointer-events-none absolute left-0 right-0 top-1/2 h-[1.5px] -translate-y-1/2 rounded-full",
                            isAlly ? "bg-sunrise-deep/55" : "bg-sage-deep/55"
                          )}
                        />
                      </span>
                    </motion.button>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </article>
    </div>
  );
}
