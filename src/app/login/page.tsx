import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Log In",
};
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/utils";
import { WeWonLogo } from "@/components/wewon-logo";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { AmbientBackdrop } from "@/components/ambient-backdrop";
import { FadeIn } from "@/components/motion";
import { AuthForm } from "@/components/auth/auth-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/board");

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect(nextPath);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-warm-paper">
      <header className="sticky top-0 z-40 w-full border-b border-warm-stone/80 bg-warm-paper/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <WeWonLogo href="/" />
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-12">
        <AmbientBackdrop variant="auth" />

        <FadeIn immediate y={16} className="relative z-10 w-full max-w-md">
          <Card className="w-full shadow-[0_16px_40px_-20px_rgba(79,122,101,0.18)]">
            <CardHeader className="pb-5 text-center">
              <CardTitle className="font-serif text-[28px] leading-[34px]">
                Welcome back
              </CardTitle>
              <CardDescription>
                Log in to return to your private anonymous workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthForm
                mode="login"
                nextPath={nextPath}
                callbackError={params.error === "callback_failed"}
              />
            </CardContent>
          </Card>
        </FadeIn>
      </main>

      <DisclaimerFooter />
    </div>
  );
}
