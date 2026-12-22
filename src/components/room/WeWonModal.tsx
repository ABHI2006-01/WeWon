"use client";

import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, RefreshCw, Sparkles, Sun, Trophy } from "lucide-react";
import { calmSpring, gentleEase } from "@/lib/motion";
import { fireWeWonConfetti } from "@/lib/confetti";
import { Button } from "@/components/ui/button";
import { Pressable } from "@/components/motion";

interface WeWonModalProps {
  open: boolean;
  roundNumber: number;
  partnerAlias: string;
  myStepsCount: number;
  partnerStepsCount: number;
  daysTogether: number;
  isSavingArchive: boolean;
  isStartingNextRound: boolean;
  error: string | null;
  onSaveToArchive: (note: string) => Promise<void>;
  onStartNextRound: (note: string) => Promise<void>;
}

export function WeWonModal({
  open,
  roundNumber,
  partnerAlias,
  myStepsCount,
  partnerStepsCount,
  daysTogether,
  isSavingArchive,
  isStartingNextRound,
  error,
  onSaveToArchive,
  onStartNextRound,
}: WeWonModalProps) {
  const [note, setNote] = useState("");
  const firedRoundRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    if (firedRoundRef.current === roundNumber) return;

    firedRoundRef.current = roundNumber;
    let cancelConfetti: (() => void) | undefined;

    // Beat 2: fire warm side-burst confetti at 160ms
    const timer = window.setTimeout(() => {
      cancelConfetti = fireWeWonConfetti();
    }, 160);

    return () => {
      window.clearTimeout(timer);
      cancelConfetti?.();
    };
  }, [open, roundNumber]);

  const busy = isSavingArchive || isStartingNextRound;

  return (
    <DialogPrimitive.Root open={open}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            {/* Beat 1: Frosted backdrop */}
            <DialogPrimitive.Overlay forceMount asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: "easeOut" }}
                className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-md"
              />
            </DialogPrimitive.Overlay>

            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
              <DialogPrimitive.Content
                forceMount
                asChild
                onEscapeKeyDown={(event) => event.preventDefault()}
                onPointerDownOutside={(event) => event.preventDefault()}
                onInteractOutside={(event) => event.preventDefault()}
              >
                {/* Beat 1: Centered rounded-3xl celebration card */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 12 }}
                  transition={calmSpring}
                  className="pointer-events-auto relative flex max-h-[92vh] w-full max-w-lg flex-col items-center gap-6 overflow-y-auto rounded-3xl border border-warm-stone bg-card-surface p-7 text-center shadow-[0_28px_64px_-20px_rgba(36,41,38,0.24)] sm:p-9 focus-visible:outline-none"
                >
                  {/* Delicate Sunrise/Sage accent dots */}
                  <svg
                    viewBox="0 0 480 56"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 h-14 w-full"
                  >
                    <circle cx="52" cy="22" r="4" fill="#E69F45" opacity="0.6" />
                    <circle cx="116" cy="14" r="2.5" fill="#4F7A65" opacity="0.55" />
                    <rect
                      x="164"
                      y="24"
                      width="7"
                      height="7"
                      rx="2"
                      transform="rotate(24 164 24)"
                      fill="#E69F45"
                      opacity="0.45"
                    />
                    <circle cx="322" cy="18" r="3" fill="#4F7A65" opacity="0.5" />
                    <rect
                      x="366"
                      y="22"
                      width="6"
                      height="6"
                      rx="1.5"
                      transform="rotate(-18 366 22)"
                      fill="#E69F45"
                      opacity="0.55"
                    />
                    <circle cx="426" cy="20" r="4" fill="#4F7A65" opacity="0.45" />
                  </svg>

                  {/* Beat 3: Staggered emblem, headline, subtitle, 3 stat tiles */}
                  <div className="relative z-10 flex flex-col items-center gap-3 pt-2">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ ...calmSpring, delay: 0.14 }}
                      className="flex h-16 w-16 items-center justify-center rounded-full bg-sunrise text-charcoal ring-8 ring-sunrise-tint"
                    >
                      <Sun className="h-8 w-8 stroke-[1.75]" aria-hidden="true" />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: gentleEase, delay: 0.22 }}
                      className="flex flex-col items-center gap-1"
                    >
                      <DialogPrimitive.Title className="font-serif text-[36px] font-semibold leading-[42px] tracking-[-0.5px] text-charcoal">
                        We Won.
                      </DialogPrimitive.Title>
                      <DialogPrimitive.Description className="text-sm leading-[21px] text-slate-muted">
                        Round {roundNumber} completed together with{" "}
                        <span className="font-semibold text-charcoal">
                          {partnerAlias}
                        </span>
                        .
                      </DialogPrimitive.Description>
                    </motion.div>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: gentleEase, delay: 0.3 }}
                    className="grid w-full grid-cols-3 gap-3"
                  >
                    {[
                      { label: "Your Steps", value: myStepsCount },
                      { label: "Partner's Steps", value: partnerStepsCount },
                      { label: "Days Together", value: daysTogether },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="flex flex-col items-center gap-0.5 rounded-2xl border border-warm-stone bg-warm-paper px-2.5 py-3"
                      >
                        <span className="font-serif text-[24px] font-semibold leading-7 tabular-nums text-charcoal">
                          {stat.value}
                        </span>
                        <span className="text-[11px] font-medium text-slate-muted">
                          {stat.label}
                        </span>
                      </div>
                    ))}
                  </motion.div>

                  {/* Beat 4: Gratitude note + actions */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: gentleEase, delay: 0.42 }}
                    className="flex w-full flex-col gap-4"
                  >
                    <div className="flex flex-col gap-1.5 text-left">
                      <label
                        htmlFor="gratitude-note"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal"
                      >
                        <Sparkles
                          className="h-3.5 w-3.5 text-sunrise-hover stroke-[1.75]"
                          aria-hidden="true"
                        />
                        Optional anonymous gratitude note
                      </label>
                      <textarea
                        id="gratitude-note"
                        rows={3}
                        maxLength={500}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        disabled={busy}
                        placeholder={`Thank ${partnerAlias} for showing up with you...`}
                        className="w-full resize-none rounded-xl border border-warm-stone bg-warm-paper/70 px-3.5 py-2.5 text-sm leading-[21px] text-charcoal placeholder:text-slate-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunrise"
                      />
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-3.5 py-2 text-xs text-terracotta-deep"
                      >
                        {error}
                      </p>
                    )}

                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <Pressable className="flex-1">
                        <Button
                          type="button"
                          variant="secondary"
                          size="lg"
                          disabled={busy}
                          onClick={() => onSaveToArchive(note)}
                          className="w-full"
                        >
                          {isSavingArchive ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trophy className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                          )}
                          Save to Wins Archive
                        </Button>
                      </Pressable>

                      <Pressable className="flex-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="lg"
                          disabled={busy}
                          onClick={() => {
                            setNote("");
                            void onStartNextRound(note);
                          }}
                          className="w-full"
                        >
                          {isStartingNextRound ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                          )}
                          Start Round 2 Together
                        </Button>
                      </Pressable>
                    </div>
                  </motion.div>
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
