import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Quote, Sprout, Sun } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/queries/workspace";
import { formatRelativeTime } from "@/lib/utils";
import type { GratitudeNoteRecord, PeerIdentity } from "@/types/database";
import { AppHeader } from "@/components/app-header";
import { AnonymousAvatar } from "@/components/anonymous-avatar";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { AmbientBackdrop } from "@/components/ambient-backdrop";
import {
  FadeIn,
  Pressable,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Wins Archive",
};

function formatWinDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default async function WinsPage() {
  const workspace = await getWorkspaceContext("/wins");

  if (!workspace) {
    return (
      <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
          <Card className="w-full p-8 text-center">
            <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
              Profile not found
            </h1>
          </Card>
        </main>
        <DisclaimerFooter />
      </div>
    );
  }

  const supabase = await createClient();
  const userId = workspace.profile.id;

  const { data: wonRooms, error: wonRoomsError } = await supabase
    .from("rooms")
    .select(
      "id, card_id, user_a_id, user_b_id, mode, status, round_number, last_activity_at, created_at"
    )
    .in("status", ["won", "solo_won"])
    .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
    .order("last_activity_at", { ascending: false });

  if (wonRoomsError) {
    console.error("[WeWon /wins] won rooms query error:", {
      code: wonRoomsError.code,
      message: wonRoomsError.message,
      hint: wonRoomsError.hint,
    });
  }

  const roomRows = wonRooms ?? [];
  const roomIds = roomRows.map((r) => r.id);
  const partnerIds = Array.from(
    new Set(
      roomRows
        .map((r) => (r.user_a_id === userId ? r.user_b_id : r.user_a_id))
        .filter((id): id is string => Boolean(id))
    )
  );
  const cardIds = Array.from(
    new Set(
      roomRows.map((r) => r.card_id).filter((id): id is string => Boolean(id))
    )
  );

  // Strictly non-PII queries: never fetch private_details or email on /wins.
  const [partnersRes, cardsRes, notesRes, completedStepsRes] =
    await Promise.all([
      partnerIds.length > 0
        ? supabase
            .from("profiles")
            .select("id, alias, avatar_seed")
            .in("id", partnerIds)
        : Promise.resolve({ data: [] as PeerIdentity[] }),
      cardIds.length > 0
        ? supabase
            .from("challenge_cards")
            .select("id, public_headline")
            .in("id", cardIds)
        : Promise.resolve({
            data: [] as { id: string; public_headline: string }[],
          }),
      roomIds.length > 0
        ? supabase
            .from("gratitude_notes")
            .select("id, room_id, author_id, round_number, note, created_at")
            .in("room_id", roomIds)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] as GratitudeNoteRecord[] }),
      roomIds.length > 0
        ? supabase
            .from("checklist_items")
            .select("room_id")
            .in("room_id", roomIds)
            .eq("is_completed", true)
            .eq("is_approved", true)
        : Promise.resolve({ data: [] as { room_id: string }[] }),
    ]);

  const partnerMap = new Map(
    (partnersRes.data ?? []).map((p) => [p.id, p])
  );
  const cardMap = new Map((cardsRes.data ?? []).map((c) => [c.id, c]));
  const notesByRoom = new Map<string, GratitudeNoteRecord[]>();
  for (const note of notesRes.data ?? []) {
    const existing = notesByRoom.get(note.room_id) ?? [];
    existing.push(note);
    notesByRoom.set(note.room_id, existing);
  }
  const stepsCountByRoom = new Map<string, number>();
  for (const row of completedStepsRes.data ?? []) {
    stepsCountByRoom.set(
      row.room_id,
      (stepsCountByRoom.get(row.room_id) ?? 0) + 1
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
      <AppHeader
        alias={workspace.profile.alias}
        avatarSeed={workspace.profile.avatar_seed}
        winsCount={workspace.profile.wins_count}
        activeRoomCount={workspace.activeRoomCount}
        activeItemCount={workspace.activeItemCount}
      />

      <main className="relative flex-1 overflow-hidden">
        <AmbientBackdrop variant="subtle" />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-9">
          <FadeIn
            immediate
            y={10}
            className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
          >
            <div className="flex flex-col gap-1">
              <h1 className="font-serif text-[30px] font-semibold leading-[36px] tracking-[-0.25px] text-charcoal">
                Wins Archive
              </h1>
              <p className="text-sm leading-[21px] text-slate-muted">
                Every shared win, solo milestone, and gratitude note you&apos;ve
                collected.
              </p>
            </div>
            <Badge variant="ally" className="w-fit tabular-nums">
              <Sun className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
              {workspace.profile.wins_count}{" "}
              {workspace.profile.wins_count === 1 ? "shared win" : "shared wins"}
            </Badge>
          </FadeIn>

          {roomRows.length === 0 ? (
            <FadeIn immediate delay={0.06} y={14}>
              <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-6 py-12 text-center shadow-[0_14px_36px_-20px_rgba(230,159,69,0.16)]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sunrise-tint text-sunrise-deep ring-4 ring-sunrise-tint/60">
                  <Sun className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <h2 className="font-serif text-[24px] font-semibold leading-8 text-charcoal">
                    Your first shared win is ahead
                  </h2>
                  <p className="max-w-md text-pretty text-sm leading-[21px] text-slate-muted">
                    When you and a partner complete your checklist and both
                    confirm &ldquo;We Won,&rdquo; your celebration and gratitude
                    notes will appear here.
                  </p>
                </div>

                <Pressable className="pt-1">
                  <Button asChild variant="outline">
                    <Link href="/board">Browse Open Board</Link>
                  </Button>
                </Pressable>
              </Card>
            </FadeIn>
          ) : (
            <StaggerContainer
              immediate
              className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2"
            >
              {roomRows.map((room) => {
                const partnerId =
                  room.user_a_id === userId ? room.user_b_id : room.user_a_id;
                const partner = partnerId
                  ? partnerMap.get(partnerId)
                  : undefined;
                const linkedCard = room.card_id
                  ? cardMap.get(room.card_id)
                  : undefined;
                const notes = notesByRoom.get(room.id) ?? [];
                const completedSteps = stepsCountByRoom.get(room.id) ?? 0;
                const isAlly = room.mode === "ally";
                const isSolo = room.status === "solo_won";

                return (
                  <StaggerItem key={room.id}>
                    <article className="wewon-card-hover flex h-full flex-col justify-between gap-5 rounded-2xl border border-sunrise/30 bg-gradient-to-b from-sunrise-tint/45 via-card-surface to-card-surface p-6">
                      <div className="flex flex-col gap-4">
                        <header className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <AnonymousAvatar
                              seed={partner?.avatar_seed ?? "deleted-user"}
                              alias={partner?.alias ?? "DeletedUser"}
                              size={38}
                            />
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-semibold text-charcoal">
                                {isSolo
                                  ? "Solo Win"
                                  : `Won with ${partner?.alias ?? "DeletedUser"}`}
                              </span>
                              <time
                                dateTime={room.last_activity_at}
                                suppressHydrationWarning
                                className="text-xs tabular-nums text-slate-muted"
                              >
                                {formatWinDate(room.last_activity_at)} •{" "}
                                {formatRelativeTime(room.last_activity_at)}
                              </time>
                            </div>
                          </div>

                          <Badge variant={isSolo ? "neutral" : isAlly ? "ally" : "healer"}>
                            {isSolo ? (
                              <Sun
                                className="h-3 w-3 stroke-[1.75]"
                                aria-hidden="true"
                              />
                            ) : isAlly ? (
                              <Sun
                                className="h-3 w-3 stroke-[1.75]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Sprout
                                className="h-3 w-3 stroke-[1.75]"
                                aria-hidden="true"
                              />
                            )}
                            {isSolo
                              ? "Solo Win"
                              : isAlly
                                ? "Ally Mode"
                                : "Healer Mode"}
                          </Badge>
                        </header>

                        <h2 className="font-serif text-[20px] font-semibold leading-7 text-charcoal">
                          {linkedCard?.public_headline ??
                            "Shared challenge won"}
                        </h2>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-muted">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-warm-stone bg-card-surface px-2.5 py-1 font-medium tabular-nums text-sage-deep">
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-sage stroke-[1.75]"
                              aria-hidden="true"
                            />
                            {completedSteps}{" "}
                            {completedSteps === 1 ? "step" : "steps"} completed
                          </span>
                          <span className="rounded-full border border-warm-stone bg-card-surface px-2.5 py-1 font-medium tabular-nums">
                            Round {room.round_number}
                          </span>
                        </div>

                        {notes.length > 0 && (
                          <div className="flex flex-col gap-2">
                            {notes.map((entry) => (
                              <blockquote
                                key={entry.id}
                                className="flex items-start gap-2 rounded-xl border border-warm-stone bg-warm-paper/80 px-3.5 py-2.5 text-xs leading-[19px] text-charcoal"
                              >
                                <Quote
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sunrise-hover stroke-[1.75]"
                                  aria-hidden="true"
                                />
                                <span>{entry.note}</span>
                              </blockquote>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end border-t border-warm-stone/80 pt-4">
                        <Pressable>
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/rooms/${room.id}`}>
                              Revisit Room
                              <ArrowRight
                                className="h-3.5 w-3.5 stroke-[2]"
                                aria-hidden="true"
                              />
                            </Link>
                          </Button>
                        </Pressable>
                      </div>
                    </article>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          )}
        </div>
      </main>

      <DisclaimerFooter />
    </div>
  );
}
