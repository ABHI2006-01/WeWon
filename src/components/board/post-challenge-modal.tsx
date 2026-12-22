"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { AlertCircle, Check, Loader2, Lock, Sprout, Sun } from "lucide-react";
import { createChallengeCard } from "@/app/board/actions";
import {
  CHALLENGE_TAGS,
  MAX_ACTIVE_ITEMS,
  MAX_HEADLINE_LENGTH,
  MAX_TAGS,
  type ChallengeTag,
} from "@/lib/constants";
import { createChallengeSchema } from "@/lib/validation/challenge";
import { detectCrisisKeywords } from "@/lib/safety";
import type { CollaborationMode, OpenBoardCard } from "@/types/database";
import { CrisisSupportBanner } from "@/components/safety/CrisisSupportBanner";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface PostChallengeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeItemCount: number;
  onCreated: (card: OpenBoardCard) => void;
}

export function PostChallengeModal({
  open,
  onOpenChange,
  activeItemCount,
  onCreated,
}: PostChallengeModalProps) {
  const [mode, setMode] = useState<CollaborationMode>("ally");
  const [headline, setHeadline] = useState("");
  const [privateDetails, setPrivateDetails] = useState("");
  const [selectedTags, setSelectedTags] = useState<ChallengeTag[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [serverCrisisFlag, setServerCrisisFlag] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isAtLimit = activeItemCount >= MAX_ACTIVE_ITEMS;
  const remainingChars = MAX_HEADLINE_LENGTH - headline.length;
  const showCrisisBanner =
    serverCrisisFlag ||
    detectCrisisKeywords(headline) ||
    detectCrisisKeywords(privateDetails);

  function resetForm() {
    setMode("ally");
    setHeadline("");
    setPrivateDetails("");
    setSelectedTags([]);
    setError(null);
    setServerCrisisFlag(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (isPending) return;
    if (!nextOpen) {
      setError(null);
      setServerCrisisFlag(false);
    }
    onOpenChange(nextOpen);
  }

  function toggleTag(tag: ChallengeTag) {
    setError(null);
    setSelectedTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= MAX_TAGS) {
        return prev;
      }
      return [...prev, tag];
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isAtLimit || isPending) return;

    setError(null);
    const parsed = createChallengeSchema.safeParse({
      mode,
      publicHeadline: headline,
      privateDetails,
      tags: selectedTags,
    });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Please complete all required fields."
      );
      return;
    }

    startTransition(async () => {
      const result = await createChallengeCard(parsed.data);
      if (result.crisisDetected) {
        setServerCrisisFlag(true);
      }

      if (!result.success || !result.card) {
        setError(
          result.error ??
            "Could not post your challenge right now. Please try again."
        );
        return;
      }

      onCreated(result.card);
      resetForm();
      onOpenChange(false);
    });
  }

  return (
    <AnimatedModal
      open={open}
      onOpenChange={handleOpenChange}
      title="Post a Challenge"
      description="Share only a short, safe headline publicly. Full details stay private until someone joins your room."
      className="max-h-[90vh] max-w-xl overflow-y-auto"
    >
      {isAtLimit ? (
        <div className="flex flex-col gap-4 rounded-xl border border-sunrise/35 bg-sunrise-tint/70 p-4 text-sm leading-[21px] text-charcoal">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-sunrise-deep stroke-[1.75]"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-sunrise-deep">
                You&apos;ve reached your 2 active rooms/cards limit
              </p>
              <p className="text-xs leading-[19px] text-slate-muted">
                WeWon limits each person to {MAX_ACTIVE_ITEMS} active challenges
                at a time to keep conversations thoughtful and prevent ghosting.
                Visit My Rooms to check in or withdraw an open card.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <Pressable>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleOpenChange(false)}
              >
                Close
              </Button>
            </Pressable>
            <Pressable>
              <Button asChild size="sm" variant="secondary">
                <Link href="/rooms" onClick={() => handleOpenChange(false)}>
                  Go to My Rooms
                </Link>
              </Button>
            </Pressable>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {/* Mode Selector */}
          <div className="flex flex-col gap-2">
            <Label>How would you like to collaborate?</Label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("healer")}
                aria-pressed={mode === "healer"}
                className={cn(
                  "relative flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer",
                  mode === "healer"
                    ? "border-sage bg-sage-tint/80 ring-2 ring-sage/20"
                    : "border-warm-stone bg-warm-paper/60 hover:border-sage/35"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-deep">
                    <Sprout className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                    Seek a Healer
                  </span>
                  {mode === "healer" && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sage text-white">
                      <Check className="h-2.5 w-2.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <p className="text-xs leading-[17px] text-slate-muted">
                  Someone listens and helps you build doable steps.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode("ally")}
                aria-pressed={mode === "ally"}
                className={cn(
                  "relative flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunrise cursor-pointer",
                  mode === "ally"
                    ? "border-sunrise bg-sunrise-tint/85 ring-2 ring-sunrise/25"
                    : "border-warm-stone bg-warm-paper/60 hover:border-sunrise/40"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sunrise-deep">
                    <Sun className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                    Find an Ally
                  </span>
                  {mode === "ally" && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sunrise text-charcoal">
                      <Check className="h-2.5 w-2.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <p className="text-xs leading-[17px] text-slate-muted">
                  Share challenges together and win side by side.
                </p>
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showCrisisBanner && (
              <CrisisSupportBanner key="post-crisis-banner" compact />
            )}
          </AnimatePresence>

          {/* Public Headline */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="challenge-headline">Public Headline</Label>
              <span
                className={cn(
                  "text-xs font-medium tabular-nums",
                  remainingChars < 15 ? "text-sunrise-deep" : "text-slate-muted"
                )}
              >
                {headline.length}/{MAX_HEADLINE_LENGTH}
              </span>
            </div>
            <Input
              id="challenge-headline"
              name="publicHeadline"
              maxLength={MAX_HEADLINE_LENGTH}
              placeholder="e.g., Struggling to stop overthinking after late study nights"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              disabled={isPending}
              required
            />
            <p className="text-xs text-slate-muted">
              Visible on the Open Board — keep it brief and safe.
            </p>
          </div>

          {/* Private Details */}
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="challenge-private-details"
              className="inline-flex items-center gap-1.5"
            >
              <Lock className="h-3.5 w-3.5 text-sage stroke-[1.75]" aria-hidden="true" />
              Private Details
            </Label>
            <textarea
              id="challenge-private-details"
              name="privateDetails"
              rows={4}
              maxLength={3000}
              placeholder="Share the fuller context, what you've tried so far, and what kind of support would feel helpful."
              value={privateDetails}
              onChange={(e) => setPrivateDetails(e.target.value)}
              disabled={isPending}
              required
              className="flex w-full resize-y rounded-lg border border-warm-stone bg-card-surface px-4 py-3 text-sm leading-[21px] text-charcoal transition-colors duration-150 placeholder:text-slate-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-1 focus-visible:ring-offset-warm-paper disabled:cursor-not-allowed disabled:opacity-50"
            />
            <p className="text-xs text-slate-muted">
              Only shared privately once someone joins your room.
            </p>
          </div>

          {/* Topic Tags */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Topic Tags</Label>
              <span className="text-xs font-medium tabular-nums text-slate-muted">
                {selectedTags.length}/{MAX_TAGS} selected
              </span>
            </div>
            <div
              role="group"
              aria-label="Choose 1 to 3 topic tags"
              className="flex flex-wrap gap-2"
            >
              {CHALLENGE_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                const disabled = !isSelected && selectedTags.length >= MAX_TAGS;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={disabled || isPending}
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer disabled:cursor-not-allowed disabled:opacity-45",
                      isSelected
                        ? "border-sage bg-sage-tint text-sage-deep"
                        : "border-warm-stone bg-card-surface text-slate-muted hover:border-sage/35 hover:text-charcoal"
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-4 py-3 text-sm text-terracotta-deep"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end sm:gap-3">
            <Pressable>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
            </Pressable>
            <Pressable>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Post to Open Board
              </Button>
            </Pressable>
          </div>
        </form>
      )}
    </AnimatedModal>
  );
}
