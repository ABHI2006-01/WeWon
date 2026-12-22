# WeWon — Project Rules

## Tech Stack
- Framework: Next.js (App Router) + TypeScript (strict mode)
- Styling: Tailwind CSS + shadcn/ui + Lucide icons + canvas-confetti
- Backend & Auth: Supabase (PostgreSQL, Auth, Realtime, Row Level Security)
- Fonts: Google Fonts — `Lora` (serif headings) and `Plus Jakarta Sans` (UI/body)

## Visual Design System (Warm Minimalist)
- Background: `#FAF8F5` (Warm Paper) | Card Surface: `#FFFFFF` with `#E8E4DC` border
- Primary Text: `#242926` | Secondary Text: `#5E6862`
- Primary Accent (Healer / Trust): `#4F7A65` (tint `#EEF4F0`)
- Celebration Accent (Ally / "We Won"): `#E69F45` (tint `#FDF6EB`)
- Danger / Report: `#C95D4E`
- Style: `rounded-2xl` cards, `rounded-full` pills/buttons, generous whitespace, no heavy drop shadows.

## Privacy & Architecture Constraints
- NEVER expose user email addresses in client queries, API responses, or UI components. Public identity is strictly `alias` + `avatar_seed`.
- Every Supabase table MUST have Row Level Security (RLS) enabled. Users may only read `messages` and `checklist_items` for rooms where they are `user_a_id` or `user_b_id`.
- Always use the term "Ally" (not "Dealer") for mutual mode across UI and code.
- Keep scope strictly to the current phase in `docs/Roadmap.md`. Do not build future phases early.

## Verification Standard
- After every feature, run `npm run lint` and `npm run build` and fix all TypeScript or build errors before reporting completion.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
