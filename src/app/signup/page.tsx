import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Start Anonymously",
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

interface SignupPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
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
                Start anonymously
              </CardTitle>
              <CardDescription>
                Join a calm peer-support space with a private auto-generated
                alias.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthForm mode="signup" nextPath={nextPath} />
            </CardContent>
          </Card>
        </FadeIn>
      </main>

      <DisclaimerFooter />
    </div>
  );
}
