import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/queries/workspace";
import { INACTIVITY_MS } from "@/lib/safety";
import { computeDaysTogether, isOlderThanMs, isUuid } from "@/lib/utils";
import type {
  ChecklistItemRecord,
  MessageRecord,
  PeerIdentity,
  RoomRecord,
} from "@/types/database";
import { RoomWorkspace } from "@/components/room/RoomWorkspace";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Room",
};

interface RoomDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function RoomDetailPage({ params }: RoomDetailPageProps) {
  const { id } = await params;
  if (!isUuid(id)) {
    redirect("/board");
  }

  const workspace = await getWorkspaceContext(`/rooms/${id}`);
  if (!workspace) {
    redirect("/board");
  }

  const supabase = await createClient();
  const userId = workspace.profile.id;

  // Protected by RLS (rooms_select_participants): returns null for non-members.
  let roomData: RoomRecord | null = null;
  let roomErrMessage = "";

  const roomRes = await supabase
    .from("rooms")
    .select(
      "id, card_id, user_a_id, user_b_id, mode, status, round_number, user_a_confirmed_win, user_b_confirmed_win, last_activity_at, last_nudged_at, last_email_notified_at, created_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (roomRes.error) {
    console.error("[WeWon /rooms/[id]] room query error:", {
      roomId: id,
      code: roomRes.error.code,
      message: roomRes.error.message,
      hint: roomRes.error.hint,
    });
    roomErrMessage = roomRes.error.message ?? "";
    if (
      roomErrMessage.includes("last_nudged_at") ||
      roomErrMessage.includes("last_email_notified_at")
    ) {
      // Graceful fallback if migration 004 hasn't been applied yet.
      const fallbackRoom = await supabase
        .from("rooms")
        .select(
          "id, card_id, user_a_id, user_b_id, mode, status, round_number, user_a_confirmed_win, user_b_confirmed_win, last_activity_at, created_at"
        )
        .eq("id", id)
        .maybeSingle();

      if (fallbackRoom.error) {
        roomErrMessage = fallbackRoom.error.message ?? "";
      } else if (fallbackRoom.data) {
        roomErrMessage = "";
        roomData = {
          ...fallbackRoom.data,
          last_nudged_at: null,
          last_email_notified_at: null,
        };
      }
    }
  } else {
    roomData = (roomRes.data as RoomRecord | null) ?? null;
  }

  if (roomErrMessage) {
    if (roomErrMessage.includes("round_number")) {
      return (
        <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
          <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
            <Card className="w-full p-8 text-center shadow-[0_14px_36px_-18px_rgba(79,122,101,0.14)]">
              <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
                Run the Phase 3 database migration
              </h1>
              <p className="mt-3 text-sm leading-[21px] text-slate-muted">
                Paste{" "}
                <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-xs text-charcoal">
                  supabase/migrations/003_phase3_realtime_and_wins.sql
                </code>{" "}
                into the Supabase SQL Editor, run it, and refresh this room.
              </p>
            </Card>
          </main>
          <DisclaimerFooter />
        </div>
      );
    }

    return (
      <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
          <Card className="w-full p-8 text-center shadow-[0_14px_36px_-18px_rgba(79,122,101,0.14)]">
            <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
              Could not open this room
            </h1>
            <p className="mt-3 text-sm leading-[21px] text-slate-muted">
              Make sure you have run{" "}
              <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-xs text-charcoal">
                supabase/migrations/005_fix_rooms_rls_and_joins.sql
              </code>{" "}
              in the Supabase SQL Editor, then refresh this page.
            </p>
          </Card>
        </main>
        <DisclaimerFooter />
      </div>
    );
  }

  if (
    !roomData ||
    (roomData.user_a_id !== userId && roomData.user_b_id !== userId)
  ) {
    console.warn("[WeWon /rooms/[id]] room missing or caller not participant", {
      roomId: id,
    });
    redirect("/board");
  }

  const typedRoom = roomData;
  const partnerId =
    typedRoom.user_a_id === userId ? typedRoom.user_b_id : typedRoom.user_a_id;

  // Strictly fetch non-PII public profile columns; never query or pass email.
  const [partnerRes, cardRes, messagesRes, checklistRes] = await Promise.all([
    partnerId
      ? supabase
          .from("profiles")
          .select("id, alias, avatar_seed")
          .eq("id", partnerId)
          .maybeSingle<PeerIdentity>()
      : Promise.resolve({ data: null, error: null }),
    typedRoom.card_id
      ? supabase
          .from("challenge_cards")
          .select("public_headline, private_details, tags")
          .eq("id", typedRoom.card_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("messages")
      .select("id, room_id, sender_id, content, created_at")
      .eq("room_id", typedRoom.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("checklist_items")
      .select(
        "id, room_id, owner_id, suggested_by_id, round_number, title, is_approved, is_completed, completed_at, created_at"
      )
      .eq("room_id", typedRoom.id)
      .eq("round_number", typedRoom.round_number)
      .order("created_at", { ascending: true }),
  ]);

  if (partnerRes.error) {
    console.error("[WeWon /rooms/[id]] partner profile error:", partnerRes.error);
  }
  if (cardRes.error) {
    console.error("[WeWon /rooms/[id]] linked challenge_cards error:", cardRes.error);
  }
  if (messagesRes.error) {
    console.error("[WeWon /rooms/[id]] messages query error:", messagesRes.error);
  }
  if (checklistRes.error) {
    console.error("[WeWon /rooms/[id]] checklist_items query error:", checklistRes.error);
  }

  const partner: PeerIdentity = partnerRes.data ?? {
    id: partnerId ?? "deleted",
    alias: "DeletedUser",
    avatar_seed: "deleted-user",
  };

  const daysTogether = computeDaysTogether(typedRoom.created_at);
  const isInactive = isOlderThanMs(typedRoom.last_activity_at, INACTIVITY_MS);

  return (
    <RoomWorkspace
      currentUserId={userId}
      partner={partner}
      initialRoom={typedRoom}
      headline={cardRes.data?.public_headline ?? "Private 1-on-1 Room"}
      privateDetails={
        cardRes.data?.private_details ??
        "No private details were attached to this room."
      }
      tags={cardRes.data?.tags ?? []}
      initialMessages={(messagesRes.data ?? []) as MessageRecord[]}
      initialChecklistItems={(checklistRes.data ?? []) as ChecklistItemRecord[]}
      daysTogether={daysTogether}
      isInactive={isInactive}
    />
  );
}
