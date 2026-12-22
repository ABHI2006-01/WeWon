import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PublicProfile, WorkspaceContext } from "@/types/database";

/**
 * Loads the authenticated user's public (non-PII) profile plus active room/card counts.
 * Redirects unauthenticated visitors to /login?next=<nextPath>.
 */
export async function getWorkspaceContext(
  nextPath: string
): Promise<WorkspaceContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const [profileRes, roomsCountRes, cardsCountRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, alias, avatar_seed, wins_count, pledge_accepted, email_notifications_enabled"
      )
      .eq("id", user.id)
      .maybeSingle<PublicProfile>(),
    supabase
      .from("rooms")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`),
    supabase
      .from("challenge_cards")
      .select("id", { count: "exact", head: true })
      .eq("author_id", user.id)
      .eq("status", "open"),
  ]);

  if (roomsCountRes.error) {
    console.error("[WeWon workspace] rooms count error:", {
      code: roomsCountRes.error.code,
      message: roomsCountRes.error.message,
      hint: roomsCountRes.error.hint,
    });
  }

  if (cardsCountRes.error) {
    console.error("[WeWon workspace] open cards count error:", {
      code: cardsCountRes.error.code,
      message: cardsCountRes.error.message,
      hint: cardsCountRes.error.hint,
    });
  }

  if (profileRes.error || !profileRes.data) {
    // Graceful fallback if migration 004 hasn't been applied yet.
    const fallbackRes = await supabase
      .from("profiles")
      .select("id, alias, avatar_seed, wins_count, pledge_accepted")
      .eq("id", user.id)
      .maybeSingle();

    if (fallbackRes.error || !fallbackRes.data) {
      return null;
    }

    const activeRoomCount = roomsCountRes.count ?? 0;
    const openCardCount = cardsCountRes.count ?? 0;

    return {
      profile: {
        ...fallbackRes.data,
        email_notifications_enabled: true,
      },
      activeRoomCount,
      openCardCount,
      activeItemCount: activeRoomCount + openCardCount,
    };
  }

  const activeRoomCount = roomsCountRes.count ?? 0;
  const openCardCount = cardsCountRes.count ?? 0;

  return {
    profile: profileRes.data,
    activeRoomCount,
    openCardCount,
    activeItemCount: activeRoomCount + openCardCount,
  };
}
