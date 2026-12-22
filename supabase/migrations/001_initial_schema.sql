-- WeWon — Initial Schema Migration (Phase 1: Foundation & Anonymous Identity)
-- Safe to paste and run once in the Supabase SQL Editor.

-- ============================================================================
-- 1. Core Tables (6 PRD tables)
-- ============================================================================

-- 1.1 User Profiles (linked to auth.users; strictly no email / PII)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  alias text UNIQUE NOT NULL,
  avatar_seed text NOT NULL,
  wins_count int NOT NULL DEFAULT 0 CHECK (wins_count >= 0),
  pledge_accepted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Open Board Challenge Cards (2-layer privacy: public_headline vs private_details)
CREATE TABLE IF NOT EXISTS public.challenge_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  public_headline text NOT NULL CHECK (
    char_length(trim(public_headline)) > 0
    AND char_length(public_headline) <= 120
  ),
  private_details text NOT NULL CHECK (char_length(trim(private_details)) > 0),
  tags text[] NOT NULL CHECK (cardinality(tags) BETWEEN 1 AND 3),
  mode text NOT NULL CHECK (mode IN ('healer', 'ally')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'matched', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.3 Private 1-on-1 Rooms
-- ON DELETE SET NULL preserves historical room records when an account is deleted.
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id uuid REFERENCES public.challenge_cards(id) ON DELETE SET NULL,
  user_a_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_b_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  mode text NOT NULL CHECK (mode IN ('healer', 'ally')),
  status text NOT NULL DEFAULT 'active' CHECK (
    status IN ('active', 'won', 'solo_won', 'archived', 'reported')
  ),
  user_a_confirmed_win boolean NOT NULL DEFAULT false,
  user_b_confirmed_win boolean NOT NULL DEFAULT false,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rooms_distinct_users CHECK (
    user_a_id IS NULL OR user_b_id IS NULL OR user_a_id <> user_b_id
  )
);

-- 1.4 Shared Action Checklist Items
CREATE TABLE IF NOT EXISTS public.checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  suggested_by_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  is_approved boolean NOT NULL DEFAULT true,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.5 Async Room Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  content text NOT NULL CHECK (char_length(trim(content)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.6 Safety Reports
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  reporter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reported_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reports_not_self CHECK (
    reporter_id IS NULL OR reported_user_id IS NULL OR reporter_id <> reported_user_id
  )
);

-- ============================================================================
-- 2. Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_challenge_cards_status_mode_created
  ON public.challenge_cards (status, mode, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_challenge_cards_author
  ON public.challenge_cards (author_id);
CREATE INDEX IF NOT EXISTS idx_challenge_cards_tags
  ON public.challenge_cards USING gin (tags);

CREATE INDEX IF NOT EXISTS idx_rooms_card_id ON public.rooms (card_id);
CREATE INDEX IF NOT EXISTS idx_rooms_user_a_id ON public.rooms (user_a_id);
CREATE INDEX IF NOT EXISTS idx_rooms_user_b_id ON public.rooms (user_b_id);

CREATE INDEX IF NOT EXISTS idx_checklist_items_room_owner
  ON public.checklist_items (room_id, owner_id);

CREATE INDEX IF NOT EXISTS idx_messages_room_created
  ON public.messages (room_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_reports_room_id ON public.reports (room_id);
CREATE INDEX IF NOT EXISTS idx_reports_reporter_id ON public.reports (reporter_id);

-- ============================================================================
-- 3. Layer-1 Safe View for Open Board (excludes private_details)
-- ============================================================================
-- Intentionally owned by the migration role (default security_invoker = false)
-- so authenticated users can browse open card headlines in Phase 2 without
-- granting direct SELECT access to challenge_cards.private_details.
CREATE OR REPLACE VIEW public.public_open_board_cards AS
SELECT
  id,
  author_id,
  public_headline,
  tags,
  mode,
  status,
  created_at
FROM public.challenge_cards
WHERE status = 'open';

REVOKE ALL ON public.public_open_board_cards FROM PUBLIC, anon;
GRANT SELECT ON public.public_open_board_cards TO authenticated;

-- ============================================================================
-- 4. Anonymous Alias & Avatar Seed Auto-Generation Trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  adjectives text[] := ARRAY[
    'Quiet', 'Calm', 'Warm', 'Gentle', 'Still', 'Steady',
    'Kind', 'Soft', 'Clear', 'Brave', 'Bright', 'Mellow',
    'Open', 'Patient', 'Silver', 'Mossy', 'Golden', 'Tender',
    'Humble', 'Serene', 'Grounded', 'Peaceful', 'Honest', 'Mindful'
  ];
  nouns text[] := ARRAY[
    'River', 'Cedar', 'Finch', 'Meadow', 'Willow', 'Harbor',
    'Lantern', 'Pebble', 'Breeze', 'Pine', 'Sparrow', 'Creek',
    'Horizon', 'Maple', 'Stone', 'Lark', 'Brook', 'Birch',
    'Clover', 'Fern', 'Hollow', 'Ridge', 'Shore', 'Cove'
  ];
  candidate_alias text;
  generated_seed text;
  attempt int := 0;
BEGIN
  generated_seed := replace(gen_random_uuid()::text, '-', '');

  LOOP
    attempt := attempt + 1;

    IF attempt <= 12 THEN
      candidate_alias :=
        adjectives[1 + floor(random() * array_length(adjectives, 1))::int]
        || nouns[1 + floor(random() * array_length(nouns, 1))::int]
        || (10 + floor(random() * 990)::int)::text;
    ELSE
      candidate_alias :=
        'CalmPeer' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    END IF;

    BEGIN
      INSERT INTO public.profiles (id, alias, avatar_seed)
      VALUES (NEW.id, candidate_alias, generated_seed)
      ON CONFLICT (id) DO NOTHING;

      EXIT;
    EXCEPTION
      WHEN unique_violation THEN
        IF attempt >= 20 THEN
          RAISE;
        END IF;
    END;
  END LOOP;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 5. Least-Privilege Grants & Row Level Security (RLS)
-- ============================================================================

-- Revoke anonymous access across all core tables
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.challenge_cards FROM anon;
REVOKE ALL ON public.rooms FROM anon;
REVOKE ALL ON public.checklist_items FROM anon;
REVOKE ALL ON public.messages FROM anon;
REVOKE ALL ON public.reports FROM anon;

-- Profiles: authenticated users may read public alias/avatar fields and ONLY
-- update their own pledge_accepted flag (wins_count, alias, avatar_seed protected)
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (pledge_accepted) ON public.profiles TO authenticated;

-- Enable RLS on every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- ---- profiles ----
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "profiles_update_own_pledge" ON public.profiles;
CREATE POLICY "profiles_update_own_pledge"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ---- challenge_cards ----
-- Strict 2-layer privacy: private_details are readable ONLY by the author or
-- a participant of the room matched to this card. Open Board browsing uses
-- public.public_open_board_cards.
DROP POLICY IF EXISTS "challenge_cards_select_author_or_room_participant" ON public.challenge_cards;
CREATE POLICY "challenge_cards_select_author_or_room_participant"
  ON public.challenge_cards
  FOR SELECT
  TO authenticated
  USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.card_id = challenge_cards.id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "challenge_cards_insert_own_open" ON public.challenge_cards;
CREATE POLICY "challenge_cards_insert_own_open"
  ON public.challenge_cards
  FOR INSERT
  TO authenticated
  WITH CHECK (author_id = auth.uid() AND status = 'open');

DROP POLICY IF EXISTS "challenge_cards_update_own_open" ON public.challenge_cards;
CREATE POLICY "challenge_cards_update_own_open"
  ON public.challenge_cards
  FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid() AND status = 'open')
  WITH CHECK (author_id = auth.uid() AND status IN ('open', 'closed'));

DROP POLICY IF EXISTS "challenge_cards_delete_own_open" ON public.challenge_cards;
CREATE POLICY "challenge_cards_delete_own_open"
  ON public.challenge_cards
  FOR DELETE
  TO authenticated
  USING (author_id = auth.uid() AND status = 'open');

-- ---- rooms ----
-- Creation happens exclusively via atomic SECURITY DEFINER RPC in Phase 2.
DROP POLICY IF EXISTS "rooms_select_participants" ON public.rooms;
CREATE POLICY "rooms_select_participants"
  ON public.rooms
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

DROP POLICY IF EXISTS "rooms_update_participants" ON public.rooms;
CREATE POLICY "rooms_update_participants"
  ON public.rooms
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_a_id OR auth.uid() = user_b_id)
  WITH CHECK (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- ---- checklist_items ----
DROP POLICY IF EXISTS "checklist_items_select_participants" ON public.checklist_items;
CREATE POLICY "checklist_items_select_participants"
  ON public.checklist_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = checklist_items.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "checklist_items_insert_participants" ON public.checklist_items;
CREATE POLICY "checklist_items_insert_participants"
  ON public.checklist_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    suggested_by_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = checklist_items.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
        AND (
          checklist_items.owner_id = r.user_a_id
          OR checklist_items.owner_id = r.user_b_id
        )
    )
  );

DROP POLICY IF EXISTS "checklist_items_update_owner" ON public.checklist_items;
CREATE POLICY "checklist_items_update_owner"
  ON public.checklist_items
  FOR UPDATE
  TO authenticated
  USING (
    owner_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = checklist_items.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  )
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "checklist_items_delete_owner_or_suggester" ON public.checklist_items;
CREATE POLICY "checklist_items_delete_owner_or_suggester"
  ON public.checklist_items
  FOR DELETE
  TO authenticated
  USING (
    (owner_id = auth.uid() OR suggested_by_id = auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = checklist_items.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  );

-- ---- messages ----
-- Immutable room messages restricted strictly to participants of that room.
DROP POLICY IF EXISTS "messages_select_participants" ON public.messages;
CREATE POLICY "messages_select_participants"
  ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = messages.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "messages_insert_active_participants" ON public.messages;
CREATE POLICY "messages_insert_active_participants"
  ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = messages.room_id
        AND r.status = 'active'
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  );

-- ---- reports ----
-- Reporters can see only reports they filed; reported users cannot see reports.
DROP POLICY IF EXISTS "reports_select_own" ON public.reports;
CREATE POLICY "reports_select_own"
  ON public.reports
  FOR SELECT
  TO authenticated
  USING (reporter_id = auth.uid());

DROP POLICY IF EXISTS "reports_insert_room_participant" ON public.reports;
CREATE POLICY "reports_insert_room_participant"
  ON public.reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    reporter_id = auth.uid()
    AND reported_user_id IS NOT NULL
    AND reporter_id <> reported_user_id
    AND EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = reports.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
        AND (
          r.user_a_id = reports.reported_user_id
          OR r.user_b_id = reports.reported_user_id
        )
    )
  );
