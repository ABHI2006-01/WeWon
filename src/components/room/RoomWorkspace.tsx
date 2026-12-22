"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { CheckSquare, MessageSquare, Sun, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { snappySpring } from "@/lib/motion";
import { detectCrisisKeywords } from "@/lib/safety";
import {
  confirmRoomWin,
  notifyPartnerOfMessage,
  saveGratitudeNote,
  startNextRound,
} from "@/app/rooms/[id]/actions";
import type {
  ChecklistItemRecord,
  MessageRecord,
  PeerIdentity,
  RoomRecord,
} from "@/types/database";
import { RoomHeader } from "@/components/room/RoomHeader";
import { InactivityBanner } from "@/components/room/InactivityBanner";
import { ChatPane } from "@/components/room/ChatPane";
import { ChecklistPane } from "@/components/room/ChecklistPane";
import { WeWonModal } from "@/components/room/WeWonModal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MobileTab = "chat" | "plan";

interface RoomWorkspaceProps {
  currentUserId: string;
  partner: PeerIdentity;
  initialRoom: RoomRecord;
  headline: string;
  privateDetails: string;
  tags: string[];
  initialMessages: MessageRecord[];
  initialChecklistItems: ChecklistItemRecord[];
  daysTogether: number;
  isInactive: boolean;
}

export function RoomWorkspace({
  currentUserId,
  partner,
  initialRoom,
  headline,
  privateDetails,
  tags,
  initialMessages,
  initialChecklistItems,
  daysTogether,
  isInactive,
}: RoomWorkspaceProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [room, setRoom] = useState<RoomRecord>(initialRoom);
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages);
  const [checklistItems, setChecklistItems] = useState<ChecklistItemRecord[]>(
    initialChecklistItems
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>("chat");
  const [hasChecklistUpdate, setHasChecklistUpdate] = useState(false);

  const [isClaimingWin, setIsClaimingWin] = useState(false);
  const [winError, setWinError] = useState<string | null>(null);
  const [isSavingArchive, setIsSavingArchive] = useState(false);
  const [isStartingNextRound, setIsStartingNextRound] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const mobileTabRef = useRef<MobileTab>(mobileTab);
  const roundNumberRef = useRef<number>(room.round_number);

  useEffect(() => {
    mobileTabRef.current = mobileTab;
  }, [mobileTab]);

  useEffect(() => {
    roundNumberRef.current = room.round_number;
  }, [room.round_number]);

  const isUserA = room.user_a_id === currentUserId;
  const partnerId = isUserA ? room.user_b_id : room.user_a_id;
  const isAlly = room.mode === "ally";
  const isSeekerInHealerMode = !isAlly && isUserA;
  const roomActive = room.status === "active";
  const myConfirmedWin = isUserA
    ? room.user_a_confirmed_win
    : room.user_b_confirmed_win;

  // Single Supabase Realtime channel for messages, checklist_items, and rooms.
  useEffect(() => {
    const channel = supabase
      .channel(`room:${room.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          const incoming = payload.new as MessageRecord;
          setMessages((prev) =>
            prev.some((item) => item.id === incoming.id)
              ? prev
              : [...prev, incoming]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "checklist_items",
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const incoming = payload.new as ChecklistItemRecord;
            if (incoming.round_number !== roundNumberRef.current) return;

            setChecklistItems((prev) =>
              prev.some((item) => item.id === incoming.id)
                ? prev
                : [...prev, incoming]
            );
            if (
              incoming.suggested_by_id !== currentUserId &&
              mobileTabRef.current === "chat"
            ) {
              setHasChecklistUpdate(true);
            }
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as ChecklistItemRecord;
            if (updated.round_number !== roundNumberRef.current) return;

            setChecklistItems((prev) =>
              prev.some((item) => item.id === updated.id)
                ? prev.map((item) => (item.id === updated.id ? updated : item))
                : [...prev, updated]
            );
            if (
              updated.owner_id !== currentUserId &&
              mobileTabRef.current === "chat"
            ) {
              setHasChecklistUpdate(true);
            }
          } else if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as Partial<ChecklistItemRecord>).id;
            if (!deletedId) return;
            setChecklistItems((prev) =>
              prev.filter((item) => item.id !== deletedId)
            );
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          const updated = payload.new as RoomRecord;
          setRoom(updated);
          if (updated.round_number !== roundNumberRef.current) {
            setChecklistItems((prev) =>
              prev.filter((item) => item.round_number === updated.round_number)
            );
            setWinError(null);
            setModalError(null);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "rooms",
          filter: `id=eq.${room.id}`,
        },
        () => {
          router.push("/rooms");
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, room.id, currentUserId, router]);

  const currentRoundItems = useMemo(
    () => checklistItems.filter((item) => item.round_number === room.round_number),
    [checklistItems, room.round_number]
  );

  // Progress & win unlock calculation aligned with confirm_room_win RPC.
  const {
    completedCount,
    totalCount,
    progressPercent,
    remainingSteps,
    canUnlockWin,
    missingStepRequirement,
    myCompletedCount,
    myTotalApprovedCount,
    myIncompleteCount,
    partnerCompletedCount,
  } = useMemo(() => {
    const approved = currentRoundItems.filter((item) => item.is_approved);
    const relevantApproved = isAlly
      ? approved
      : approved.filter((item) => item.owner_id === room.user_a_id);

    const total = relevantApproved.length;
    const completed = relevantApproved.filter((item) => item.is_completed).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    const remaining = Math.max(0, total - completed);

    const userAItems = approved.filter((item) => item.owner_id === room.user_a_id);
    const userBItems = approved.filter((item) => item.owner_id === room.user_b_id);

    let requirement: string | null = null;
    if (isAlly) {
      if (userAItems.length === 0 || userBItems.length === 0) {
        requirement = "Add at least 1 step for both sides to unlock 'We Won'";
      }
    } else if (userAItems.length === 0) {
      requirement = "Add at least 1 step to unlock 'We Won'";
    }

    const canUnlock = !requirement && total > 0 && remaining === 0;
    const myApproved = approved.filter((item) => item.owner_id === currentUserId);
    const myDone = myApproved.filter((item) => item.is_completed).length;

    return {
      completedCount: completed,
      totalCount: total,
      progressPercent: percent,
      remainingSteps: remaining,
      canUnlockWin: canUnlock,
      missingStepRequirement: requirement,
      myCompletedCount: myDone,
      myTotalApprovedCount: myApproved.length,
      myIncompleteCount: myApproved.length - myDone,
      partnerCompletedCount: approved.filter(
        (item) => item.owner_id === partnerId && item.is_completed
      ).length,
    };
  }, [currentRoundItems, isAlly, room.user_a_id, room.user_b_id, currentUserId, partnerId]);

  const canSuggestStep = isAlly || !isSeekerInHealerMode;

  async function handleSendMessage(content: string): Promise<{ error?: string }> {
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const optimistic: MessageRecord = {
      id,
      room_id: room.id,
      sender_id: currentUserId,
      content,
      created_at: nowIso,
    };

    setMessages((prev) => [...prev, optimistic]);

    const { error } = await supabase.from("messages").insert({
      id,
      room_id: room.id,
      sender_id: currentUserId,
      content,
    });

    if (error) {
      setMessages((prev) => prev.filter((item) => item.id !== id));
      return { error: "Could not send message. Please try again." };
    }

    void supabase
      .from("rooms")
      .update({ last_activity_at: nowIso })
      .eq("id", room.id);

    if (!detectCrisisKeywords(content)) {
      void notifyPartnerOfMessage(room.id);
    }

    return {};
  }

  async function handleAddOwnStep(title: string): Promise<{ error?: string }> {
    const id = crypto.randomUUID();
    const optimistic: ChecklistItemRecord = {
      id,
      room_id: room.id,
      owner_id: currentUserId,
      suggested_by_id: currentUserId,
      round_number: room.round_number,
      title,
      is_approved: true,
      is_completed: false,
      completed_at: null,
      created_at: new Date().toISOString(),
    };

    setChecklistItems((prev) => [...prev, optimistic]);
    setWinError(null);

    const { error } = await supabase.from("checklist_items").insert({
      id,
      room_id: room.id,
      owner_id: currentUserId,
      suggested_by_id: currentUserId,
      round_number: room.round_number,
      title,
      is_approved: true,
      is_completed: false,
    });

    if (error) {
      setChecklistItems((prev) => prev.filter((item) => item.id !== id));
      return { error: "Could not add this step. Please try again." };
    }

    void supabase
      .from("rooms")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", room.id);

    return {};
  }

  async function handleSuggestStep(title: string): Promise<{ error?: string }> {
    if (!partnerId) {
      return { error: "Your partner is no longer in this room." };
    }

    const id = crypto.randomUUID();
    const optimistic: ChecklistItemRecord = {
      id,
      room_id: room.id,
      owner_id: partnerId,
      suggested_by_id: currentUserId,
      round_number: room.round_number,
      title,
      is_approved: false,
      is_completed: false,
      completed_at: null,
      created_at: new Date().toISOString(),
    };

    setChecklistItems((prev) => [...prev, optimistic]);

    const { error } = await supabase.from("checklist_items").insert({
      id,
      room_id: room.id,
      owner_id: partnerId,
      suggested_by_id: currentUserId,
      round_number: room.round_number,
      title,
      is_approved: false,
      is_completed: false,
    });

    if (error) {
      setChecklistItems((prev) => prev.filter((item) => item.id !== id));
      return { error: "Could not suggest this step right now." };
    }

    return {};
  }

  function handleToggleItem(target: ChecklistItemRecord) {
    const nextCompleted = !target.is_completed;
    const completedAt = nextCompleted ? new Date().toISOString() : null;

    // 0ms optimistic flip
    setChecklistItems((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? { ...item, is_completed: nextCompleted, completed_at: completedAt }
          : item
      )
    );
    setWinError(null);

    void supabase
      .from("checklist_items")
      .update({ is_completed: nextCompleted, completed_at: completedAt })
      .eq("id", target.id)
      .then(({ error }) => {
        if (error) {
          // Clean rollback on failure
          setChecklistItems((prev) =>
            prev.map((item) => (item.id === target.id ? target : item))
          );
          setWinError("Could not update that step. Please try again.");
        }
      });
  }

  function handleAcceptSuggestion(target: ChecklistItemRecord) {
    setChecklistItems((prev) =>
      prev.map((item) =>
        item.id === target.id ? { ...item, is_approved: true } : item
      )
    );

    void supabase
      .from("checklist_items")
      .update({ is_approved: true })
      .eq("id", target.id)
      .then(({ error }) => {
        if (error) {
          setChecklistItems((prev) =>
            prev.map((item) => (item.id === target.id ? target : item))
          );
        }
      });
  }

  function handleDismissSuggestion(target: ChecklistItemRecord) {
    setChecklistItems((prev) => prev.filter((item) => item.id !== target.id));

    void supabase
      .from("checklist_items")
      .delete()
      .eq("id", target.id)
      .then(({ error }) => {
        if (error) {
          setChecklistItems((prev) => [...prev, target]);
        }
      });
  }

  function handleDeleteItem(target: ChecklistItemRecord) {
    setChecklistItems((prev) => prev.filter((item) => item.id !== target.id));

    void supabase
      .from("checklist_items")
      .delete()
      .eq("id", target.id)
      .then(({ error }) => {
        if (error) {
          setChecklistItems((prev) => [...prev, target]);
        }
      });
  }

  async function handleClaimWin() {
    if (isClaimingWin || !canUnlockWin) return;
    setWinError(null);
    setIsClaimingWin(true);

    const result = await confirmRoomWin(room.id);
    setIsClaimingWin(false);

    if (!result.success || !result.state) {
      setWinError(result.error ?? "Could not confirm your win.");
      return;
    }

    setRoom((prev) => ({
      ...prev,
      status: result.state!.status,
      round_number: result.state!.round_number,
      user_a_confirmed_win: result.state!.user_a_confirmed_win,
      user_b_confirmed_win: result.state!.user_b_confirmed_win,
    }));
  }

  async function handleSaveToArchive(note: string) {
    if (isSavingArchive) return;
    setModalError(null);
    setIsSavingArchive(true);

    const result = await saveGratitudeNote(room.id, room.round_number, note);
    setIsSavingArchive(false);

    if (!result.success) {
      setModalError(result.error ?? "Could not save your note.");
      return;
    }

    router.push("/wins");
  }

  async function handleStartNextRound(note: string) {
    if (isStartingNextRound) return;
    setModalError(null);
    setIsStartingNextRound(true);

    if (note.trim()) {
      await saveGratitudeNote(room.id, room.round_number, note);
    }

    const result = await startNextRound(room.id);
    setIsStartingNextRound(false);

    if (!result.success || !result.state) {
      setModalError(result.error ?? "Could not start the next round.");
      return;
    }

    const nextRound = result.state.round_number;
    setRoom((prev) => ({
      ...prev,
      status: result.state!.status,
      round_number: nextRound,
      user_a_confirmed_win: false,
      user_b_confirmed_win: false,
    }));
    setChecklistItems((prev) =>
      prev.filter((item) => item.round_number === nextRound)
    );
  }

  function handleSelectMobileTab(tab: MobileTab) {
    setMobileTab(tab);
    if (tab === "plan") {
      setHasChecklistUpdate(false);
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-warm-paper text-charcoal">
      <RoomHeader
        roomId={room.id}
        partnerAlias={partner.alias}
        partnerAvatarSeed={partner.avatar_seed}
        mode={room.mode}
        roundNumber={room.round_number}
        completedCount={completedCount}
        totalCount={totalCount}
        progressPercent={progressPercent}
      />

      {room.status === "active" && isInactive && (
        <InactivityBanner
          roomId={room.id}
          partnerAlias={partner.alias}
          lastNudgedAt={room.last_nudged_at ?? null}
          myIncompleteCount={myIncompleteCount}
          myTotalApprovedCount={myTotalApprovedCount}
          onNudgeSent={(ts) =>
            setRoom((prev) => ({ ...prev, last_nudged_at: ts }))
          }
          onSoloWon={() =>
            setRoom((prev) => ({ ...prev, status: "solo_won" }))
          }
        />
      )}

      {room.status === "solo_won" && (
        <div
          role="status"
          className="shrink-0 border-b border-sunrise/40 bg-sunrise-tint px-4 py-3 sm:px-6"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-sunrise-deep">
              <Sun className="h-4 w-4 stroke-[2]" aria-hidden="true" />
              Solo Win earned — your progress counts even when life gets busy.
            </span>
            <div className="flex items-center gap-2">
              <Button asChild size="sm" variant="secondary">
                <Link href="/wins">
                  <Trophy className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                  View Wins Archive
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/board">Open Board</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Segmented Tabs (Chat vs Our Plan) */}
      <div className="flex shrink-0 items-center justify-center border-b border-warm-stone bg-warm-paper px-4 py-2 lg:hidden">
        <div
          role="tablist"
          aria-label="Room view"
          className="grid w-full max-w-sm grid-cols-2 rounded-full border border-warm-stone bg-surface-container p-1"
        >
          {(
            [
              {
                id: "chat" as const,
                label: "Chat",
                icon: <MessageSquare className="h-3.5 w-3.5 stroke-[1.75]" />,
                showDot: false,
              },
              {
                id: "plan" as const,
                label: "Our Plan",
                icon: <CheckSquare className="h-3.5 w-3.5 stroke-[1.75]" />,
                showDot: hasChecklistUpdate,
              },
            ] as const
          ).map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectMobileTab(tab.id)}
                className={cn(
                  "relative inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active ? "text-charcoal" : "text-slate-muted"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="roomMobileTab"
                    transition={snappySpring}
                    className="absolute inset-0 rounded-full border border-warm-stone bg-card-surface shadow-[0_2px_8px_-2px_rgba(36,41,38,0.08)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {tab.icon}
                  {tab.label}
                  {tab.showDot && (
                    <span
                      aria-label="Partner updated the checklist"
                      className="h-2 w-2 animate-pulse rounded-full bg-sunrise"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Workspace: Desktop 55% / 45% Split-Screen, Mobile Single Pane */}
      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 overflow-hidden">
        <div
          className={cn(
            "min-h-0 w-full lg:flex lg:w-[55%]",
            mobileTab === "chat" ? "flex" : "hidden"
          )}
        >
          <ChatPane
            currentUserId={currentUserId}
            partnerAlias={partner.alias}
            partnerAvatarSeed={partner.avatar_seed}
            headline={headline}
            privateDetails={privateDetails}
            tags={tags}
            messages={messages}
            canSuggestStep={canSuggestStep}
            suggestTargetLabel={partner.alias}
            roomActive={roomActive}
            onSendMessage={handleSendMessage}
            onSuggestStep={handleSuggestStep}
          />
        </div>

        <div
          className={cn(
            "min-h-0 w-full lg:flex lg:w-[45%]",
            mobileTab === "plan" ? "flex" : "hidden"
          )}
        >
          <ChecklistPane
            mode={room.mode}
            currentUserId={currentUserId}
            partnerId={partnerId}
            partnerAlias={partner.alias}
            isSeekerInHealerMode={isSeekerInHealerMode}
            items={currentRoundItems}
            roomActive={roomActive}
            myConfirmedWin={myConfirmedWin}
            isClaimingWin={isClaimingWin}
            winError={winError}
            canUnlockWin={canUnlockWin}
            remainingSteps={remainingSteps}
            missingStepRequirement={missingStepRequirement}
            onAddOwnStep={handleAddOwnStep}
            onSuggestStep={handleSuggestStep}
            onToggleItem={handleToggleItem}
            onAcceptSuggestion={handleAcceptSuggestion}
            onDismissSuggestion={handleDismissSuggestion}
            onDeleteItem={handleDeleteItem}
            onClaimWin={handleClaimWin}
          />
        </div>
      </main>

      <WeWonModal
        open={room.status === "won"}
        roundNumber={room.round_number}
        partnerAlias={partner.alias}
        myStepsCount={myCompletedCount}
        partnerStepsCount={partnerCompletedCount}
        daysTogether={daysTogether}
        isSavingArchive={isSavingArchive}
        isStartingNextRound={isStartingNextRound}
        error={modalError}
        onSaveToArchive={handleSaveToArchive}
        onStartNextRound={handleStartNextRound}
      />
    </div>
  );
}
