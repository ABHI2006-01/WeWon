"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  createChallengeSchema,
  type CreateChallengeInput,
} from "@/lib/validation/challenge";
import { detectCrisisKeywords } from "@/lib/safety";
import { sendMatchEmail } from "@/lib/email";
import { isUuid } from "@/lib/utils";
import type { OpenBoardCard } from "@/types/database";

export interface PledgeActionResult {
  success: boolean;
  error?: string;
}

export interface CreateChallengeResult {
  success: boolean;
  card?: OpenBoardCard;
  error?: string;
  limitReached?: boolean;
  crisisDetected?: boolean;
}

export interface WithdrawChallengeResult {
  success: boolean;
  error?: string;
}

export interface JoinChallengeResult {
  success: boolean;
  roomId?: string;
  error?: string;
  code?:
    | "ACTIVE_LIMIT_REACHED"
    | "CARD_NOT_OPEN"
    | "CARD_NOT_FOUND"
    | "CANNOT_JOIN_OWN_CARD"
    | "USER_BLOCKED";
}

export async function acceptCommunityPledge(): Promise<PledgeActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "Your session has expired. Please log in again.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ pledge_accepted: true })
    .eq("id", user.id);

  if (error) {
    return {
      success: false,
      error: "We could not save your pledge right now. Please try again.",
    };
  }

  revalidatePath("/board");
  return { success: true };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function createChallengeCard(
  input: CreateChallengeInput
): Promise<CreateChallengeResult> {
  const parsed = createChallengeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check your card details.",
    };
  }

  const crisisDetected =
    detectCrisisKeywords(parsed.data.publicHeadline) ||
    detectCrisisKeywords(parsed.data.privateDetails);

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "Your session has expired. Please log in again.",
    };
  }

  const { data, error } = await supabase.rpc("create_challenge_card", {
    p_public_headline: parsed.data.publicHeadline,
    p_private_details: parsed.data.privateDetails,
    p_tags: parsed.data.tags,
    p_mode: parsed.data.mode,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("ACTIVE_LIMIT_REACHED")) {
      return {
        success: false,
        limitReached: true,
        crisisDetected,
        error:
          "You already have 2 active rooms or open cards. Complete or withdraw one before posting another.",
      };
    }
    if (message.includes("create_challenge_card")) {
      return {
        success: false,
        crisisDetected,
        error:
          "Phase 2 database migration is missing. Run 002_phase2_matching_rpc.sql in the Supabase SQL Editor and try again.",
      };
    }
    return {
      success: false,
      crisisDetected,
      error: "Could not post your challenge right now. Please try again.",
    };
  }

  const created = Array.isArray(data) ? data[0] : data;
  if (!created) {
    return {
      success: false,
      crisisDetected,
      error: "Could not confirm your new challenge card. Please refresh.",
    };
  }

  revalidatePath("/board");
  revalidatePath("/rooms");

  return {
    success: true,
    card: created as OpenBoardCard,
    crisisDetected,
  };
}

export async function withdrawChallengeCard(
  cardId: string
): Promise<WithdrawChallengeResult> {
  if (!isUuid(cardId)) {
    return { success: false, error: "Invalid challenge card." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "Your session has expired. Please log in again.",
    };
  }

  const { data, error } = await supabase
    .from("challenge_cards")
    .update({ status: "closed" })
    .eq("id", cardId)
    .eq("author_id", user.id)
    .eq("status", "open")
    .select("id");

  if (error) {
    return {
      success: false,
      error: "Could not withdraw this card right now. Please try again.",
    };
  }

  if (!data || data.length === 0) {
    return {
      success: false,
      error: "This card was already joined or withdrawn.",
    };
  }

  revalidatePath("/board");
  revalidatePath("/rooms");
  return { success: true };
}

export async function joinChallengeCard(
  cardId: string
): Promise<JoinChallengeResult> {
  if (!isUuid(cardId)) {
    return {
      success: false,
      code: "CARD_NOT_FOUND",
      error: "Invalid challenge card.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "Your session has expired. Please log in again.",
    };
  }

  const { data: roomId, error } = await supabase.rpc("join_challenge_card", {
    p_card_id: cardId,
  });

  if (error) {
    console.error("[WeWon joinChallengeCard RPC error]", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    const message = error.message ?? "";
    if (message.includes("ACTIVE_LIMIT_REACHED")) {
      return {
        success: false,
        code: "ACTIVE_LIMIT_REACHED",
        error:
          "You already have 2 active rooms or open cards. Finish or withdraw one in My Rooms before joining another.",
      };
    }
    if (message.includes("CARD_NOT_OPEN")) {
      return {
        success: false,
        code: "CARD_NOT_OPEN",
        error:
          "Someone just joined this challenge a moment ago. Try another open card.",
      };
    }
    if (message.includes("USER_BLOCKED")) {
      return {
        success: false,
        code: "USER_BLOCKED",
        error: "This challenge card is not available.",
      };
    }
    if (message.includes("CANNOT_JOIN_OWN_CARD")) {
      return {
        success: false,
        code: "CANNOT_JOIN_OWN_CARD",
        error: "You cannot join your own challenge card.",
      };
    }
    if (message.includes("CARD_NOT_FOUND")) {
      return {
        success: false,
        code: "CARD_NOT_FOUND",
        error: "This challenge card is no longer available.",
      };
    }
    if (message.includes("join_challenge_card")) {
      return {
        success: false,
        error:
          "Phase 2 database migration is missing. Run 002_phase2_matching_rpc.sql in the Supabase SQL Editor and try again.",
      };
    }
    return {
      success: false,
      error: message
        ? `Could not join this challenge: ${message}`
        : "Could not join this challenge right now. Please try again.",
    };
  }

  // Handle scalar UUID string defensively in case an RPC proxy wraps it.
  const rawRoomId =
    typeof roomId === "string"
      ? roomId
      : Array.isArray(roomId) && typeof roomId[0] === "string"
        ? roomId[0]
        : typeof roomId === "object" &&
            roomId !== null &&
            "id" in roomId &&
            typeof (roomId as { id: unknown }).id === "string"
          ? (roomId as { id: string }).id
          : "";

  if (!isUuid(rawRoomId)) {
    console.error("[WeWon joinChallengeCard invalid roomId]", roomId);
    return {
      success: false,
      error: "Room was created, but its ID could not be read. Check My Rooms.",
    };
  }

  const matchedRoomId = rawRoomId;

  // Fire alias-only match notification email safely (never breaks matching).
  try {
    const [{ data: roomRow }, { data: joinerProfile }] = await Promise.all([
      supabase
        .from("rooms")
        .select("user_a_id")
        .eq("id", matchedRoomId)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("alias")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    if (roomRow?.user_a_id && joinerProfile?.alias) {
      await sendMatchEmail({
        recipientUserId: roomRow.user_a_id,
        partnerAlias: joinerProfile.alias,
        roomId: matchedRoomId,
      });
    }
  } catch {
    // Email notification failure must never block room creation.
  }

  revalidatePath("/board");
  revalidatePath("/rooms");

  return {
    success: true,
    roomId: matchedRoomId,
  };
}
