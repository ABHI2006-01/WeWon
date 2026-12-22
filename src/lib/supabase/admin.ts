import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

export function hasAdminKey(): boolean {
  return Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );
}

/**
 * Server-only admin client powered by SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY).
 * Used strictly for account deletion and server-side notification email lookups.
 */
export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const adminKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

  if (!adminKey) {
    throw new Error(
      "Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY in server environment (.env.local)."
    );
  }

  return createSupabaseClient<Database>(url, adminKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
