"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendNewMessageEmail, sendNudgeEmail } from "@/lib/email";
import { isUuid } from "@/lib/utils";
import type { RoomWinState } from "@/types/database";

export interface RoomActionResult {
  success: boolean;
  error?: string;
  state?: RoomWinState;
}

export async function confirmRoomWin(
  roomId: string
): Promise<RoomActionResult> {
  if (!isUuid(roomId)) {
    return { success: false, error: "Invalid room." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { data, error } = await supabase.rpc("confirm_room_win", {
    p_room_id: roomId,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("CHECKLIST_INCOMPLETE")) {
      return {
        success: false,
        error: "Complete all active steps first to unlock 'We Won'.",
      };
    }
    if (message.includes("confirm_room_win")) {
      return {
        success: false,
        error:
          "Phase 3 database migration is missing. Run 003_phase3_realtime_and_wins.sql in Supabase first.",
      };
    }
    return {
      success: false,
      error: "Could not confirm your win right now. Please try again.",
    };
  }

  revalidatePath(`/rooms/${roomId}`);
  revalidatePath("/rooms");
  revalidatePath("/wins");
  revalidatePath("/board");

  return {
    success: true,
    state: data as unknown as RoomWinState,
  };
}

export async function startNextRound(
  roomId: string
): Promise<RoomActionResult> {
  if (!isUuid(roomId)) {
    return { success: false, error: "Invalid room." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { data, error } = await supabase.rpc("start_next_round", {
    p_room_id: roomId,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("start_next_round")) {
      return {
        success: false,
        error:
          "Phase 3 database migration is missing. Run 003_phase3_realtime_and_wins.sql in Supabase first.",
      };
    }
    return {
      success: false,
      error: "Could not start the next round right now. Please try again.",
    };
  }

  revalidatePath(`/rooms/${roomId}`);
  revalidatePath("/rooms");
  revalidatePath("/wins");

  return {
    success: true,
    state: data as unknown as RoomWinState,
  };
}

export async function saveGratitudeNote(
  roomId: string,
  roundNumber: number,
  rawNote: string
): Promise<{ success: boolean; error?: string }> {
  const note = rawNote.trim();
  if (!note) {
    return { success: true };
  }

  if (!isUuid(roomId) || roundNumber < 1) {
    return { success: false, error: "Invalid room or round." };
  }

  if (note.length > 500) {
    return {
      success: false,
      error: "Gratitude note must be 500 characters or fewer.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { error } = await supabase.rpc("save_win_gratitude_note", {
    p_room_id: roomId,
    p_round_number: roundNumber,
    p_note: note,
  });

  if (error) {
    // Graceful fallback if migration 006 hasn't been applied yet.
    if (error.message?.includes("save_win_gratitude_note")) {
      const { error: fallbackError } = await supabase
        .from("gratitude_notes")
        .upsert(
          {
            room_id: roomId,
            author_id: user.id,
            round_number: roundNumber,
            note,
          },
          { onConflict: "room_id,author_id,round_number" }
        );

      if (fallbackError) {
        console.error("[WeWon saveGratitudeNote fallback error]", fallbackError);
        return {
          success: false,
          error: "Could not save your gratitude note right now.",
        };
      }
      revalidatePath("/wins");
      return { success: true };
    }

    console.error("[WeWon saveGratitudeNote RPC error]", error);
    return {
      success: false,
      error: "Could not save your gratitude note right now.",
    };
  }

  revalidatePath("/wins");
  return { success: true };
}

export async function deleteRoom(
  roomId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isUuid(roomId)) {
    return { success: false, error: "Invalid room." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { error } = await supabase.rpc("delete_room", {
    p_room_id: roomId,
  });

  if (error) {
    console.error("[WeWon deleteRoom RPC error]", error);
    if (error.message?.includes("delete_room")) {
      return {
        success: false,
        error:
          "Run 006_room_delete_and_saved_wins.sql in the Supabase SQL Editor first to enable deleting rooms.",
      };
    }
    return {
      success: false,
      error: "Could not delete this room right now. Please try again.",
    };
  }

  revalidatePath("/board");
  revalidatePath("/rooms");
  revalidatePath("/wins");
  return { success: true };
}

export async function reportAndCloseRoom(
  roomId: string,
  reason: string,
  shouldBlock: boolean
): Promise<{ success: boolean; error?: string }> {
  if (!isUuid(roomId)) {
    return { success: false, error: "Invalid room." };
  }

  const trimmed = reason.trim();
  if (!trimmed) {
    return { success: false, error: "Please select a reason." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { error } = await supabase.rpc("report_and_close_room", {
    p_room_id: roomId,
    p_reason: trimmed,
    p_should_block: shouldBlock,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("report_and_close_room")) {
      return {
        success: false,
        error:
          "Run 004_phase4_safety_and_launch.sql in Supabase first to enable reporting.",
      };
    }
    return {
      success: false,
      error: "Could not submit your report right now. Please try again.",
    };
  }

  revalidatePath("/board");
  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { success: true };
}

export async function switchRoomToSoloWin(
  roomId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isUuid(roomId)) {
    return { success: false, error: "Invalid room." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { error } = await supabase.rpc("switch_room_to_solo_win", {
    p_room_id: roomId,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("CHECKLIST_INCOMPLETE")) {
      return {
        success: false,
        error: "Complete all of your own approved steps first to claim a Solo Win.",
      };
    }
    if (message.includes("INACTIVITY_NOT_REACHED")) {
      return {
        success: false,
        error: "Solo Win unlocks after 4 days of inactivity.",
      };
    }
    if (message.includes("switch_room_to_solo_win")) {
      return {
        success: false,
        error: "Run 004_phase4_safety_and_launch.sql in Supabase first.",
      };
    }
    return {
      success: false,
      error: "Could not switch to Solo Win right now.",
    };
  }

  revalidatePath(`/rooms/${roomId}`);
  revalidatePath("/rooms");
  revalidatePath("/wins");
  revalidatePath("/board");
  return { success: true };
}

export async function releaseRoomToBoard(
  roomId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isUuid(roomId)) {
    return { success: false, error: "Invalid room." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { error } = await supabase.rpc("release_room_to_board", {
    p_room_id: roomId,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("INACTIVITY_NOT_REACHED")) {
      return {
        success: false,
        error: "Releasing an inactive room unlocks after 4 quiet days.",
      };
    }
    if (message.includes("release_room_to_board")) {
      return {
        success: false,
        error: "Run 004_phase4_safety_and_launch.sql in Supabase first.",
      };
    }
    return {
      success: false,
      error: "Could not release this room right now.",
    };
  }

  revalidatePath("/board");
  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { success: true };
}

export async function sendRoomNudge(roomId: string): Promise<{
  success: boolean;
  error?: string;
  lastNudgedAt?: string;
  emailSent?: boolean;
}> {
  if (!isUuid(roomId)) {
    return { success: false, error: "Invalid room." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { data, error } = await supabase.rpc("record_room_nudge", {
    p_room_id: roomId,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("NUDGE_COOLDOWN")) {
      return {
        success: false,
        error: "You already sent a nudge in the last 24 hours.",
      };
    }
    if (message.includes("INACTIVITY_NOT_REACHED")) {
      return {
        success: false,
        error: "Gentle nudges unlock after 4 quiet days.",
      };
    }
    if (message.includes("record_room_nudge")) {
      return {
        success: false,
        error: "Run 004_phase4_safety_and_launch.sql in Supabase first.",
      };
    }
    return {
      success: false,
      error: "Could not send a nudge right now.",
    };
  }

  const payload = (data ?? {}) as {
    partner_id?: string | null;
    last_nudged_at?: string;
  };

  let emailSent = false;
  if (payload.partner_id) {
    const { data: senderProfile } = await supabase
      .from("profiles")
      .select("alias")
      .eq("id", user.id)
      .maybeSingle();

    if (senderProfile?.alias) {
      emailSent = await sendNudgeEmail({
        recipientUserId: payload.partner_id,
        partnerAlias: senderProfile.alias,
        roomId,
      });
    }
  }

  revalidatePath(`/rooms/${roomId}`);
  return {
    success: true,
    lastNudgedAt: payload.last_nudged_at,
    emailSent,
  };
}

/**
 * Throttled server notification for new messages (max 1 email per hour per room).
 * Never accepts or includes message text—alias and room link only.
 */
export async function notifyPartnerOfMessage(roomId: string): Promise<void> {
  if (!isUuid(roomId)) return;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: allowed, error: slotError } = await supabase.rpc(
      "claim_message_email_slot",
      { p_room_id: roomId }
    );
    if (slotError || !allowed) return;

    const [{ data: room }, { data: senderProfile }] = await Promise.all([
      supabase
        .from("rooms")
        .select("user_a_id, user_b_id")
        .eq("id", roomId)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("alias")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    if (!room || !senderProfile?.alias) return;

    const recipientId =
      room.user_a_id === user.id ? room.user_b_id : room.user_a_id;
    if (!recipientId) return;

    await sendNewMessageEmail({
      recipientUserId: recipientId,
      partnerAlias: senderProfile.alias,
      roomId,
    });
  } catch {
    // Email notification failure must never break chat UX.
  }
}
