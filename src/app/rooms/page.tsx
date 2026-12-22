import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Rooms",
};
import { getWorkspaceContext } from "@/lib/queries/workspace";
import type {
  ActiveRoomSummary,
  OpenBoardCard,
  PeerIdentity,
} from "@/types/database";
import { RoomsListClient } from "@/components/rooms/rooms-list-client";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { Card } from "@/components/ui/card";

export default async function RoomsPage() {
  const workspace = await getWorkspaceContext("/rooms");

  if (!workspace) {
    return (
      <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
          <Card className="w-full p-8 text-center">
            <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
              Profile not found
            </h1>
            <p className="mt-3 text-sm text-slate-muted">
              Make sure your Supabase migrations have been applied, then refresh
              this page.
            </p>
          </Card>
        </main>
        <DisclaimerFooter />
      </div>
    );
  }

  const supabase = await createClient();
  const userId = workspace.profile.id;

  const [roomsRes, openCardsRes] = await Promise.all([
    supabase
      .from("rooms")
      .select(
        "id, card_id, user_a_id, user_b_id, mode, status, last_activity_at, created_at"
      )
      .eq("status", "active")
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
      .order("last_activity_at", { ascending: false }),
    supabase
      .from("challenge_cards")
      .select("id, author_id, public_headline, tags, mode, status, created_at")
      .eq("author_id", userId)
      .eq("status", "open")
      .order("created_at", { ascending: false }),
  ]);

  if (roomsRes.error) {
    console.error("[WeWon /rooms] rooms query error:", {
      code: roomsRes.error.code,
      message: roomsRes.error.message,
      hint: roomsRes.error.hint,
    });
    return (
      <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
          <Card className="w-full p-8 text-center">
            <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
              Could not load your rooms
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

  if (openCardsRes.error) {
    console.error("[WeWon /rooms] open cards query error:", {
      code: openCardsRes.error.code,
      message: openCardsRes.error.message,
      hint: openCardsRes.error.hint,
    });
  }

  const rawRooms = roomsRes.data ?? [];
  const partnerIds = Array.from(
    new Set(
      rawRooms
        .map((r) => (r.user_a_id === userId ? r.user_b_id : r.user_a_id))
        .filter((id): id is string => Boolean(id))
    )
  );
  const cardIds = Array.from(
    new Set(
      rawRooms
        .map((r) => r.card_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  // Strictly exclude private_details and email on /rooms list view.
  const [partnersRes, cardsRes] = await Promise.all([
    partnerIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, alias, avatar_seed")
          .in("id", partnerIds)
      : Promise.resolve({ data: [] as PeerIdentity[], error: null }),
    cardIds.length > 0
      ? supabase
          .from("challenge_cards")
          .select("id, public_headline, tags")
          .in("id", cardIds)
      : Promise.resolve({
          data: [] as { id: string; public_headline: string; tags: string[] }[],
          error: null,
        }),
  ]);

  if (partnersRes.error) {
    console.error("[WeWon /rooms] partner profiles error:", {
      code: partnersRes.error.code,
      message: partnersRes.error.message,
      hint: partnersRes.error.hint,
    });
  }

  if (cardsRes.error) {
    console.error("[WeWon /rooms] linked challenge_cards error:", {
      code: cardsRes.error.code,
      message: cardsRes.error.message,
      hint: cardsRes.error.hint,
    });
  }

  const partnerMap = new Map(
    (partnersRes.data ?? []).map((p) => [p.id, p])
  );
  const cardMap = new Map(
    (cardsRes.data ?? []).map((c) => [c.id, c])
  );

  const roomSummaries: ActiveRoomSummary[] = rawRooms.map((room) => {
    const partnerId = room.user_a_id === userId ? room.user_b_id : room.user_a_id;
    const partner = partnerId ? partnerMap.get(partnerId) : undefined;
    const linkedCard = room.card_id ? cardMap.get(room.card_id) : undefined;

    return {
      id: room.id,
      card_id: room.card_id,
      mode: room.mode,
      status: room.status,
      last_activity_at: room.last_activity_at,
      created_at: room.created_at,
      headline: linkedCard?.public_headline ?? "Shared challenge",
      tags: linkedCard?.tags ?? [],
      partner_alias: partner?.alias ?? "DeletedUser",
      partner_avatar_seed: partner?.avatar_seed ?? "deleted-user",
    };
  });

  const openCards: OpenBoardCard[] = (openCardsRes.data ?? []).map((card) => ({
    ...card,
    author_alias: workspace.profile.alias,
    author_avatar_seed: workspace.profile.avatar_seed,
  }));

  return (
    <RoomsListClient
      profile={workspace.profile}
      rooms={roomSummaries}
      initialOpenCards={openCards}
    />
  );
}
