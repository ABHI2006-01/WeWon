"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { withdrawChallengeCard } from "@/app/board/actions";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";

interface WithdrawConfirmModalProps {
  card: { id: string; headline: string } | null;
  onClose: () => void;
  onWithdrawn: (cardId: string) => void;
}

export function WithdrawConfirmModal({
  card,
  onClose,
  onWithdrawn,
}: WithdrawConfirmModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(open: boolean) {
    if (isPending) return;
    if (!open) {
      setError(null);
      onClose();
    }
  }

  function handleConfirm() {
    if (!card || isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await withdrawChallengeCard(card.id);
      if (!result.success) {
        setError(
          result.error ?? "Could not withdraw this card. Please try again."
        );
        return;
      }

      onWithdrawn(card.id);
      onClose();
    });
  }

  return (
    <AnimatedModal
      open={Boolean(card)}
      onOpenChange={handleOpenChange}
      title="Withdraw this open card?"
      description="It will be removed from the Open Board and free up one of your 2 active slots."
      footer={
        <>
          <Pressable>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => handleOpenChange(false)}
            >
              Keep open
            </Button>
          </Pressable>
          <Pressable>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirm}
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Withdraw card
            </Button>
          </Pressable>
        </>
      }
    >
      {card && (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-warm-stone bg-warm-paper px-4 py-3 text-sm leading-[21px] text-charcoal">
            {card.headline}
          </div>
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
