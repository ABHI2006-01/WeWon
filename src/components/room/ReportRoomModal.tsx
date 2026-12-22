"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Flag, Loader2 } from "lucide-react";
import { REPORT_REASONS } from "@/lib/safety";
import { reportAndCloseRoom } from "@/app/rooms/[id]/actions";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ReportRoomModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomId: string;
  partnerAlias: string;
}

export function ReportRoomModal({
  open,
  onOpenChange,
  roomId,
  partnerAlias,
}: ReportRoomModalProps) {
  const router = useRouter();
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [notes, setNotes] = useState("");
  const [shouldBlock, setShouldBlock] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(nextOpen: boolean) {
    if (isPending) return;
    if (!nextOpen) {
      setError(null);
    }
    onOpenChange(nextOpen);
  }

  function handleSubmit() {
    if (isPending) return;
    setError(null);

    const combinedReason = notes.trim()
      ? `${selectedReason}: ${notes.trim()}`
      : selectedReason;

    startTransition(async () => {
      const result = await reportAndCloseRoom(
        roomId,
        combinedReason,
        shouldBlock
      );

      if (!result.success) {
        setError(result.error ?? "Could not submit report right now.");
        return;
      }

      onOpenChange(false);
      router.push("/board");
      router.refresh();
    });
  }

  return (
    <AnimatedModal
      open={open}
      onOpenChange={handleOpenChange}
      badge={
        <span className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-terracotta/25 bg-terracotta-tint px-3 py-1 text-xs font-semibold text-terracotta-deep">
          <Flag className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
          Safety Report
        </span>
      }
      title="Report & Close Room"
      description={`This immediately locks the room with ${partnerAlias}, logs your report, and frees up your active slot.`}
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
              onClick={handleSubmit}
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit &amp; Close Room
            </Button>
          </Pressable>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-xs font-semibold text-charcoal">
            Select a reason
          </legend>
          {REPORT_REASONS.map((reason) => {
            const active = selectedReason === reason;
            return (
              <label
                key={reason}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                  active
                    ? "border-terracotta/45 bg-terracotta-tint/55 font-medium text-charcoal"
                    : "border-warm-stone bg-warm-paper/60 text-slate-muted hover:text-charcoal"
                )}
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={reason}
                  checked={active}
                  onChange={() => setSelectedReason(reason)}
                  disabled={isPending}
                  className="h-4 w-4 accent-[#C95D4E]"
                />
                <span>{reason}</span>
              </label>
            );
          })}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="report-notes" className="text-xs">
            Additional context (optional)
          </Label>
          <textarea
            id="report-notes"
            rows={2}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isPending}
            placeholder="Briefly share anything helpful for safety review..."
            className="w-full resize-none rounded-xl border border-warm-stone bg-card-surface px-3.5 py-2.5 text-sm text-charcoal placeholder:text-slate-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
          />
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-warm-stone bg-warm-paper p-3">
          <Checkbox
            id="block-user-checkbox"
            checked={shouldBlock}
            onCheckedChange={(value) => setShouldBlock(value === true)}
            disabled={isPending}
            className="mt-0.5"
          />
          <Label
            htmlFor="block-user-checkbox"
            className="cursor-pointer text-xs font-normal leading-[18px] text-charcoal"
          >
            Also block <span className="font-semibold">{partnerAlias}</span> so
            neither of you sees the other&apos;s future Open Board cards.
          </Label>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-3.5 py-2.5 text-xs text-terracotta-deep"
          >
            {error}
          </p>
        )}
      </div>
    </AnimatedModal>
  );
}
