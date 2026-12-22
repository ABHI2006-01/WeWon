"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Lock,
  Plus,
  Sprout,
  Sun,
  X,
} from "lucide-react";
import { CHALLENGE_TAGS } from "@/lib/constants";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { OpenBoardCard, PublicProfile } from "@/types/database";
import { AppHeader } from "@/components/app-header";
import { CommunityPledgeModal } from "@/components/community-pledge-modal";
import { AnonymousAvatar } from "@/components/anonymous-avatar";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { AmbientBackdrop } from "@/components/ambient-backdrop";
import {
  FadeIn,
  Pressable,
  SlidingTabs,
  type SlidingTabOption,
} from "@/components/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PostChallengeModal } from "@/components/board/post-challenge-modal";
import { JoinConfirmModal } from "@/components/board/join-confirm-modal";
import { WithdrawConfirmModal } from "@/components/board/withdraw-confirm-modal";

type ModeFilter = "all" | "healer" | "ally";

const MODE_FILTER_OPTIONS: SlidingTabOption<ModeFilter>[] = [
  { value: "all", label: "All Modes" },
  {
    value: "healer",
    label: "Seeking Healer",
    activeClassName: "text-sage-deep",
    pillClassName: "border-sage/30 bg-sage-tint",
  },
  {
    value: "ally",
    label: "Seeking Ally",
    activeClassName: "text-sunrise-deep",
    pillClassName: "border-sunrise/30 bg-sunrise-tint",
  },
];

interface OpenBoardClientProps {
  profile: PublicProfile;
  initialCards: OpenBoardCard[];
  initialActiveRoomCount: number;
  initialOpenCardCount: number;
}

export function OpenBoardClient({
  profile,
  initialCards,
  initialActiveRoomCount,
  initialOpenCardCount,
}: OpenBoardClientProps) {
  const router = useRouter();
  const [cards, setCards] = useState<OpenBoardCard[]>(initialCards);
  const [openCardCount, setOpenCardCount] = useState(initialOpenCardCount);
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [joinTarget, setJoinTarget] = useState<OpenBoardCard | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<{
    id: string;
    headline: string;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activeItemCount = initialActiveRoomCount + openCardCount;

  const filteredCards = useMemo(() => {
    return cards.filter((card) => {
      if (modeFilter !== "all" && card.mode !== modeFilter) return false;
      if (tagFilter !== "all" && !card.tags.includes(tagFilter)) return false;
      return true;
    });
  }, [cards, modeFilter, tagFilter]);

  function handleCardCreated(newCard: OpenBoardCard) {
    setCards((prev) => [newCard, ...prev]);
    setOpenCardCount((prev) => prev + 1);
    setModeFilter("all");
    setTagFilter("all");
    setNotice("Your challenge headline is now live on the Open Board.");
  }

  function handleCardWithdrawn(cardId: string) {
    setCards((prev) => prev.filter((card) => card.id !== cardId));
    setOpenCardCount((prev) => Math.max(0, prev - 1));
    setNotice("Card withdrawn. You freed up an active slot.");
  }

  function handleCardUnavailable(cardId: string, message: string) {
    setCards((prev) => prev.filter((card) => card.id !== cardId));
    setNotice(message);
    router.refresh();
  }

  const hasFilters = modeFilter !== "all" || tagFilter !== "all";

  return (
    <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
      <AppHeader
        alias={profile.alias}
        avatarSeed={profile.avatar_seed}
        winsCount={profile.wins_count}
        activeRoomCount={initialActiveRoomCount}
        activeItemCount={activeItemCount}
        onPostClick={() => {
          setNotice(null);
          setPostModalOpen(true);
        }}
      />

      <CommunityPledgeModal
        alias={profile.alias}
        initialAccepted={profile.pledge_accepted}
      />

      <main className="relative flex-1 overflow-hidden">
        <AmbientBackdrop variant="subtle" />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-7 px-6 py-9">
          {/* Page Header */}
          <FadeIn
            immediate
            y={10}
            className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
          >
            <div className="flex flex-col gap-1">
              <h1 className="font-serif text-[30px] font-semibold leading-[36px] tracking-[-0.25px] text-charcoal">
                Open Board
              </h1>
              <p className="max-w-2xl text-sm leading-[21px] text-slate-muted">
                Only short headlines appear here. Join a card to lock it and
                unlock full private details inside a 1-on-1 room.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-warm-stone bg-card-surface/80 px-3 py-1 text-xs font-medium text-slate-muted tabular-nums">
              <Lock className="h-3.5 w-3.5 text-sage stroke-[1.5]" aria-hidden="true" />
              Active slots: {activeItemCount}/2
            </span>
          </FadeIn>

          {/* Calm feedback banner */}
          <AnimatePresence>
            {notice && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-between gap-3 rounded-xl border border-sage/25 bg-sage-tint px-4 py-3 text-sm text-sage-deep"
              >
                <span className="inline-flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-sage stroke-[1.75]" aria-hidden="true" />
                  {notice}
                </span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss notice"
                  className="rounded-full p-1 text-sage-deep/70 transition-colors hover:bg-sage/10 hover:text-sage-deep cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated Filter Bar */}
          <FadeIn
            immediate
            delay={0.05}
            y={12}
            className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
          >
            <SlidingTabs
              options={MODE_FILTER_OPTIONS}
              value={modeFilter}
              onChange={setModeFilter}
              layoutId="boardModePill"
              ariaLabel="Filter challenges by mode"
              className="self-start shrink-0"
            />

            <div
              role="group"
              aria-label="Filter challenges by topic"
              className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0"
            >
              {(["all", ...CHALLENGE_TAGS] as const).map((tag) => {
                const isSelected = tagFilter === tag;
                const label = tag === "all" ? "All" : tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTagFilter(tag)}
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer",
                      isSelected
                        ? "border-sage bg-sage-tint text-sage-deep"
                        : "border-warm-stone bg-card-surface text-charcoal hover:border-sage/35 hover:bg-sage-tint/40"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </FadeIn>

          {/* Challenge Card Grid */}
          {filteredCards.length === 0 ? (
            <FadeIn immediate delay={0.08} y={14}>
              <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-6 py-12 text-center shadow-[0_14px_36px_-20px_rgba(79,122,101,0.12)]">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-warm-stone bg-sage-tint text-sage">
                  <Sprout className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h2 className="font-serif text-[22px] font-semibold leading-7 text-charcoal">
                    {hasFilters
                      ? "No challenges match these filters"
                      : "The Open Board is quiet right now"}
                  </h2>
                  <p className="text-sm leading-[21px] text-slate-muted">
                    {hasFilters
                      ? "Try clearing your mode or topic filter to see other open headlines."
                      : "Be the first to share a short, anonymous headline and invite a Healer or Ally."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  {hasFilters && (
                    <Pressable>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setModeFilter("all");
                          setTagFilter("all");
                        }}
                      >
                        Clear filters
                      </Button>
                    </Pressable>
                  )}
                  <Pressable>
                    <Button
                      type="button"
                      onClick={() => setPostModalOpen(true)}
                    >
                      <Plus className="h-4 w-4 stroke-[2]" aria-hidden="true" />
                      Post a Challenge
                    </Button>
                  </Pressable>
                </div>
              </Card>
            </FadeIn>
          ) : (
            <motion.section
              layout
              aria-label="Open challenges"
              className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              <AnimatePresence mode="popLayout">
                {filteredCards.map((card, index) => {
                  const isOwn = card.author_id === profile.id;
                  const isAlly = card.mode === "ally";
                  return (
                    <motion.article
                      layout
                      key={card.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: -6 }}
                      transition={{
                        opacity: {
                          duration: 0.24,
                          delay: Math.min(index * 0.06, 0.3),
                        },
                        y: {
                          type: "spring",
                          stiffness: 280,
                          damping: 26,
                          delay: Math.min(index * 0.06, 0.3),
                        },
                        layout: { type: "spring", stiffness: 320, damping: 30 },
                      }}
                      className="wewon-card-hover flex h-full flex-col justify-between gap-6 rounded-2xl border border-warm-stone bg-card-surface p-6"
                    >
                      <div className="flex flex-col gap-4">
                        <header className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <AnonymousAvatar
                              seed={card.author_avatar_seed}
                              alias={card.author_alias}
                              size={36}
                            />
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-xs font-semibold text-charcoal">
                                {card.author_alias}
                              </span>
                              <time
                                dateTime={card.created_at}
                                suppressHydrationWarning
                                className="text-[11px] font-medium tabular-nums text-slate-muted"
                              >
                                {formatRelativeTime(card.created_at)}
                              </time>
                            </div>
                          </div>

                          <Badge
                            variant={isAlly ? "ally" : "healer"}
                            className="shrink-0 px-2.5 py-0.5 text-[11px]"
                          >
                            {isAlly ? (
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
                            {isAlly ? "Seeking Ally" : "Seeking Healer"}
                          </Badge>
                        </header>

                        <h2 className="line-clamp-3 text-pretty font-sans text-[16px] font-medium leading-6 text-charcoal">
                          {card.public_headline}
                        </h2>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {card.tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center rounded-full border border-warm-stone bg-surface-container px-2.5 py-0.5 text-[11px] font-medium text-slate-muted"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <footer className="pt-1">
                        {isOwn ? (
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="neutral">Your Open Card</Badge>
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
                        ) : (
                          <Pressable className="w-full">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setJoinTarget(card)}
                              className="w-full hover:border-sage hover:bg-sage hover:text-white"
                            >
                              Join &amp; Solve Together
                            </Button>
                          </Pressable>
                        )}
                      </footer>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </motion.section>
          )}
        </div>
      </main>

      <DisclaimerFooter />

      <PostChallengeModal
        open={postModalOpen}
        onOpenChange={setPostModalOpen}
        activeItemCount={activeItemCount}
        onCreated={handleCardCreated}
      />

      <JoinConfirmModal
        card={joinTarget}
        activeItemCount={activeItemCount}
        onClose={() => setJoinTarget(null)}
        onCardUnavailable={handleCardUnavailable}
      />

      <WithdrawConfirmModal
        card={withdrawTarget}
        onClose={() => setWithdrawTarget(null)}
        onWithdrawn={handleCardWithdrawn}
      />
    </div>
  );
}
