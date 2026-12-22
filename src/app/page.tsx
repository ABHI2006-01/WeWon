import Link from "next/link";
import { ShieldCheck, Sprout, Sun } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { WeWonLogo } from "@/components/wewon-logo";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { AmbientBackdrop } from "@/components/ambient-backdrop";
import { WeWonLoopDemo } from "@/components/landing/wewon-loop-demo";
import {
  FadeIn,
  Pressable,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function LandingPage() {
  let isAuthenticated = false;

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      isAuthenticated = Boolean(user);
    } catch {
      isAuthenticated = false;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
      {/* 1. Sticky Frosted-Glass Navigation Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-warm-stone/80 bg-warm-paper/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
          <WeWonLogo href="/" />

          <nav
            aria-label="Primary"
            className="hidden items-center gap-8 md:flex"
          >
            <a
              href="#how-it-works"
              className="rounded-md text-sm text-slate-muted transition-colors duration-150 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            >
              How It Works
            </a>
            <a
              href="#two-roles"
              className="rounded-md text-sm text-slate-muted transition-colors duration-150 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            >
              Two Roles
            </a>
            <a
              href="#safety-privacy"
              className="rounded-md text-sm text-slate-muted transition-colors duration-150 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            >
              Safety &amp; Privacy
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Pressable>
                <Button asChild>
                  <Link href="/board">Go to Board</Link>
                </Button>
              </Pressable>
            ) : (
              <>
                <Pressable className="hidden sm:inline-flex">
                  <Button asChild variant="ghost">
                    <Link href="/login">Log In</Link>
                  </Button>
                </Pressable>
                <Pressable>
                  <Button asChild>
                    <Link href="/signup">Start Anonymously</Link>
                  </Button>
                </Pressable>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero Section with Ambient Radial Atmosphere */}
        <section className="relative overflow-hidden">
          <AmbientBackdrop variant="hero" />

          <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-12 text-center sm:py-16">
            <FadeIn immediate y={12}>
              <Badge
                variant="healer"
                className="bg-sage-tint/90 px-4 py-1.5 font-semibold backdrop-blur-sm"
              >
                <ShieldCheck
                  className="h-4 w-4 text-sage stroke-[1.5]"
                  aria-hidden="true"
                />
                100% Anonymous • No Time Limits • Peer Support
              </Badge>
            </FadeIn>

            <FadeIn immediate delay={0.06} y={16}>
              <div className="flex max-w-3xl flex-col items-center gap-4">
                <h1 className="text-balance font-serif text-[32px] font-semibold leading-[38px] tracking-[-0.25px] text-charcoal sm:text-[42px] sm:leading-[48px] sm:tracking-[-0.5px]">
                  You don&apos;t have to carry it alone.
                </h1>
                <p className="max-w-2xl text-pretty text-base leading-6 text-slate-muted">
                  Share what&apos;s weighing on you, pair up in a private room,
                  turn struggles into small checklist steps, and celebrate when
                  you both win.
                </p>
              </div>
            </FadeIn>

            <FadeIn immediate delay={0.12} y={16}>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Pressable>
                  <Button asChild size="lg">
                    <Link href={isAuthenticated ? "/board" : "/signup"}>
                      Share a Struggle
                    </Link>
                  </Button>
                </Pressable>
                <Pressable>
                  <Button asChild variant="outline" size="lg">
                    <Link href={isAuthenticated ? "/board" : "/login?next=/board"}>
                      Browse Open Board
                    </Link>
                  </Button>
                </Pressable>
              </div>
            </FadeIn>

            <FadeIn immediate delay={0.2} y={20} className="w-full flex justify-center pt-4">
              <WeWonLoopDemo />
            </FadeIn>
          </div>
        </section>

        {/* 3. Choose How You Show Up (Healer vs Ally) */}
        <section id="two-roles" className="mx-auto max-w-5xl px-6 py-12">
          <FadeIn className="mb-8 flex flex-col items-center gap-2 text-center">
            <h2 className="text-balance font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-charcoal">
              Choose How You Show Up
            </h2>
            <p className="max-w-xl text-pretty text-sm leading-[21px] text-slate-muted">
              Switch roles anytime depending on what kind of week you&apos;re
              having.
            </p>
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <StaggerItem>
              <article className="wewon-card-hover flex h-full flex-col justify-between gap-6 rounded-2xl border border-warm-stone bg-card-surface p-8 hover:bg-gradient-to-br hover:from-card-surface hover:to-sage-tint/40">
                <div className="flex flex-col items-start gap-4">
                  <Badge variant="healer">
                    <Sprout
                      className="h-4 w-4 text-sage stroke-[1.5]"
                      aria-hidden="true"
                    />
                    Healer Mode
                  </Badge>
                  <h3 className="font-serif text-[22px] font-semibold leading-7 tracking-[-0.15px] text-charcoal">
                    Be a Healer
                  </h3>
                  <p className="text-pretty text-sm leading-[21px] text-slate-muted">
                    Listen without judgment, suggest practical micro-steps, and
                    guide someone through a tough week.
                  </p>
                </div>
              </article>
            </StaggerItem>

            <StaggerItem>
              <article className="wewon-card-hover flex h-full flex-col justify-between gap-6 rounded-2xl border border-warm-stone bg-card-surface p-8 hover:bg-gradient-to-br hover:from-card-surface hover:to-sunrise-tint/55">
                <div className="flex flex-col items-start gap-4">
                  <Badge variant="ally">
                    <Sun className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                    Ally Mode
                  </Badge>
                  <h3 className="font-serif text-[22px] font-semibold leading-7 tracking-[-0.15px] text-charcoal">
                    Join as an Ally
                  </h3>
                  <p className="text-pretty text-sm leading-[21px] text-slate-muted">
                    Equal vulnerability. Both of you share your challenges, trade
                    ideas, and clear your lists side by side.
                  </p>
                </div>
              </article>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* 4. How It Works (3-Step Loop) */}
        <section
          id="how-it-works"
          className="mx-auto max-w-5xl px-6 py-12 pb-16"
        >
          <FadeIn className="mb-8 flex flex-col items-center gap-2 text-center">
            <h2 className="text-balance font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-charcoal">
              How It Works
            </h2>
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {[
              {
                number: "01",
                text: "Post an anonymous headline (details stay private).",
              },
              {
                number: "02",
                text: "Break the problem into small, doable steps together.",
              },
              {
                number: "03",
                text: 'Clear both checklists to unlock your shared "We Won" moment.',
              },
            ].map((item) => (
              <StaggerItem key={item.number}>
                <article className="wewon-card-hover flex h-full flex-col gap-4 rounded-2xl border border-warm-stone bg-card-surface p-6">
                  <span className="font-serif text-[28px] font-semibold leading-[34px] tabular-nums text-sage/75">
                    {item.number}
                  </span>
                  <p className="text-pretty text-base leading-6 text-charcoal">
                    {item.text}
                  </p>
                </article>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>
      </main>

      <DisclaimerFooter />
    </div>
  );
}
