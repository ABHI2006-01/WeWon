import { WeWonLogo } from "@/components/wewon-logo";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { AmbientBackdrop } from "@/components/ambient-backdrop";
import { AuthCardSkeleton } from "@/components/motion";

export default function SignupLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-paper">
      <header className="sticky top-0 z-40 w-full border-b border-warm-stone/80 bg-warm-paper/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <WeWonLogo href="/" />
        </div>
      </header>
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-12">
        <AmbientBackdrop variant="auth" />
        <div className="relative z-10 flex w-full justify-center">
          <AuthCardSkeleton />
        </div>
      </main>
      <DisclaimerFooter />
    </div>
  );
}
