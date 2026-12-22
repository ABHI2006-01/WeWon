"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Flag,
  MoreHorizontal,
  ShieldAlert,
  Sprout,
  Sun,
  Trash2,
} from "lucide-react";
import { calmSpring, snappySpring } from "@/lib/motion";
import type { CollaborationMode } from "@/types/database";
import { AnonymousAvatar } from "@/components/anonymous-avatar";
import { CrisisHelpModal } from "@/components/safety/CrisisHelpModal";
import { ReportRoomModal } from "@/components/room/ReportRoomModal";
import { DeleteRoomModal } from "@/components/room/DeleteRoomModal";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface RoomHeaderProps {
  roomId: string;
  partnerAlias: string;
  partnerAvatarSeed: string;
  mode: CollaborationMode;
  roundNumber: number;
  completedCount: number;
  totalCount: number;
  progressPercent: number;
}

export function RoomHeader({
  roomId,
  partnerAlias,
  partnerAvatarSeed,
  mode,
  roundNumber,
  completedCount,
  totalCount,
  progressPercent,
}: RoomHeaderProps) {
  const router = useRouter();
  const [crisisOpen, setCrisisOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const isAlly = mode === "ally";
  const isComplete = totalCount > 0 && completedCount === totalCount;

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-warm-stone/80 bg-warm-paper/85 backdrop-blur-md">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 sm:px-6 lg:grid-cols-12 lg:gap-4">
          {/* Left: Back + Partner Pill + Mode Badge */}
          <div className="flex min-w-0 items-center gap-2.5 lg:col-span-4">
            <Link
              href="/board"
              aria-label="Back to Open Board"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-warm-stone bg-card-surface text-slate-muted transition-all duration-150 hover:border-sage/30 hover:bg-sage-tint/50 hover:text-charcoal active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            >
              <ArrowLeft className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
            </Link>

            <AnonymousAvatar
              seed={partnerAvatarSeed}
              alias={partnerAlias}
              size={34}
            />

            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-charcoal">
                {partnerAlias}
              </span>
              <div className="flex items-center gap-1.5">
                <Badge
                  variant={isAlly ? "ally" : "healer"}
                  className="px-2 py-0 text-[10px] leading-4"
                >
                  {isAlly ? (
                    <Sun className="h-2.5 w-2.5 stroke-[2]" aria-hidden="true" />
                  ) : (
                    <Sprout
                      className="h-2.5 w-2.5 stroke-[2]"
                      aria-hidden="true"
                    />
                  )}
                  {isAlly ? "Ally Mode" : "Healer Mode"}
                </Badge>
                {roundNumber > 1 && (
                  <span className="text-[10px] font-semibold tabular-nums text-slate-muted">
                    Round {roundNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center: Spring Progress Bar + Odometer Step Counter */}
          <div className="order-3 col-span-2 flex flex-col gap-1.5 lg:order-2 lg:col-span-5 lg:px-4">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <div className="flex items-center gap-1 text-slate-muted">
                <span className="relative inline-flex h-4 min-w-[1ch] items-center overflow-hidden tabular-nums text-charcoal">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={completedCount}
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -10, opacity: 0 }}
                      transition={snappySpring}
                    >
                      {completedCount}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="tabular-nums">
                  of {totalCount} shared {totalCount === 1 ? "step" : "steps"}{" "}
                  completed
                </span>
              </div>

              <span className="relative inline-flex h-4 min-w-[3.2ch] items-center justify-end overflow-hidden tabular-nums">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={progressPercent}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={snappySpring}
                    className={cn(
                      isComplete ? "text-sunrise-deep" : "text-sage-deep"
                    )}
                  >
                    {progressPercent}%
                  </motion.span>
                </AnimatePresence>
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Shared action plan progress"
              className={cn(
                "relative h-2.5 w-full overflow-hidden rounded-full border transition-colors duration-300",
                isComplete
                  ? "border-sunrise/60 bg-sunrise-tint"
                  : "border-warm-stone bg-surface-container"
              )}
            >
              <motion.div
                initial={false}
                animate={{
                  width: `${progressPercent}%`,
                  opacity: isComplete ? 0 : 1,
                }}
                transition={{ width: calmSpring, opacity: { duration: 0.35 } }}
                className="absolute inset-y-0 left-0 rounded-full bg-sage"
              />
              <motion.div
                initial={false}
                animate={{
                  width: `${progressPercent}%`,
                  opacity: isComplete ? 1 : 0,
                }}
                transition={{ width: calmSpring, opacity: { duration: 0.35 } }}
                className="absolute inset-y-0 left-0 overflow-hidden rounded-full bg-sunrise"
              >
                {isComplete && (
                  <motion.div
                    key={`sheen-${roundNumber}`}
                    initial={{ x: "-100%" }}
                    animate={{ x: "220%" }}
                    transition={{
                      duration: 0.85,
                      ease: [0.22, 1, 0.36, 1],
                      delay: 0.12,
                    }}
                    className="h-full w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                  />
                )}
              </motion.div>
            </div>
          </div>

          {/* Right: Crisis Help Shield Button + Safety Menu */}
          <div className="order-2 flex items-center justify-end gap-2 lg:order-3 lg:col-span-3">
            <button
              type="button"
              onClick={() => setCrisisOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-warm-stone bg-card-surface px-3 text-xs font-semibold text-slate-muted transition-all duration-150 hover:border-terracotta/35 hover:bg-terracotta-tint/60 hover:text-terracotta-deep active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
              <span className="hidden sm:inline">Crisis Help</span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Room safety options"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-warm-stone bg-card-surface text-slate-muted transition-all duration-150 hover:border-sage/30 hover:bg-sage-tint/40 hover:text-charcoal active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer"
                >
                  <MoreHorizontal
                    className="h-4 w-4 stroke-[1.75]"
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    setCrisisOpen(true);
                  }}
                >
                  <ShieldAlert className="h-4 w-4 text-slate-muted stroke-[1.5]" aria-hidden="true" />
                  Crisis helplines
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-terracotta focus:bg-terracotta-tint focus:text-terracotta-deep"
                  onSelect={(event) => {
                    event.preventDefault();
                    setReportOpen(true);
                  }}
                >
                  <Flag className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  Report &amp; Close Room
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-terracotta focus:bg-terracotta-tint focus:text-terracotta-deep"
                  onSelect={(event) => {
                    event.preventDefault();
                    setDeleteOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  Delete Room
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <CrisisHelpModal open={crisisOpen} onOpenChange={setCrisisOpen} />
      <ReportRoomModal
        open={reportOpen}
        onOpenChange={setReportOpen}
        roomId={roomId}
        partnerAlias={partnerAlias}
      />
      <DeleteRoomModal
        room={deleteOpen ? { id: roomId, partnerAlias } : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => {
          router.push("/rooms");
          router.refresh();
        }}
      />
    </>
  );
}
