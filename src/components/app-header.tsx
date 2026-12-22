"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronDown,
  Loader2,
  LogOut,
  Plus,
  Settings,
  Sun,
  Trash2,
} from "lucide-react";
import { signOutAction } from "@/app/board/actions";
import { WeWonLogo } from "@/components/wewon-logo";
import { AnonymousAvatar } from "@/components/anonymous-avatar";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { PostChallengeModal } from "@/components/board/post-challenge-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { OpenBoardCard } from "@/types/database";

interface AppHeaderProps {
  alias: string;
  avatarSeed: string;
  winsCount: number;
  activeRoomCount: number;
  activeItemCount: number;
  onPostClick?: () => void;
  onCardCreated?: (card: OpenBoardCard) => void;
}

export function AppHeader({
  alias,
  avatarSeed,
  winsCount,
  activeRoomCount,
  activeItemCount,
  onPostClick,
  onCardCreated,
}: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, startSignOut] = useTransition();
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const navItems = [
    {
      href: "/board",
      label: "Open Board",
      active: pathname === "/board",
      badge: null as number | null,
    },
    {
      href: "/rooms",
      label: "My Rooms",
      active: pathname === "/rooms" || pathname.startsWith("/rooms/"),
      badge: activeRoomCount,
    },
    {
      href: "/wins",
      label: "Wins Archive",
      active: pathname === "/wins",
      badge: null as number | null,
    },
  ];

  function handleOpenPost() {
    if (onPostClick) {
      onPostClick();
      return;
    }
    setPostModalOpen(true);
  }

  function handleSignOut() {
    startSignOut(async () => {
      await signOutAction();
    });
  }

  async function handleConfirmDelete() {
    if (isDeleting) return;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.success) {
        setDeleteError(
          payload.error ?? "Could not delete your account. Please try again."
        );
        return;
      }

      setDeleteDialogOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError(
        "Network error while deleting your account. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-warm-stone/80 bg-warm-paper/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
          {/* Left: Brand */}
          <WeWonLogo href="/board" />

          {/* Center: Desktop Tabs */}
          <nav
            aria-label="Workspace"
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "relative inline-flex items-center gap-2 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage rounded-sm",
                  item.active
                    ? "text-charcoal"
                    : "text-slate-muted hover:text-charcoal"
                )}
              >
                <span>{item.label}</span>
                {item.badge !== null && item.badge > 0 && (
                  <span
                    className={cn(
                      "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                      item.active
                        ? "bg-sage text-white"
                        : "bg-sage-tint text-sage-deep"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
                {item.active && (
                  <motion.span
                    layoutId="appNavTab"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-sage"
                    aria-hidden="true"
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* Right: Anonymous Pill + Post CTA */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Account menu for ${alias}`}
                  className="inline-flex items-center gap-2 rounded-full border border-warm-stone bg-card-surface/90 py-1 pl-1 pr-2.5 text-xs font-semibold text-charcoal transition-all duration-150 hover:border-sage/30 hover:bg-sage-tint/50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer sm:pr-3"
                >
                  <AnonymousAvatar seed={avatarSeed} alias={alias} size={28} />
                  <span className="hidden max-w-[128px] truncate sm:inline">
                    {alias}
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-slate-muted stroke-[1.75]"
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="shadow-[0_14px_32px_-14px_rgba(36,41,38,0.16)]"
              >
                <DropdownMenuLabel className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-charcoal">
                    {alias}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sunrise-tint px-2 py-0.5 text-[11px] font-semibold tabular-nums text-sunrise-deep">
                    <Sun className="h-3 w-3 stroke-[1.75]" aria-hidden="true" />
                    {winsCount} {winsCount === 1 ? "win" : "wins"}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings
                      className="h-4 w-4 text-slate-muted stroke-[1.5]"
                      aria-hidden="true"
                    />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isSigningOut}
                  onSelect={(event) => {
                    event.preventDefault();
                    handleSignOut();
                  }}
                >
                  {isSigningOut ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-muted" />
                  ) : (
                    <LogOut
                      className="h-4 w-4 text-slate-muted stroke-[1.5]"
                      aria-hidden="true"
                    />
                  )}
                  Log out
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-terracotta focus:bg-terracotta-tint focus:text-terracotta-deep"
                  onSelect={(event) => {
                    event.preventDefault();
                    setDeleteError(null);
                    setDeleteDialogOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  Delete account
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Pressable>
              <Button
                type="button"
                size="sm"
                onClick={handleOpenPost}
                className="h-9 px-3.5 sm:px-4 text-xs sm:text-[13px]"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
                <span className="hidden sm:inline">Post a Challenge</span>
                <span className="sm:hidden">Post</span>
              </Button>
            </Pressable>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <nav
          aria-label="Workspace mobile"
          className="flex items-center gap-5 overflow-x-auto border-t border-warm-stone/60 px-6 py-2 md:hidden"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "relative inline-flex shrink-0 items-center gap-1.5 pb-1 text-xs font-semibold transition-colors",
                item.active
                  ? "border-b-2 border-sage text-charcoal"
                  : "border-b-2 border-transparent text-slate-muted"
              )}
            >
              <span>{item.label}</span>
              {item.badge !== null && item.badge > 0 && (
                <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-sage-tint px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-sage-deep">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </header>

      {/* Fallback Post Modal when used on /rooms or /wins */}
      {!onPostClick && (
        <PostChallengeModal
          open={postModalOpen}
          onOpenChange={setPostModalOpen}
          activeItemCount={activeItemCount}
          onCreated={(card) => {
            if (onCardCreated) {
              onCardCreated(card);
            } else {
              router.push("/board");
              router.refresh();
            }
          }}
        />
      )}

      {/* Delete Account Modal */}
      <AnimatedModal
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!isDeleting) {
            setDeleteDialogOpen(open);
            setDeleteError(null);
          }
        }}
        title="Delete your account?"
        description={`This permanently removes your email from authentication and deletes your anonymous profile (${alias}). Any past room history stays anonymized as DeletedUser. This action cannot be undone.`}
        footer={
          <>
            <Pressable>
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                onClick={() => setDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
            </Pressable>
            <Pressable>
              <Button
                type="button"
                variant="destructive"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
              >
                {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Yes, delete account
              </Button>
            </Pressable>
          </>
        }
      >
        {deleteError && (
          <div
            role="alert"
            className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-4 py-3 text-sm text-terracotta-deep"
          >
            {deleteError}
          </div>
        )}
      </AnimatedModal>
    </>
  );
}
