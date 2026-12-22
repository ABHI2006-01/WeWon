import Link from "next/link";

export function DisclaimerFooter() {
  return (
    <footer
      id="safety-privacy"
      className="w-full border-t border-warm-stone bg-warm-paper"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 px-6 py-8 text-center">
        <div className="flex flex-wrap items-center justify-center gap-6">
          <Link
            href="/#how-it-works"
            className="text-[13px] text-slate-muted transition-colors duration-150 hover:text-charcoal"
          >
            How It Works
          </Link>
          <Link
            href="/#two-roles"
            className="text-[13px] text-slate-muted transition-colors duration-150 hover:text-charcoal"
          >
            Two Roles
          </Link>
          <Link
            href="/#safety-privacy"
            className="text-[13px] text-slate-muted transition-colors duration-150 hover:text-charcoal"
          >
            Safety &amp; Privacy
          </Link>
          <Link
            href="/login"
            className="text-[13px] text-slate-muted transition-colors duration-150 hover:text-charcoal"
          >
            Log In
          </Link>
        </div>

        <p className="max-w-xl text-pretty text-[13px] leading-[19px] text-slate-muted">
          WeWon is a peer-to-peer support community, not a substitute for
          professional medical or mental health care.
        </p>
      </div>
    </footer>
  );
}
