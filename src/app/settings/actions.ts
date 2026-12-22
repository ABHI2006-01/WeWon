"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateEmailNotifications(
  enabled: boolean
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please log in." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ email_notifications_enabled: enabled })
    .eq("id", user.id);

  if (error) {
    const message = error.message ?? "";
    if (message.includes("email_notifications_enabled")) {
      return {
        success: false,
        error:
          "Run 004_phase4_safety_and_launch.sql in Supabase first to save notification preferences.",
      };
    }
    return {
      success: false,
      error: "Could not save your notification preference. Please try again.",
    };
  }

  revalidatePath("/settings");
  return { success: true };
}
