"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AnimatedModalProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  nonDismissible?: boolean;
  hideCloseButton?: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function AnimatedModal({
  open,
  onOpenChange,
  nonDismissible = false,
  hideCloseButton = false,
  title,
  description,
  badge,
  footer,
  children,
  className,
}: AnimatedModalProps) {
  function handleOpenChange(nextOpen: boolean) {
    if (nonDismissible && !nextOpen) return;
    onOpenChange?.(nextOpen);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay forceMount asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-[3px]"
              />
            </DialogPrimitive.Overlay>

            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
              <DialogPrimitive.Content
                forceMount
                asChild
                onEscapeKeyDown={
                  nonDismissible ? (event) => event.preventDefault() : undefined
                }
                onPointerDownOutside={
                  nonDismissible ? (event) => event.preventDefault() : undefined
                }
                onInteractOutside={
                  nonDismissible ? (event) => event.preventDefault() : undefined
                }
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  transition={{
                    type: "spring",
                    stiffness: 320,
                    damping: 28,
                    mass: 0.85,
                  }}
                  className={cn(
                    "pointer-events-auto relative grid w-full max-w-lg gap-5 rounded-2xl border border-warm-stone bg-card-surface p-6 text-charcoal shadow-[0_24px_56px_-18px_rgba(36,41,38,0.2)] sm:p-7 focus-visible:outline-none",
                    className
                  )}
                >
                  <div className="flex flex-col space-y-2 text-left">
                    {badge}
                    <DialogPrimitive.Title className="font-serif text-[22px] font-semibold leading-7 tracking-[-0.15px] text-charcoal">
                      {title}
                    </DialogPrimitive.Title>
                    {description && (
                      <DialogPrimitive.Description className="text-sm leading-[21px] text-slate-muted">
                        {description}
                      </DialogPrimitive.Description>
                    )}
                  </div>

                  {children}

                  {footer && (
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                      {footer}
                    </div>
                  )}

                  {!hideCloseButton && !nonDismissible && (
                    <DialogPrimitive.Close
                      className="absolute right-4 top-4 rounded-full p-1.5 text-slate-muted transition-colors duration-150 hover:bg-surface-container hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage cursor-pointer"
                      aria-label="Close"
                    >
                      <X className="h-4 w-4 stroke-[1.75]" />
                    </DialogPrimitive.Close>
                  )}
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
