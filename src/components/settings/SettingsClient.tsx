"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { updateEmailNotifications } from "@/app/settings/actions";
import type { PublicProfile } from "@/types/database";
import { AppHeader } from "@/components/app-header";
import { AnonymousAvatar } from "@/components/anonymous-avatar";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { AmbientBackdrop } from "@/components/ambient-backdrop";
import { AnimatedModal, FadeIn, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SettingsClientProps {
  profile: PublicProfile;
  activeRoomCount: number;
  activeItemCount: number;
}

export function SettingsClient({
  profile,
  activeRoomCount,
  activeItemCount,
}: SettingsClientProps) {
  const router = useRouter();
  const [emailEnabled, setEmailEnabled] = useState(
    profile.email_notifications_enabled
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [prefError, setPrefError] = useState<string | null>(null);
  const [isSavingPref, startSavePref] = useTransition();

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleToggleNotifications() {
    if (isSavingPref) return;
    const nextValue = !emailEnabled;
    setPrefError(null);
    setStatusMessage(null);
    setEmailEnabled(nextValue);

    startSavePref(async () => {
      const result = await updateEmailNotifications(nextValue);
      if (!result.success) {
        setEmailEnabled(!nextValue);
        setPrefError(result.error ?? "Could not update preference.");
        return;
      }
      setStatusMessage(
        nextValue
          ? "Email notifications turned on."
          : "Email notifications paused."
      );
    });
  }

  async function handleConfirmDelete() {
    if (isDeleting) return;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const response = await fetch("/api/account", { method: "DELETE" });
      const payload = (await response.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.success) {
        setDeleteError(
          payload.error ?? "Could not delete your account right now."
        );
        return;
      }

      setDeleteDialogOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError("Network error while deleting your account.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
      <AppHeader
        alias={profile.alias}
        avatarSeed={profile.avatar_seed}
        winsCount={profile.wins_count}
        activeRoomCount={activeRoomCount}
        activeItemCount={activeItemCount}
      />

      <main className="relative flex-1 overflow-hidden">
        <AmbientBackdrop variant="subtle" />

        <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-9">
          <FadeIn immediate y={10} className="flex flex-col gap-1">
            <h1 className="font-serif text-[30px] font-semibold leading-[36px] tracking-[-0.25px] text-charcoal">
              Settings
            </h1>
            <p className="text-sm leading-[21px] text-slate-muted">
              Manage your anonymous account and gentle notification preferences.
            </p>
          </FadeIn>

          {/* Identity Summary */}
          <FadeIn immediate delay={0.04} y={12}>
            <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div className="flex items-center gap-3.5">
                <AnonymousAvatar
                  seed={profile.avatar_seed}
                  alias={profile.alias}
                  size={48}
                />
                <div className="flex flex-col">
                  <span className="font-serif text-[20px] font-semibold leading-6 text-charcoal">
                    {profile.alias}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-muted">
                    <ShieldCheck className="h-3.5 w-3.5 text-sage stroke-[1.75]" />
                    Email is strictly hidden from all peers
                  </span>
                </div>
              </div>
            </Card>
          </FadeIn>

          {/* Email Notifications Toggle */}
          <FadeIn immediate delay={0.08} y={12}>
            <Card className="flex flex-col gap-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-warm-stone bg-sage-tint text-sage">
                    <Bell className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h2 className="font-serif text-[20px] font-semibold leading-6 text-charcoal">
                      Email Notifications
                    </h2>
                    <p className="max-w-md text-xs leading-[19px] text-slate-muted">
                      Receive lightweight alerts when someone joins your card,
                      sends a message (max 1/hour per room), or sends a gentle
                      nudge. Emails never contain private details or chat text.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={emailEnabled}
                  aria-label="Toggle email notifications"
                  disabled={isSavingPref}
                  onClick={handleToggleNotifications}
                  className={cn(
                    "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer disabled:opacity-60",
                    emailEnabled
                      ? "border-sage bg-sage"
                      : "border-warm-stone bg-surface-container"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200",
                      emailEnabled ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              {statusMessage && (
                <p role="status" className="text-xs font-medium text-sage-deep">
                  {statusMessage}
                </p>
              )}
              {prefError && (
                <p role="alert" className="text-xs text-terracotta-deep">
                  {prefError}
                </p>
              )}
            </Card>
          </FadeIn>

          {/* Danger Zone: One-Click Delete Account */}
          <FadeIn immediate delay={0.12} y={12}>
            <Card className="flex flex-col justify-between gap-4 border-terracotta/25 p-6 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <h2 className="font-serif text-[20px] font-semibold leading-6 text-charcoal">
                  Delete Account
                </h2>
                <p className="max-w-md text-xs leading-[19px] text-slate-muted">
                  Permanently removes your email from authentication and deletes
                  your profile. Historical partner rooms display{" "}
                  <span className="font-semibold text-charcoal">
                    DeletedUser
                  </span>
                  .
                </p>
              </div>

              <Pressable className="shrink-0">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteDialogOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                  Delete Account
                </Button>
              </Pressable>
            </Card>
          </FadeIn>
        </div>
      </main>

      <DisclaimerFooter />

      <AnimatedModal
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!isDeleting) {
            setDeleteDialogOpen(open);
            setDeleteError(null);
          }
        }}
        title="Delete your account?"
        description={`This permanently removes your email from authentication and anonymizes your past room history as DeletedUser. This action cannot be undone.`}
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
                Yes, Delete Account
              </Button>
            </Pressable>
          </>
        }
      >
        {deleteError && (
          <p
            role="alert"
            className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-3.5 py-2.5 text-xs text-terracotta-deep"
          >
            {deleteError}
          </p>
        )}
      </AnimatedModal>
    </div>
  );
}
