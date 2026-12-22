"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { deleteRoom } from "@/app/rooms/[id]/actions";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";

interface DeleteRoomModalProps {
  room: { id: string; partnerAlias: string; headline?: string } | null;
  onClose: () => void;
  onDeleted: (roomId: string) => void;
}

export function DeleteRoomModal({
  room,
  onClose,
  onDeleted,
}: DeleteRoomModalProps) {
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
    if (!room || isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await deleteRoom(room.id);
      if (!result.success) {
        setError(
          result.error ?? "Could not delete this room right now. Please try again."
        );
        return;
      }

      const deletedId = room.id;
      onClose();
      onDeleted(deletedId);
    });
  }

  return (
    <AnimatedModal
      open={Boolean(room)}
      onOpenChange={handleOpenChange}
      badge={
        <span className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-terracotta/25 bg-terracotta-tint px-3 py-1 text-xs font-semibold text-terracotta-deep">
          <Trash2 className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
          Delete Room
        </span>
      }
      title={
        room ? `Delete room with ${room.partnerAlias}?` : "Delete this room?"
      }
      description="This permanently removes the chat messages and checklist for both participants and frees up your active slot. Any completed wins and gratitude notes stay safely saved in your Wins Archive."
      footer={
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
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirm}
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Yes, Delete Room
            </Button>
          </Pressable>
        </>
      }
    >
      {room && (
        <div className="flex flex-col gap-3">
          {room.headline && (
            <div className="rounded-xl border border-warm-stone bg-warm-paper px-4 py-3 text-sm leading-[21px] text-charcoal">
              {room.headline}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-4 py-3 text-xs text-terracotta-deep"
            >
              {error}
            </div>
          )}
        </div>
      )}
    </AnimatedModal>
  );
}
