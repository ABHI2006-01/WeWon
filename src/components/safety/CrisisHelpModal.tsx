"use client";

import { ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import { CRISIS_HELPLINES } from "@/lib/safety";
import { AnimatedModal, Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";

interface CrisisHelpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CrisisHelpModal({ open, onOpenChange }: CrisisHelpModalProps) {
  return (
    <AnimatedModal
      open={open}
      onOpenChange={onOpenChange}
      badge={
        <span className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-terracotta/25 bg-terracotta-tint px-3 py-1 text-xs font-semibold text-terracotta-deep">
          <ShieldAlert className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
          24/7 Crisis Support
        </span>
      }
      title="You don't have to face a crisis alone"
      description="WeWon is a peer-to-peer support community, not clinical therapy or emergency care. If you or someone you know is in immediate danger or distress, please contact one of these free, confidential lines."
      footer={
        <Pressable>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </Pressable>
      }
    >
      <ul className="flex flex-col gap-2.5">
        {CRISIS_HELPLINES.map((line) => {
          const isWeb = line.href.startsWith("http");
          return (
            <li key={`${line.region}-${line.label}`}>
              <a
                href={line.href}
                target={isWeb ? "_blank" : undefined}
                rel={isWeb ? "noopener noreferrer" : undefined}
                className="flex items-start justify-between gap-3 rounded-xl border border-warm-stone bg-warm-paper/80 p-3.5 transition-colors hover:border-terracotta/35 hover:bg-terracotta-tint/40"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold text-charcoal">
                    {line.region} — {line.label}
                  </span>
                  <span className="text-[11px] leading-[17px] text-slate-muted">
                    {line.note}
                  </span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-terracotta-tint px-3 py-1 text-xs font-semibold tabular-nums text-terracotta-deep">
                  {isWeb ? (
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {line.contact}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </AnimatedModal>
  );
}
