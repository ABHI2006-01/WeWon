"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Loader2,
  LockOpen,
  Plus,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { gentleEase, snappySpring } from "@/lib/motion";
import { detectCrisisKeywords } from "@/lib/safety";
import { cn } from "@/lib/utils";
import type { MessageRecord } from "@/types/database";
import { AnonymousAvatar } from "@/components/anonymous-avatar";
import { CrisisSupportBanner } from "@/components/safety/CrisisSupportBanner";
import { Button } from "@/components/ui/button";

interface ChatPaneProps {
  currentUserId: string;
  partnerAlias: string;
  partnerAvatarSeed: string;
  headline: string;
  privateDetails: string;
  tags: string[];
  messages: MessageRecord[];
  canSuggestStep: boolean;
  suggestTargetLabel: string;
  roomActive: boolean;
  onSendMessage: (content: string) => Promise<{ error?: string }>;
  onSuggestStep: (title: string) => Promise<{ error?: string }>;
}

function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function ChatPane({
  currentUserId,
  partnerAlias,
  partnerAvatarSeed,
  headline,
  privateDetails,
  tags,
  messages,
  canSuggestStep,
  suggestTargetLabel,
  roomActive,
  onSendMessage,
  onSuggestStep,
}: ChatPaneProps) {
  const [contextOpen, setContextOpen] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [recentCrisisFlag, setRecentCrisisFlag] = useState(false);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestDraft, setSuggestDraft] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(messages.length);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  async function handleSubmitMessage(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending || !roomActive) return;

    setChatError(null);
    if (detectCrisisKeywords(content)) {
      setRecentCrisisFlag(true);
    }
    setDraft("");
    setSending(true);

    const result = await onSendMessage(content);
    setSending(false);

    if (result.error) {
      setChatError(result.error);
      setDraft(content);
    }
  }

  async function handleSubmitSuggestion(event: React.FormEvent) {
    event.preventDefault();
    const title = suggestDraft.trim();
    if (!title || suggesting || !roomActive) return;

    setSuggestError(null);
    setSuggesting(true);

    const result = await onSuggestStep(title);
    setSuggesting(false);

    if (result.error) {
      setSuggestError(result.error);
      return;
    }

    setSuggestDraft("");
    setSuggestOpen(false);
  }

  return (
    <section
      aria-label="Asynchronous peer chat"
      className="flex min-h-0 flex-1 flex-col bg-card-surface lg:border-r lg:border-warm-stone"
    >
      {/* Collapsible Shared Context Card */}
      <div className="shrink-0 border-b border-warm-stone bg-warm-paper/65 px-4 py-3 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-warm-stone bg-card-surface">
          <button
            type="button"
            onClick={() => setContextOpen((prev) => !prev)}
            aria-expanded={contextOpen}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-container/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage cursor-pointer"
          >
            <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-sage-deep">
              <LockOpen
                className="h-3.5 w-3.5 shrink-0 text-sage stroke-[1.75]"
                aria-hidden="true"
              />
              <span className="truncate">Shared Context</span>
            </span>
            <motion.span
              animate={{ rotate: contextOpen ? 180 : 0 }}
              transition={{ duration: 0.25, ease: gentleEase }}
              className="shrink-0 text-slate-muted"
            >
              <ChevronDown className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {contextOpen && (
              <motion.div
                key="shared-context-body"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: gentleEase }}
                className="overflow-hidden"
              >
                <div className="flex flex-col gap-2.5 border-t border-warm-stone/70 bg-sage-tint/35 px-4 py-3.5">
                  <p className="font-serif text-[15px] font-semibold leading-[22px] text-charcoal">
                    {headline}
                  </p>
                  <p className="whitespace-pre-line text-xs leading-[19px] text-slate-muted">
                    {privateDetails}
                  </p>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-warm-stone bg-card-surface px-2.5 py-0.5 text-[10px] font-semibold text-slate-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Realtime Message Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-2 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-warm-stone bg-sage-tint text-sage">
              <Sparkles className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
            </div>
            <p className="font-serif text-[18px] font-semibold text-charcoal">
              Start gently
            </p>
            <p className="text-xs leading-[19px] text-slate-muted">
              Say hello to {partnerAlias}, share what feels heaviest right now,
              and pick one tiny step together.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {messages.map((message) => {
                const isSelf = message.sender_id === currentUserId;
                return (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={snappySpring}
                    style={{ originX: isSelf ? 1 : 0 }}
                    className={cn(
                      "flex max-w-[85%] items-end gap-2 sm:max-w-[78%]",
                      isSelf ? "self-end" : "self-start"
                    )}
                  >
                    {!isSelf && (
                      <AnonymousAvatar
                        seed={partnerAvatarSeed}
                        alias={partnerAlias}
                        size={26}
                        className="mb-1"
                      />
                    )}
                    <div
                      className={cn(
                        "flex flex-col gap-1 rounded-2xl border px-4 py-2.5 text-sm leading-[21px]",
                        isSelf
                          ? "rounded-br-md border-sage/25 bg-sage-tint text-sage-deep"
                          : "rounded-bl-md border-warm-stone bg-card-surface text-charcoal"
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                      <time
                        dateTime={message.created_at}
                        suppressHydrationWarning
                        className={cn(
                          "text-[10px] font-medium tabular-nums",
                          isSelf
                            ? "self-end text-sage-deep/70"
                            : "self-start text-slate-muted"
                        )}
                      >
                        {formatMessageTime(message.created_at)}
                      </time>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Composer + Inline + Suggest Step Drawer */}
      <div className="shrink-0 border-t border-warm-stone bg-warm-paper/75 px-4 py-3 sm:px-6">
        <AnimatePresence initial={false}>
          {suggestOpen && canSuggestStep && (
            <motion.form
              key="suggest-drawer"
              onSubmit={handleSubmitSuggestion}
              initial={{ height: 0, opacity: 0, y: 6 }}
              animate={{ height: "auto", opacity: 1, y: 0 }}
              exit={{ height: 0, opacity: 0, y: 4 }}
              transition={{ duration: 0.22, ease: gentleEase }}
              className="overflow-hidden"
            >
              <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-sunrise/40 bg-sunrise-tint p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sunrise-deep">
                    <Sparkles className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                    Suggest a micro-step for {suggestTargetLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSuggestOpen(false);
                      setSuggestError(null);
                    }}
                    aria-label="Close suggestion bar"
                    className="rounded-full p-1 text-sunrise-deep/70 hover:bg-sunrise/15 hover:text-sunrise-deep cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={suggestDraft}
                    onChange={(e) => setSuggestDraft(e.target.value)}
                    placeholder="e.g., Write one rough paragraph before lunch"
                    maxLength={160}
                    disabled={suggesting || !roomActive}
                    className="h-9 flex-1 rounded-full border border-sunrise/35 bg-card-surface px-4 text-xs text-charcoal placeholder:text-slate-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunrise"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="secondary"
                    disabled={!suggestDraft.trim() || suggesting || !roomActive}
                  >
                    {suggesting && <Loader2 className="h-3 w-3 animate-spin" />}
                    Suggest
                  </Button>
                </div>

                {suggestError && (
                  <p className="text-xs text-terracotta-deep">{suggestError}</p>
                )}
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {(recentCrisisFlag || detectCrisisKeywords(draft)) && (
            <CrisisSupportBanner
              key="chat-crisis-banner"
              compact
              className="mb-3"
            />
          )}
        </AnimatePresence>

        {chatError && (
          <p role="alert" className="mb-2 text-xs text-terracotta">
            {chatError}
          </p>
        )}

        <form
          onSubmit={handleSubmitMessage}
          className="flex items-center gap-2"
        >
          {canSuggestStep && (
            <button
              type="button"
              disabled={!roomActive}
              onClick={() => setSuggestOpen((prev) => !prev)}
              aria-expanded={suggestOpen}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunrise cursor-pointer disabled:opacity-50",
                suggestOpen
                  ? "border-sunrise bg-sunrise-tint text-sunrise-deep"
                  : "border-warm-stone bg-card-surface text-charcoal hover:border-sunrise/40 hover:bg-sunrise-tint/50"
              )}
            >
              <Plus className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
              <span className="hidden sm:inline">Suggest Step</span>
            </button>
          )}

          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              roomActive
                ? `Write to ${partnerAlias}...`
                : "Start Round 2 to keep chatting"
            }
            disabled={!roomActive}
            maxLength={2000}
            className="h-10 flex-1 rounded-full border border-warm-stone bg-card-surface px-4 text-sm text-charcoal placeholder:text-slate-muted/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:cursor-not-allowed disabled:opacity-60"
          />

          <Button
            type="submit"
            size="icon"
            disabled={!draft.trim() || sending || !roomActive}
            aria-label="Send message"
            className="h-10 w-10 shrink-0"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <SendHorizontal className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
            )}
          </Button>
        </form>
      </div>
    </section>
  );
}
