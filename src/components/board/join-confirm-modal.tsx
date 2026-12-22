"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock, Sprout, Sun } from "lucide-react";
import { joinChallengeCard } from "@/app/board/actions";
import { MAX_ACTIVE_ITEMS } from "@/lib/constants";
import type { OpenBoardCard } from "@/types/database";
import { AnonymousAvatar } from "@/components/anonymous-avatar";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface JoinConfirmModalProps {
  card: OpenBoardCard | null;
  activeItemCount: number;
  onClose: () => void;
  onCardUnavailable: (cardId: string, message: string) => void;
}

export function JoinConfirmModal({
  card,
  activeItemCount,
  onClose,
  onCardUnavailable,
}: JoinConfirmModalProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isAtLimit = activeItemCount >= MAX_ACTIVE_ITEMS;
  const isAlly = card?.mode === "ally";

  function handleOpenChange(open: boolean) {
    if (isPending) return;
    if (!open) {
      setError(null);
      onClose();
    }
  }

  function handleConfirmJoin() {
    if (!card || isAtLimit || isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await joinChallengeCard(card.id);
      if (!result.success || !result.roomId) {
        if (result.code === "CARD_NOT_OPEN" || result.code === "CARD_NOT_FOUND") {
          onCardUnavailable(
            card.id,
            result.error ?? "This challenge is no longer available."
          );
          onClose();
          return;
        }
        setError(
          result.error ?? "Could not join this challenge right now. Please try again."
        );
        return;
      }

      onClose();
      router.push(`/rooms/${result.roomId}`);
      router.refresh();
    });
  }

  return (
    <AnimatedModal
      open={Boolean(card)}
      onOpenChange={handleOpenChange}
      title="Join & Solve Together?"
      description="Confirming locks this card off the Open Board and opens a private 1-on-1 room with its author."
      footer={
        isAtLimit ? (
          <>
            <Pressable>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Close
              </Button>
            </Pressable>
            <Pressable>
              <Button asChild variant="secondary">
                <Link href="/rooms" onClick={() => handleOpenChange(false)}>
                  Go to My Rooms
                </Link>
              </Button>
            </Pressable>
          </>
        ) : (
          <>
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
              <Button
                type="button"
                disabled={isPending}
                onClick={handleConfirmJoin}
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Enter Private Room
              </Button>
            </Pressable>
          </>
        )
      }
    >
      {card && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-xl border border-warm-stone bg-warm-paper p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <AnonymousAvatar
                  seed={card.author_avatar_seed}
                  alias={card.author_alias}
                  size={32}
                />
                <span className="truncate text-sm font-semibold text-charcoal">
                  {card.author_alias}
                </span>
              </div>
              <Badge variant={isAlly ? "ally" : "healer"} className="shrink-0">
                {isAlly ? (
                  <Sun className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                ) : (
                  <Sprout className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                )}
                {isAlly ? "Seeking Ally" : "Seeking Healer"}
              </Badge>
            </div>
            <p className="text-sm font-medium leading-[21px] text-charcoal">
              {card.public_headline}
            </p>
          </div>

          {isAtLimit ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-sunrise/35 bg-sunrise-tint/70 p-3.5 text-xs leading-[19px] text-charcoal">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-sunrise-deep stroke-[1.75]"
                aria-hidden="true"
              />
              <span>
                You already have {MAX_ACTIVE_ITEMS} active rooms or open cards.
                Finish or withdraw one in My Rooms before joining another
                challenge.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-warm-stone bg-sage-tint/55 p-3.5 text-xs leading-[19px] text-sage-deep">
              <Lock
                className="mt-0.5 h-4 w-4 shrink-0 text-sage stroke-[1.75]"
                aria-hidden="true"
              />
              <span>
                {isAlly
                  ? "In Ally Mode, both of you bring your own perspective and work through challenges side by side."
                  : "In Healer Mode, you're stepping in to listen calmly and help your partner break this into doable steps."}{" "}
                Their private details will unlock only for the two of you.
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-4 py-3 text-sm text-terracotta-deep"
            >
              {error}
            </div>
          )}
        </div>
      )}
    </AnimatedModal>
  );
}
