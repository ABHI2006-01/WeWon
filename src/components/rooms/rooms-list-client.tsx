"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MessageSquareText, Sprout, Sun, Trash2 } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import type {
  ActiveRoomSummary,
  OpenBoardCard,
  PublicProfile,
} from "@/types/database";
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
import { WithdrawConfirmModal } from "@/components/board/withdraw-confirm-modal";
import { DeleteRoomModal } from "@/components/room/DeleteRoomModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface RoomsListClientProps {
  profile: PublicProfile;
  rooms: ActiveRoomSummary[];
  initialOpenCards: OpenBoardCard[];
}

export function RoomsListClient({
  profile,
  rooms: initialRooms,
  initialOpenCards,
}: RoomsListClientProps) {
  const router = useRouter();
  const [rooms, setRooms] = useState<ActiveRoomSummary[]>(initialRooms);
  const [openCards, setOpenCards] = useState<OpenBoardCard[]>(initialOpenCards);
  const [withdrawTarget, setWithdrawTarget] = useState<{
    id: string;
    headline: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    partnerAlias: string;
    headline: string;
  } | null>(null);

  const activeItemCount = rooms.length + openCards.length;

  return (
    <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
      <AppHeader
        alias={profile.alias}
        avatarSeed={profile.avatar_seed}
        winsCount={profile.wins_count}
        activeRoomCount={rooms.length}
        activeItemCount={activeItemCount}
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
                My Rooms
              </h1>
              <p className="text-sm leading-[21px] text-slate-muted">
                Private 1-on-1 conversations unlocked once a challenge is
                matched.
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-full border border-warm-stone bg-card-surface/80 px-3 py-1 text-xs font-medium tabular-nums text-slate-muted">
              Active slots: {activeItemCount}/2
            </span>
          </FadeIn>

          {/* Active Rooms */}
          {rooms.length === 0 ? (
            <FadeIn immediate delay={0.06} y={14}>
              <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-6 py-12 text-center shadow-[0_14px_36px_-20px_rgba(79,122,101,0.12)]">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-warm-stone bg-sage-tint text-sage">
                  <MessageSquareText
                    className="h-5 w-5 stroke-[1.5]"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h2 className="font-serif text-[22px] font-semibold leading-7 text-charcoal">
                    No active rooms yet
                  </h2>
                  <p className="text-sm leading-[21px] text-slate-muted">
                    Join a headline on the Open Board—or post your own—to open a
                    quiet 1-on-1 room.
                  </p>
                </div>
                <Pressable className="pt-1">
                  <Button asChild>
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
              {rooms.map((room) => {
                const isAlly = room.mode === "ally";
                return (
                  <StaggerItem key={room.id}>
                    <article className="wewon-card-hover flex h-full flex-col justify-between gap-5 rounded-2xl border border-warm-stone bg-card-surface p-6">
                      <div className="flex flex-col gap-4">
                        <header className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <AnonymousAvatar
                              seed={room.partner_avatar_seed}
                              alias={room.partner_alias}
                              size={40}
                            />
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-semibold text-charcoal">
                                {room.partner_alias}
                              </span>
                              <time
                                dateTime={room.last_activity_at}
                                suppressHydrationWarning
                                className="text-xs tabular-nums text-slate-muted"
                              >
                                Active {formatRelativeTime(room.last_activity_at)}
                              </time>
                            </div>
                          </div>

                          <Badge
                            variant={isAlly ? "ally" : "healer"}
                            className="shrink-0"
                          >
                            {isAlly ? (
                              <Sun
                                className="h-3.5 w-3.5 stroke-[1.75]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Sprout
                                className="h-3.5 w-3.5 stroke-[1.75]"
                                aria-hidden="true"
                              />
                            )}
                            {isAlly ? "Ally Mode" : "Healer Mode"}
                          </Badge>
                        </header>

                        <h2 className="text-pretty font-serif text-[20px] font-semibold leading-7 text-charcoal">
                          {room.headline}
                        </h2>

                        {room.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {room.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-warm-stone bg-surface-container px-2.5 py-0.5 text-[11px] font-medium text-slate-muted"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-warm-stone/80 pt-4">
                        <Pressable>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setDeleteTarget({
                                id: room.id,
                                partnerAlias: room.partner_alias,
                                headline: room.headline,
                              })
                            }
                            className="text-terracotta hover:bg-terracotta-tint hover:text-terracotta-deep"
                          >
                            <Trash2
                              className="h-3.5 w-3.5 stroke-[1.75]"
                              aria-hidden="true"
                            />
                            Delete
                          </Button>
                        </Pressable>
                        <Pressable>
                          <Button asChild size="sm">
                            <Link href={`/rooms/${room.id}`}>
                              Open Room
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

          {/* Open Cards waiting for a match */}
          <AnimatePresence>
            {openCards.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex flex-col gap-4 border-t border-warm-stone pt-8"
              >
                <div className="flex flex-col gap-1">
                  <h2 className="font-serif text-[22px] font-semibold leading-7 text-charcoal">
                    Your Open Cards ({openCards.length})
                  </h2>
                  <p className="text-xs text-slate-muted">
                    These headlines are waiting on the Open Board. Withdraw one
                    anytime to free up an active slot.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {openCards.map((card) => (
                    <div
                      key={card.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-warm-stone bg-card-surface p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium leading-[21px] text-charcoal">
                          {card.public_headline}
                        </p>
                        <Badge
                          variant={card.mode === "ally" ? "ally" : "healer"}
                          className="shrink-0"
                        >
                          {card.mode === "ally" ? "Ally" : "Healer"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <time
                          dateTime={card.created_at}
                          suppressHydrationWarning
                          className="text-xs tabular-nums text-slate-muted"
                        >
                          Posted {formatRelativeTime(card.created_at)}
                        </time>
                        <Pressable>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setWithdrawTarget({
                                id: card.id,
                                headline: card.public_headline,
                              })
                            }
                            className="text-terracotta hover:bg-terracotta-tint hover:text-terracotta-deep"
                          >
                            Withdraw
                          </Button>
                        </Pressable>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>

      <DisclaimerFooter />

      <WithdrawConfirmModal
        card={withdrawTarget}
        onClose={() => setWithdrawTarget(null)}
        onWithdrawn={(cardId) =>
          setOpenCards((prev) => prev.filter((item) => item.id !== cardId))
        }
      />

      <DeleteRoomModal
        room={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(roomId) => {
          setRooms((prev) => prev.filter((item) => item.id !== roomId));
          router.refresh();
        }}
      />
    </div>
  );
}
