import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Open Board",
};
import { getWorkspaceContext } from "@/lib/queries/workspace";
import type { OpenBoardCard } from "@/types/database";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { FadeIn } from "@/components/motion";
import { Card } from "@/components/ui/card";
import { OpenBoardClient } from "@/components/board/open-board-client";

export default async function BoardPage() {
  const workspace = await getWorkspaceContext("/board");

  if (!workspace) {
    return (
      <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
          <FadeIn immediate>
            <Card className="w-full p-8 text-center shadow-[0_14px_36px_-18px_rgba(79,122,101,0.14)]">
              <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
                Setting up your anonymous profile
              </h1>
              <p className="mt-3 text-sm leading-[21px] text-slate-muted">
                Your account is signed in, but we could not find your profile
                row yet. Make sure you have run{" "}
                <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-xs text-charcoal">
                  supabase/migrations/001_initial_schema.sql
                </code>{" "}
                and{" "}
                <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-xs text-charcoal">
                  002_phase2_matching_rpc.sql
                </code>{" "}
                in the Supabase SQL Editor, then refresh this page.
              </p>
            </Card>
          </FadeIn>
        </main>
        <DisclaimerFooter />
      </div>
    );
  }

  const supabase = await createClient();

  // Strictly Layer-1 public columns only (NEVER private_details or email).
  const { data: openCards, error } = await supabase
    .from("public_open_board_cards")
    .select(
      "id, author_id, public_headline, tags, mode, status, created_at, author_alias, author_avatar_seed"
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[WeWon /board] public_open_board_cards error:", {
      code: error.code,
      message: error.message,
      hint: error.hint,
    });
    return (
      <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
          <FadeIn immediate>
            <Card className="w-full p-8 text-center shadow-[0_14px_36px_-18px_rgba(79,122,101,0.14)]">
              <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
                Run the Phase 2 database migration
              </h1>
              <p className="mt-3 text-sm leading-[21px] text-slate-muted">
                The Open Board could not load{" "}
                <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-xs text-charcoal">
                  public_open_board_cards
                </code>{" "}
                with author aliases. Paste{" "}
                <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-xs text-charcoal">
                  supabase/migrations/002_phase2_matching_rpc.sql
                </code>{" "}
                into the Supabase SQL Editor, run it, and refresh this page.
              </p>
            </Card>
          </FadeIn>
        </main>
        <DisclaimerFooter />
      </div>
    );
  }

  return (
    <OpenBoardClient
      profile={workspace.profile}
      initialCards={(openCards ?? []) as OpenBoardCard[]}
      initialActiveRoomCount={workspace.activeRoomCount}
      initialOpenCardCount={workspace.openCardCount}
    />
  );
}
