"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MailCheck, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, signupSchema } from "@/lib/validation/auth";
import { sanitizeRedirectPath } from "@/lib/utils";
import { Pressable } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AuthFormProps {
  mode: "login" | "signup";
  nextPath?: string;
  callbackError?: boolean;
}

export function AuthForm({
  mode,
  nextPath,
  callbackError = false,
}: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(
    callbackError
      ? "That sign-in link expired or could not be verified. Please try again."
      : null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const isSignup = mode === "signup";
  const safeNext = sanitizeRedirectPath(nextPath, "/board");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const schema = isSignup ? signupSchema : loginSchema;
    const parsed = schema.safeParse({ email, password });

    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "email" && !nextErrors.email) {
          nextErrors.email = issue.message;
        }
        if (issue.path[0] === "password" && !nextErrors.password) {
          nextErrors.password = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();

      if (isSignup) {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: redirectTo,
          },
        });

        if (error) {
          setFormError(error.message);
          return;
        }

        if (data.session) {
          router.push(safeNext);
          router.refresh();
          return;
        }

        setAwaitingConfirmation(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });

        if (error) {
          if (error.message.toLowerCase().includes("invalid login credentials")) {
            setFormError("Email or password did not match. Please try again.");
          } else {
            setFormError(error.message);
          }
          return;
        }

        router.push(safeNext);
        router.refresh();
      }
    } catch (err) {
      console.error("[WeWon auth error]", err);
      const message = err instanceof Error ? err.message : "";
      if (message.includes("NEXT_PUBLIC_SUPABASE_")) {
        setFormError(
          "Supabase environment variables were not loaded. Confirm .env.local is in the project root and restart npm run dev."
        );
      } else if (
        message.toLowerCase().includes("failed to fetch") ||
        message.toLowerCase().includes("networkerror") ||
        message.toLowerCase().includes("load failed")
      ) {
        setFormError(
          "Unable to reach Supabase Auth from your browser. Check your internet connection or any adblocker/firewall blocking supabase.co."
        );
      } else {
        setFormError(
          message
            ? `Authentication error: ${message}`
            : "Unable to connect to authentication right now. Check your .env.local configuration and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {awaitingConfirmation ? (
        <motion.div
          key="confirmation"
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="flex flex-col items-center gap-4 py-2 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-warm-stone bg-sage-tint text-sage">
            <MailCheck className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-[22px] font-semibold leading-7 text-charcoal">
            Check your inbox
          </h2>
          <p className="text-pretty text-sm leading-[21px] text-slate-muted">
            We sent a confirmation link to your email address. Open it to finish
            creating your anonymous identity and enter WeWon.
          </p>
          <p className="text-xs leading-[18px] text-slate-muted">
            Your email is never shown to anyone on the platform.
          </p>
          <Pressable className="mt-2 w-full">
            <Button asChild variant="outline" className="w-full">
              <Link href="/login">Return to Log In</Link>
            </Button>
          </Pressable>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
          noValidate
        >
          {isSignup && (
            <div className="flex items-start gap-2.5 rounded-xl border border-warm-stone bg-sage-tint/70 px-3.5 py-3 text-xs leading-[18px] text-sage-deep">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-sage stroke-[1.5]"
                aria-hidden="true"
              />
              <span>
                No real names needed. Your email stays strictly private for
                login and safety—we automatically generate a unique alias and
                geometric avatar for you.
              </span>
            </div>
          )}

          {formError && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="rounded-xl border border-terracotta/25 bg-terracotta-tint px-4 py-3 text-sm leading-5 text-terracotta-deep"
            >
              {formError}
            </motion.div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.email)}
              required
            />
            {fieldErrors.email && (
              <p className="text-xs text-terracotta">{fieldErrors.email}</p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="auth-password">Password</Label>
            <Input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={
                isSignup ? "At least 8 characters" : "Enter your password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.password)}
              required
            />
            {fieldErrors.password && (
              <p className="text-xs text-terracotta">{fieldErrors.password}</p>
            )}
          </div>

          <Pressable className="mt-1 w-full">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSignup ? "Create Anonymous Account" : "Log In"}
            </Button>
          </Pressable>

          <p className="text-center text-sm text-slate-muted">
            {isSignup ? (
              <>
                Already have an account?{" "}
                <Link
                  href={
                    safeNext !== "/board"
                      ? `/login?next=${encodeURIComponent(safeNext)}`
                      : "/login"
                  }
                  className="font-semibold text-sage underline-offset-4 hover:underline"
                >
                  Log in
                </Link>
              </>
            ) : (
              <>
                New to WeWon?{" "}
                <Link
                  href={
                    safeNext !== "/board"
                      ? `/signup?next=${encodeURIComponent(safeNext)}`
                      : "/signup"
                  }
                  className="font-semibold text-sage underline-offset-4 hover:underline"
                >
                  Start anonymously
                </Link>
              </>
            )}
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
