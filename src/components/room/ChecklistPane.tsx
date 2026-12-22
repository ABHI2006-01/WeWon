"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Loader2,
  Plus,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { calmSpring, snappySpring } from "@/lib/motion";
import type { ChecklistItemRecord, CollaborationMode } from "@/types/database";
import { ChecklistRow } from "@/components/room/ChecklistRow";
import { Button } from "@/components/ui/button";

interface ChecklistPaneProps {
  mode: CollaborationMode;
  currentUserId: string;
  partnerId: string | null;
  partnerAlias: string;
  isSeekerInHealerMode: boolean;
  items: ChecklistItemRecord[];
  roomActive: boolean;
  myConfirmedWin: boolean;
  isClaimingWin: boolean;
  winError: string | null;
  canUnlockWin: boolean;
  remainingSteps: number;
  missingStepRequirement: string | null;
  onAddOwnStep: (title: string) => Promise<{ error?: string }>;
  onSuggestStep: (title: string) => Promise<{ error?: string }>;
  onToggleItem: (item: ChecklistItemRecord) => void;
  onAcceptSuggestion: (item: ChecklistItemRecord) => void;
  onDismissSuggestion: (item: ChecklistItemRecord) => void;
  onDeleteItem: (item: ChecklistItemRecord) => void;
  onClaimWin: () => void;
}

export function ChecklistPane({
  mode,
  currentUserId,
  partnerId,
  partnerAlias,
  isSeekerInHealerMode,
  items,
  roomActive,
  myConfirmedWin,
  isClaimingWin,
  winError,
  canUnlockWin,
  remainingSteps,
  missingStepRequirement,
  onAddOwnStep,
  onSuggestStep,
  onToggleItem,
  onAcceptSuggestion,
  onDismissSuggestion,
  onDeleteItem,
  onClaimWin,
}: ChecklistPaneProps) {
  const [ownDraft, setOwnDraft] = useState("");
  const [addingOwn, setAddingOwn] = useState(false);
  const [suggestDraft, setSuggestDraft] = useState("");
  const [addingSuggest, setAddingSuggest] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isAlly = mode === "ally";
  const canHaveOwnSteps = isAlly || isSeekerInHealerMode;
  const canSuggestForPartner = isAlly || !isSeekerInHealerMode;

  const myApproved = items.filter(
    (item) => item.owner_id === currentUserId && item.is_approved
  );
  const myPendingSuggestions = items.filter(
    (item) => item.owner_id === currentUserId && !item.is_approved
  );
  const partnerApproved = partnerId
    ? items.filter((item) => item.owner_id === partnerId && item.is_approved)
    : [];
  const partnerPendingSuggestions = partnerId
    ? items.filter((item) => item.owner_id === partnerId && !item.is_approved)
    : [];

  async function handleAddOwn(event: React.FormEvent) {
    event.preventDefault();
    const title = ownDraft.trim();
    if (!title || addingOwn || !roomActive) return;

    setFormError(null);
    setAddingOwn(true);
    const result = await onAddOwnStep(title);
    setAddingOwn(false);

    if (result.error) {
      setFormError(result.error);
      return;
    }
    setOwnDraft("");
  }

  async function handleAddSuggest(event: React.FormEvent) {
    event.preventDefault();
    const title = suggestDraft.trim();
    if (!title || addingSuggest || !roomActive) return;

    setFormError(null);
    setAddingSuggest(true);
    const result = await onSuggestStep(title);
    setAddingSuggest(false);

    if (result.error) {
      setFormError(result.error);
      return;
    }
    setSuggestDraft("");
  }

  return (
    <section
      aria-label="Shared action checklist"
      className="flex min-h-0 flex-1 flex-col bg-warm-paper"
    >
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-serif text-[22px] font-semibold leading-7 text-charcoal">
              Our Action Plan
            </h2>
            <p className="text-xs text-slate-muted">
              {isAlly
                ? "Clear both checklists together to unlock your shared win."
                : isSeekerInHealerMode
                  ? "Check off your steps at your own pace. Your Healer can suggest ideas anytime."
                  : `Suggest gentle micro-steps for ${partnerAlias}. Only they can approve and check them off.`}
            </p>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-3.5 py-2.5 text-xs text-terracotta-deep"
            >
              {formError}
            </p>
          )}

          {/* Section 1: My Steps (Ally mode or Seeker in Healer mode) */}
          {canHaveOwnSteps && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.06em] text-slate-muted">
                  My Steps
                </h3>
                <span className="text-xs font-medium tabular-nums text-slate-muted">
                  {myApproved.filter((i) => i.is_completed).length}/
                  {myApproved.length}
                </span>
              </div>

              {/* Incoming Partner Suggestions (Pending Approval) */}
              <AnimatePresence initial={false}>
                {myPendingSuggestions.map((suggestion) => (
                  <motion.div
                    key={suggestion.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -32 }}
                    transition={snappySpring}
                    className="flex flex-col gap-2.5 rounded-xl border border-dashed border-sunrise/60 bg-sunrise-tint/80 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sunrise-deep">
                        <Sparkles className="h-3 w-3 stroke-[1.75]" aria-hidden="true" />
                        Suggested by {partnerAlias}
                      </span>
                    </div>
                    <p className="text-sm font-medium leading-[20px] text-charcoal">
                      {suggestion.title}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={!roomActive}
                        onClick={() => onAcceptSuggestion(suggestion)}
                        className="h-7 px-3 text-xs"
                      >
                        <Check className="h-3 w-3 stroke-[2.25]" aria-hidden="true" />
                        Accept
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={!roomActive}
                        onClick={() => onDismissSuggestion(suggestion)}
                        className="h-7 px-3 text-xs text-slate-muted hover:bg-terracotta-tint hover:text-terracotta-deep"
                      >
                        <X className="h-3 w-3 stroke-[2]" aria-hidden="true" />
                        Dismiss
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Approved Own Steps */}
              <motion.ul layout className="flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {myApproved.map((item) => (
                    <ChecklistRow
                      key={item.id}
                      item={item}
                      canEdit={roomActive}
                      onToggle={onToggleItem}
                      onDelete={onDeleteItem}
                    />
                  ))}
                </AnimatePresence>
              </motion.ul>

              {myApproved.length === 0 && (
                <p className="rounded-xl border border-dashed border-warm-stone px-4 py-3 text-xs text-slate-muted">
                  No steps yet — add one small, concrete action below.
                </p>
              )}

              <form onSubmit={handleAddOwn} className="flex items-center gap-2">
                <input
                  type="text"
                  value={ownDraft}
                  onChange={(e) => setOwnDraft(e.target.value)}
                  placeholder="Add a doable step for yourself..."
                  maxLength={160}
                  disabled={!roomActive || addingOwn}
                  className="h-10 flex-1 rounded-full border border-warm-stone bg-card-surface px-4 text-sm text-charcoal placeholder:text-slate-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-60"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={!ownDraft.trim() || addingOwn || !roomActive}
                  className="h-10 px-4"
                >
                  {addingOwn ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
                  )}
                  Add
                </Button>
              </form>
            </div>
          )}

          {/* Section 2: Partner's Steps (Ally mode or Healer viewing seeker's list) */}
          {canSuggestForPartner && (
            <div className="flex flex-col gap-3 border-t border-warm-stone/80 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.06em] text-slate-muted">
                  {partnerAlias}&apos;s Steps
                </h3>
                <span className="text-xs font-medium tabular-nums text-slate-muted">
                  {partnerApproved.filter((i) => i.is_completed).length}/
                  {partnerApproved.length}
                </span>
              </div>

              {/* Approved Partner Steps (Read-only) */}
              <motion.ul layout className="flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {partnerApproved.map((item) => (
                    <ChecklistRow
                      key={item.id}
                      item={item}
                      canEdit={false}
                      onToggle={onToggleItem}
                      onDelete={onDeleteItem}
                    />
                  ))}
                </AnimatePresence>
              </motion.ul>

              {partnerApproved.length === 0 && (
                <p className="rounded-xl border border-dashed border-warm-stone px-4 py-3 text-xs text-slate-muted">
                  {partnerAlias} hasn&apos;t added approved steps yet.
                </p>
              )}

              {/* Outgoing Pending Suggestions */}
              <AnimatePresence initial={false}>
                {partnerPendingSuggestions.map((suggestion) => (
                  <motion.div
                    key={suggestion.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={calmSpring}
                    className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-sunrise/50 bg-sunrise-tint/55 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-charcoal">
                        {suggestion.title}
                      </p>
                      <span className="text-[11px] text-sunrise-deep">
                        Pending approval from {partnerAlias}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDismissSuggestion(suggestion)}
                      aria-label={`Withdraw suggestion: ${suggestion.title}`}
                      className="shrink-0 rounded-full p-1 text-slate-muted hover:bg-terracotta-tint hover:text-terracotta-deep cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Inline Suggest Form */}
              <form
                onSubmit={handleAddSuggest}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={suggestDraft}
                  onChange={(e) => setSuggestDraft(e.target.value)}
                  placeholder={`Suggest a step for ${partnerAlias}...`}
                  maxLength={160}
                  disabled={!roomActive || addingSuggest}
                  className="h-9 flex-1 rounded-full border border-sunrise/35 bg-sunrise-tint/40 px-4 text-xs text-charcoal placeholder:text-slate-muted/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunrise disabled:opacity-60"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={!suggestDraft.trim() || addingSuggest || !roomActive}
                  className="h-9 border-sunrise/40 bg-card-surface text-sunrise-deep hover:bg-sunrise-tint"
                >
                  {addingSuggest ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3 stroke-[1.75]" aria-hidden="true" />
                  )}
                  Suggest
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Action Footer */}
      <div className="shrink-0 border-t border-warm-stone bg-card-surface/95 px-4 py-3.5 backdrop-blur-sm sm:px-6">
        {winError && (
          <p role="alert" className="mb-2 text-center text-xs text-terracotta">
            {winError}
          </p>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {myConfirmedWin && roomActive ? (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -4 }}
              transition={snappySpring}
              className="flex items-center justify-center gap-2 rounded-full border border-sunrise/45 bg-sunrise-tint px-4 py-2.5 text-sm font-semibold text-sunrise-deep"
            >
              <Clock className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              You&apos;re ready — waiting for {partnerAlias}...
            </motion.div>
          ) : canUnlockWin && roomActive ? (
            <motion.div
              key="claim"
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -4 }}
              transition={snappySpring}
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                disabled={isClaimingWin}
                onClick={onClaimWin}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-sunrise px-6 text-sm font-semibold text-charcoal shadow-[0_10px_28px_-8px_rgba(230,159,69,0.65)] ring-4 ring-sunrise-tint transition-colors hover:bg-sunrise-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunrise cursor-pointer disabled:opacity-60"
              >
                {isClaimingWin ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sun className="h-4 w-4 stroke-[2]" aria-hidden="true" />
                )}
                Claim Our Win
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="locked"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center rounded-full border border-warm-stone bg-surface-container px-4 py-2.5 text-center text-xs font-medium text-slate-muted"
            >
              {missingStepRequirement ??
                `Complete remaining ${remainingSteps} ${remainingSteps === 1 ? "step" : "steps"} to unlock 'We Won'`}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
