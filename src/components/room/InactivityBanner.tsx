"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, Clock, Loader2, LogOut, Trophy } from "lucide-react";
import {
  releaseRoomToBoard,
  sendRoomNudge,
  switchRoomToSoloWin,
} from "@/app/rooms/[id]/actions";
import { NUDGE_COOLDOWN_MS } from "@/lib/safety";
import { isOlderThanMs } from "@/lib/utils";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";

interface InactivityBannerProps {
  roomId: string;
  partnerAlias: string;
  lastNudgedAt: string | null;
  myIncompleteCount: number;
  myTotalApprovedCount: number;
  onNudgeSent: (lastNudgedAt: string) => void;
  onSoloWon: () => void;
}

export function InactivityBanner({
  roomId,
  partnerAlias,
  lastNudgedAt,
  myIncompleteCount,
  myTotalApprovedCount,
  onNudgeSent,
  onSoloWon,
}: InactivityBannerProps) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReleaseOpen, setConfirmReleaseOpen] = useState(false);

  const [isNudging, startNudge] = useTransition();
  const [isSoloWinning, startSoloWin] = useTransition();
  const [isReleasing, startRelease] = useTransition();

  const nudgeOnCooldown = Boolean(
    lastNudgedAt && !isOlderThanMs(lastNudgedAt, NUDGE_COOLDOWN_MS)
  );

  const canClaimSolo = myTotalApprovedCount > 0 && myIncompleteCount === 0;

  function handleNudge() {
    if (isNudging || nudgeOnCooldown) return;
    setError(null);
    setFeedback(null);

    startNudge(async () => {
      const result = await sendRoomNudge(roomId);
      if (!result.success) {
        setError(result.error ?? "Could not send a nudge right now.");
        return;
      }

      if (result.lastNudgedAt) {
        onNudgeSent(result.lastNudgedAt);
      }
      setFeedback(
        result.emailSent
          ? `Sent a gentle nudge email to ${partnerAlias}.`
          : `Nudge logged for ${partnerAlias}. (Email delivery skips locally when RESEND_API_KEY is unset.)`
      );
    });
  }

  function handleSoloWin() {
    if (isSoloWinning) return;
    setError(null);
    setFeedback(null);

    if (!canClaimSolo) {
      setError(
        myTotalApprovedCount === 0
          ? "Add at least 1 step of your own first, complete it, then switch to Solo Win."
          : `Finish your remaining ${myIncompleteCount} ${myIncompleteCount === 1 ? "step" : "steps"} first to claim a Solo Win.`
      );
      return;
    }

    startSoloWin(async () => {
      const result = await switchRoomToSoloWin(roomId);
      if (!result.success) {
        setError(result.error ?? "Could not switch to Solo Win.");
        return;
      }

      onSoloWon();
    });
  }

  function handleConfirmRelease() {
    if (isReleasing) return;
    setError(null);

    startRelease(async () => {
      const result = await releaseRoomToBoard(roomId);
      if (!result.success) {
        setError(result.error ?? "Could not release this room right now.");
        return;
      }

      setConfirmReleaseOpen(false);
      router.push("/board");
      router.refresh();
    });
  }

  return (
    <>
      <div
        role="region"
        aria-label="Room inactivity options"
        className="shrink-0 border-b border-sunrise/35 bg-sunrise-tint/85 px-4 py-3 sm:px-6"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-2.5">
            <Clock
              className="mt-0.5 h-4 w-4 shrink-0 text-sunrise-deep stroke-[1.75]"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <p className="text-xs font-semibold text-sunrise-deep">
                This room has been quiet for over 4 days
              </p>
              <p className="text-[11px] leading-[17px] text-charcoal/80">
                Real life happens—you can nudge {partnerAlias}, claim a Solo Win
                once your steps are done, or release this slot back to the Open
                Board.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Pressable>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isNudging || nudgeOnCooldown}
                onClick={handleNudge}
                className="border-sunrise/40 bg-card-surface text-charcoal hover:bg-sunrise-tint"
              >
                {isNudging ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bell className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                )}
                {nudgeOnCooldown ? "Nudged Today" : "Send a Gentle Nudge"}
              </Button>
            </Pressable>

            <Pressable>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={isSoloWinning}
                onClick={handleSoloWin}
              >
                {isSoloWinning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trophy className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                )}
                Switch to Solo Win
              </Button>
            </Pressable>

            <Pressable>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isReleasing}
                onClick={() => setConfirmReleaseOpen(true)}
                className="text-slate-muted hover:bg-card-surface hover:text-charcoal"
              >
                <LogOut className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                Release Room
              </Button>
            </Pressable>
          </div>
        </div>

        {(feedback || error) && (
          <div className="mx-auto mt-2 max-w-7xl">
            {feedback && (
              <p role="status" className="text-xs font-medium text-sage-deep">
                {feedback}
              </p>
            )}
            {error && (
              <p role="alert" className="text-xs font-medium text-terracotta-deep">
                {error}
              </p>
            )}
          </div>
        )}
      </div>

      <AnimatedModal
        open={confirmReleaseOpen}
        onOpenChange={(open) => {
          if (!isReleasing) setConfirmReleaseOpen(open);
        }}
        title="Release this quiet room?"
        description={`This archives the room with ${partnerAlias} and immediately frees up one of your 2 active slots so you can join or post another challenge.`}
        footer={
          <>
            <Pressable>
              <Button
                type="button"
                variant="outline"
                disabled={isReleasing}
                onClick={() => setConfirmReleaseOpen(false)}
              >
                Stay in Room
              </Button>
            </Pressable>
            <Pressable>
              <Button
                type="button"
                disabled={isReleasing}
                onClick={handleConfirmRelease}
              >
                {isReleasing && <Loader2 className="h-4 w-4 animate-spin" />}
                Release Room
              </Button>
            </Pressable>
          </>
        }
      />
    </>
  );
}
