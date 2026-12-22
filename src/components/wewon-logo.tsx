import Link from "next/link";
import { cn } from "@/lib/utils";

interface WeWonLogoProps {
  href?: string;
  className?: string;
}

export function WeWonLogo({ href = "/", className }: WeWonLogoProps) {
  const content = (
    <>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="h-6 w-6 shrink-0 text-sage"
      >
        <path
          d="M5 17C5 10.5 9.5 6 16 6C16 12.5 11.5 17 5 17Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19 19C19 13.5 15.5 9.5 10 9.5C10 15 13.5 19 19 19Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5 17L11 11"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-serif text-[22px] font-semibold leading-7 tracking-[-0.15px] text-charcoal">
        WeWon
      </span>
    </>
  );

  if (!href) {
    return (
      <span className={cn("inline-flex items-center gap-2 shrink-0", className)}>
        {content}
      </span>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage",
        className
      )}
    >
      {content}
    </Link>
  );
}
