# WeWon — Phased Build Roadmap

**Target Timeline:** 4-Week Solo Sprint (28 Days)  
**Goal:** Ship a secure, live V1 MVP of WeWon on free-tier infrastructure and run an initial community launch.

---

## Phase 1: Foundation & Anonymous Identity (Days 1–5)
*Focus: Project setup, database security, authentication, and onboarding.*

- [ ] Initialize Next.js (App Router + TypeScript) with Tailwind CSS and `shadcn/ui`.
- [ ] Create Supabase project and configure environment variables.
- [ ] Run initial SQL migration for `profiles`, `challenge_cards`, `rooms`, `checklist_items`, `messages`, and `reports`.
- [ ] Enable and test **Row Level Security (RLS)** policies on every table so private room data is strictly isolated.
- [ ] Create a PostgreSQL trigger on `auth.users` to auto-generate a unique anonymous alias (e.g., `QuietRiver42`) and `avatar_seed` in `profiles`.
- [ ] Build Email Auth flows (Sign Up, Log In, Log Out, Delete Account).
- [ ] Build the **Landing Page** (explaining Healer vs. Ally + the "We Won" loop) and the one-time **Community Pledge** modal.

**Milestone 1:** A user can sign up, receive an anonymous alias, accept the community pledge, and land on an empty dashboard.

---

## Phase 2: The Open Board & Matching Flow (Days 6–11)
*Focus: Posting challenges, browsing/filtering, and atomic room creation.*

- [ ] Build the **"Post a Challenge"** modal (Public Headline, Private Details, 1–3 Tags, Healer/Ally Mode selector).
- [ ] Enforce the **max 2 active cards/rooms per user** rule on both client and server.
- [ ] Build the **Open Board** feed showing open Challenge Cards with Tag and Mode filters.
- [ ] Write a Supabase RPC function (`join_challenge_card`) to handle matching atomically so two users cannot claim the same card simultaneously:
  - Updates `challenge_cards.status` to `'matched'`.
  - Creates a new row in `rooms`.
  - Seeds the author's `private_details` as the opening context card inside the room.
- [ ] Build the **"My Active Rooms"** dashboard view showing active rooms and unread indicators.

**Milestone 2:** User A posts a card; User B filters the board, clicks "Join & Solve Together," and both enter a private 1-on-1 room.

---

## Phase 3: The Collaborative Room & "We Won" Engine (Days 12–20)
*Focus: Core product experience—async chat, shared checklists, and the win celebration.*

- [ ] Build the responsive Room layout (Desktop: split-screen Chat left / Checklist right; Mobile: clean Chat & Checklist tabs).
- [ ] Implement persistent async messaging with **Supabase Realtime** subscriptions for live updates when both users are online.
- [ ] Build the **Shared Action Checklist** component:
  - Add own steps.
  - Suggest steps for partner (appears as "Pending Approval" with Accept/Dismiss buttons).
  - Check off completed steps and delete/edit steps.
- [ ] Add a live **Shared Progress Bar** at the top of the room.
- [ ] Build the **"We Won" Trigger & Celebration**:
  - Unlock **"Claim Our Win"** button when active checklists reach 100%.
  - When both users confirm, fire the **"We Won"** modal with `canvas-confetti`, increment `wins_count` for both profiles, and allow an optional gratitude note.
  - Add post-win options: *Start Round 2* or *Archive Win*.
- [ ] Build the **"Wins Archive"** section on the user's profile page.

**Milestone 3:** Two users can chat, build and approve checklist steps, check them off, and trigger a complete "We Won" celebration end-to-end.

---

## Phase 4: Safety, Ghosting Fallbacks & Launch (Days 21–28)
*Focus: Guardrails, notifications, beta testing, and going live.*

- [ ] Implement the **Crisis Keyword Interceptor** on card creation and chat input, displaying the Crisis Support Banner with helpline links.
- [ ] Build **Report & Close Room** and **Block User** flows.
- [ ] Implement **4-Day Inactivity Detection** inside rooms with the 3 fallback options: *Send a Nudge*, *Switch to Solo Win*, or *Release & Return to Board*.
- [ ] Integrate **Resend** for lightweight email notifications (new match, throttled unread message alert, and inactivity nudge).
- [ ] Run a **Closed Beta** with 5–10 friends/testers to catch UX friction, mobile layout bugs, and RLS edge cases.
- [ ] Deploy to **Vercel**, connect custom domain, and add OpenGraph meta tags for social sharing.
- [ ] **Soft Launch:** Seed 10–15 initial Challenge Cards and share WeWon in 2–3 relevant online communities (e.g., Reddit, Discord, college groups).

**Milestone 4:** WeWon V1 is live, safe, and actively matching real users.

---

## Post-Launch Backlog (V2 Ideas — Do Not Build in V1)
- [ ] Anonymized public "Win Stories" wall to inspire new visitors.
- [ ] Optional daily mood check-in slider inside rooms.
- [ ] Community reputation badges (e.g., *5 Shared Wins*, *Trusted Healer*).
- [ ] AI-assisted matching suggestions based on problem tags and text similarity.
- [ ] Push notifications (PWA / Web Push).