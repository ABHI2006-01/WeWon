"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake, Loader2, PhoneCall, ShieldCheck } from "lucide-react";
import { acceptCommunityPledge } from "@/app/board/actions";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface CommunityPledgeModalProps {
  alias: string;
  initialAccepted: boolean;
}

export function CommunityPledgeModal({
  alias,
  initialAccepted,
}: CommunityPledgeModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(!initialAccepted);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAccept() {
    if (!checked || isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await acceptCommunityPledge();
      if (!result.success) {
        setError(result.error ?? "Could not save your pledge. Please try again.");
        return;
      }

      setOpen(false);
      router.refresh();
    });
  }

  return (
    <AnimatedModal
      open={open}
      nonDismissible
      badge={
        <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-warm-stone bg-sage-tint px-3 py-1 text-xs font-semibold text-sage-deep">
          <ShieldCheck className="h-3.5 w-3.5 stroke-[1.5] text-sage" />
          Community Pledge
        </div>
      }
      title={`Welcome, ${alias}`}
      description="Before stepping into WeWon, please take a quiet moment to read and accept how we care for one another here."
      footer={
        <Pressable className="w-full">
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!checked || isPending}
            onClick={handleAccept}
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            I accept &amp; enter WeWon
          </Button>
        </Pressable>
      }
    >
      <ul className="flex flex-col gap-3 rounded-xl border border-warm-stone bg-warm-paper p-4 text-sm leading-[21px] text-charcoal">
        <li className="flex items-start gap-2.5">
          <HeartHandshake
            className="mt-0.5 h-4 w-4 shrink-0 text-sage stroke-[1.5]"
            aria-hidden="true"
          />
          <span>
            <strong>Peer support, not clinical therapy.</strong> WeWon is a
            peer-to-peer community for practical encouragement—never a substitute
            for professional medical or mental health care.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-sage stroke-[1.5]"
            aria-hidden="true"
          />
          <span>
            <strong>Protect everyone&apos;s anonymity.</strong> Never ask for or
            share real names, phone numbers, addresses, emails, or social
            handles.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <PhoneCall
            className="mt-0.5 h-4 w-4 shrink-0 text-sunrise-hover stroke-[1.5]"
            aria-hidden="true"
          />
          <span className="text-slate-muted">
            In immediate distress? Reach free, confidential help:{" "}
            <span className="font-semibold text-charcoal">
              Tele-MANAS 14416
            </span>{" "}
            /{" "}
            <span className="font-semibold text-charcoal">
              KIRAN 1800-599-0019
            </span>{" "}
            (India), <span className="font-semibold text-charcoal">988</span>{" "}
            (US/Canada), or{" "}
            <a
              href="https://findahelpline.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-sage underline-offset-4 hover:underline"
            >
              findahelpline.com
            </a>
            .
          </span>
        </li>
      </ul>

      <div className="flex items-start gap-3">
        <Checkbox
          id="pledge-checkbox"
          checked={checked}
          onCheckedChange={(value) => setChecked(value === true)}
          disabled={isPending}
          className="mt-0.5"
        />
        <Label
          htmlFor="pledge-checkbox"
          className="cursor-pointer text-sm font-normal leading-[21px] text-charcoal"
        >
          I understand that WeWon is peer support (not professional therapy),
          and I agree to show up with kindness, respect, and anonymity.
        </Label>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-3.5 py-2.5 text-sm text-terracotta-deep"
        >
          {error}
        </div>
      )}
    </AnimatedModal>
  );
}
