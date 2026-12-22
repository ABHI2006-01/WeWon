import "server-only";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";

/**
 * Shared server-side account deletion handler used by DELETE /api/account
 * and POST /api/account/delete. Cascades profiles and removes the auth.users
 * record so email is permanently erased while past rooms display DeletedUser.
 */
export async function deleteCurrentAccountResponse(): Promise<NextResponse> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "You must be signed in to delete your account." },
        { status: 401 }
      );
    }

    if (!hasAdminKey()) {
      return NextResponse.json(
        {
          error:
            "Account deletion is not configured yet. Add SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY to .env.local and try again.",
        },
        { status: 503 }
      );
    }

    const admin = createAdminClient();
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);

    if (deleteError) {
      return NextResponse.json(
        { error: "Could not delete your account right now. Please try again." },
        { status: 500 }
      );
    }

    await supabase.auth.signOut();

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "An unexpected error occurred while deleting your account." },
      { status: 500 }
    );
  }
}
