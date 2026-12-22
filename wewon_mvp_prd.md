# WeWon — MVP Product Requirements Document (PRD)

**Version:** 1.0 (Personal Launch MVP)  
**Platform:** Mobile-Responsive Web Application  
**Author:** Solo Founder  
**Status:** Ready for Development  

---

## 1. Product Overview

### Problem Statement
There is a lack of a structured digital platform that enables collaborative peer-to-peer problem-solving and emotional support, leading to unresolved personal challenges and increased feelings of isolation. Existing anonymous spaces often trap users in passive venting loops without actionable progress.

### Vision & Solution
**WeWon** is an anonymous, asynchronous peer-to-peer problem-solving platform that turns personal struggles into shared, visible progress. Instead of one-sided venting, users pair up in private 1-on-1 rooms, break challenges into actionable checklist steps, and work through them together—with no artificial time limit—until both sides clear their agreed steps and trigger a shared **"We Won"** celebration.

### Launch Constraints
* **No Time Limit:** Rooms stay open asynchronously over days or weeks so users can apply solutions in real life.
* **Broad Audience:** Open to anyone dealing with stress, overthinking, burnout, academics, career, habits, relationships, or loneliness.
* **Solo Personal Launch:** Built on free-tier infrastructure with lightweight, automated safety guardrails that require zero 24/7 manual moderation.

---

## 2. Core Concepts & Mechanics

### Anonymous Identity
* Users sign in with email (magic link or password) strictly for account persistence and safety enforcement.
* **Public Identity:** Email addresses are never exposed. On signup, the system auto-generates a unique pseudonym (e.g., `QuietRiver42`, `CalmCedar19`) and a simple geometric/color avatar.

### Collaboration Modes
1. **Healer Mode (Support):** User A posts a problem seeking support; User B joins purely to listen, suggest practical steps, and encourage them.
2. **Ally Mode (Mutual Growth):** Both users share their own struggles, suggest steps for each other, and work through their checklists side by side with equal vulnerability.

### 2-Layer Privacy Model
* **Layer 1 (Public Open Board):** Displays only a short, safe headline (max 120 characters), 1–3 category tags, and the requested mode (*Seeking Healer* or *Seeking Ally*).
* **Layer 2 (Private 1-on-1 Room):** Once someone clicks **"Join & Solve Together,"** the card locks and disappears from the Open Board. Full problem details, chat history, and checklists exist strictly inside the private room.

### The "We Won" Engine
Because real-life problems rarely vanish overnight, the system separates **Root Problems** from **Actionable Steps**:
* Each room maintains a shared action checklist of 1–5 concrete micro-steps per active round.
* Either user can suggest a step; only the problem owner can approve, edit, or check off their own steps.
* **Win Condition:**
  * **Ally Mode:** When *both* users check off 100% of their active round's steps, a **"Claim Our Win"** button unlocks for both. Once both confirm, the **"We Won"** celebration modal fires.
  * **Healer Mode:** When the seeker checks off 100% of their steps, both users confirm to trigger **"We Won"**.
* **Post-Win Options:** Leave a short anonymous gratitude note, start Round 2 (add new steps), or archive the room as a completed win.

---

## 3. Functional Requirements (V1 Scope)

| Module | Requirement | Priority |
|---|---|---|
| **Auth & Onboarding** | Email signup/login; auto-generated alias; one-time onboarding modal with community pledge ("Peer support, not clinical therapy"). | P0 |
| **Open Board** | Filterable feed of open Challenge Cards by Tag (`Stress`, `Career`, `Study`, `Relationships`, `Habits`, `Loneliness`, `Overthinking`, `Other`) and Mode (`Healer` / `Ally`). | P0 |
| **Card Creation** | Form to post a Challenge Card (public headline, private details, 1–3 tags, mode). Hard cap: **max 2 active rooms/cards per user** to prevent ghosting. | P0 |
| **1-on-1 Room (Chat)** | Persistent asynchronous messaging with timestamps, read/unread indicators, and live updates when both users are online. | P0 |
| **Shared Action Checklist** | Dedicated panel/tab beside chat. In Ally Mode, split into "My Steps" and "Partner's Steps." Supports proposing, approving, checking off, and removing steps. | P0 |
| **"We Won" Celebration** | Live shared progress bar at the top of the room. Confetti/celebration popup when both confirm completion, plus a "Wins Archive" on the user's profile showing total shared wins. | P0 |
| **Ghosting Fallback** | If a partner is inactive for **4 days**, show a banner with 3 options: *Send a Nudge*, *Switch to Solo Win* (complete list independently), or *Release & Return to Board*. | P1 |
| **Email Notifications** | Lightweight email alerts when someone joins a card, sends a message (throttled to max 1 email/hour), or sends a nudge. | P1 |
| **Safety & Reporting** | One-click **Report & Close Room** (locks room immediately, logs reason + last 10 messages) and **Block User** (hides each other's future cards). | P0 |

---

## 4. Safety, Privacy & Non-Functional Requirements

* **Crisis Keyword Interceptor:** Scan card submissions and chat messages against a curated list of self-harm/crisis keywords. If triggered, display a high-visibility **Crisis Support Banner** with immediate helpline links (e.g., Tele-MANAS `14416` / KIRAN `1800-599-0019` for India, `988` for US/Canada, and `findahelpline.com` globally).
* **Mandatory Disclaimer:** Persistent footer and onboarding acknowledgment stating: *"WeWon is a peer-to-peer support community, not a substitute for professional medical or mental health care."*
* **Strict Data Isolation:** Database Row Level Security (RLS) ensures a user can only read/write messages and checklist items for rooms where they are `user_a` or `user_b`.
* **Account Deletion:** One-click "Delete Account" that anonymizes the user's alias to `DeletedUser` and removes their email from authentication records.

---

## 5. Technical Architecture (Free-Tier Solo Stack)

* **Frontend & Backend:** Next.js (App Router) + TypeScript
* **Styling & UI:** Tailwind CSS + shadcn/ui + `canvas-confetti`
* **Database, Auth & Realtime:** Supabase (PostgreSQL + Auth + Realtime + RLS)
* **Transactional Emails:** Resend (free tier: 3,000 emails/month)
* **Hosting:** Vercel (Hobby tier)

---

## 6. Core Database Schema (PostgreSQL / Supabase)

```sql
-- 1. User Profiles (linked to auth.users)
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  alias text UNIQUE NOT NULL,
  avatar_seed text NOT NULL,
  wins_count int DEFAULT 0,
  pledge_accepted boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 2. Open Board Challenge Cards
CREATE TABLE challenge_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  public_headline text NOT NULL CHECK (char_length(public_headline) <= 120),
  private_details text NOT NULL,
  tags text[] NOT NULL,
  mode text CHECK (mode IN ('healer', 'ally')) NOT NULL,
  status text CHECK (status IN ('open', 'matched', 'closed')) DEFAULT 'open',
  created_at timestamptz DEFAULT now()
);

-- 3. Private 1-on-1 Rooms
CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id uuid REFERENCES challenge_cards(id),
  user_a_id uuid REFERENCES profiles(id),
  user_b_id uuid REFERENCES profiles(id),
  mode text CHECK (mode IN ('healer', 'ally')) NOT NULL,
  status text CHECK (status IN ('active', 'won', 'solo_won', 'archived', 'reported')) DEFAULT 'active',
  user_a_confirmed_win boolean DEFAULT false,
  user_b_confirmed_win boolean DEFAULT false,
  last_activity_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- 4. Shared Action Checklist Items
CREATE TABLE checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  owner_id uuid REFERENCES profiles(id),
  suggested_by_id uuid REFERENCES profiles(id),
  title text NOT NULL,
  is_approved boolean DEFAULT true,
  is_completed boolean DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- 5. Async Room Messages
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES profiles(id),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 6. Safety Reports
CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id),
  reporter_id uuid REFERENCES profiles(id),
  reported_user_id uuid REFERENCES profiles(id),
  reason text NOT NULL,
  created_at timestamptz DEFAULT now()
);
```

---

## 7. Success Metrics (First 30 Days)

1. **Board-to-Room Match Rate:** % of posted Challenge Cards joined within 48 hours *(Target: > 60%)*.
2. **Checklist Adoption Rate:** % of rooms where at least 2 checklist steps are created *(proves structured problem-solving over passive venting)*.
3. **"We Won" Completion Rate:** % of active rooms that reach at least one shared win *(Target: > 25%)*.
4. **Safety Report Rate:** Number of reports per 100 rooms *(tracks community health)*.