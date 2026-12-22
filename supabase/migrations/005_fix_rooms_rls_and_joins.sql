-- WeWon — Migration 005: Fix Missing Table/View Grants, RLS Policies & PostgREST Cache
-- Fixes PostgreSQL 42501 ("permission denied for table rooms / challenge_cards / ...")
-- where Supabase does not auto-grant privileges on newly created public tables.
-- Safe and idempotent to paste and run in the Supabase SQL Editor.

-- ============================================================================
-- 1. Schema & Sequence Privileges
-- ============================================================================
GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

-- ============================================================================
-- 2. Revoke Anonymous Access (Defense in Depth)
-- ============================================================================
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.challenge_cards FROM anon;
REVOKE ALL ON TABLE public.rooms FROM anon;
REVOKE ALL ON TABLE public.checklist_items FROM anon;
REVOKE ALL ON TABLE public.messages FROM anon;
REVOKE ALL ON TABLE public.reports FROM anon;
REVOKE ALL ON TABLE public.gratitude_notes FROM anon;
REVOKE ALL ON TABLE public.user_blocks FROM anon;
REVOKE ALL ON public.public_open_board_cards FROM PUBLIC, anon;

-- ============================================================================
-- 3. Explicit Least-Privilege Grants for authenticated
-- ============================================================================
-- profiles: read public alias/avatar/wins; update only pledge & email preference
REVOKE INSERT, UPDATE, DELETE ON TABLE public.profiles FROM authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (pledge_accepted, email_notifications_enabled) ON TABLE public.profiles TO authenticated;

-- challenge_cards: RLS restricts private_details to author or matched room participants
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.challenge_cards TO authenticated;

-- rooms: participants may read & update last_activity_at; status/win flags stay RPC-only
REVOKE INSERT, UPDATE, DELETE ON TABLE public.rooms FROM authenticated;
GRANT SELECT ON TABLE public.rooms TO authenticated;
GRANT UPDATE (last_activity_at) ON TABLE public.rooms TO authenticated;

-- checklist_items: room participants read/insert/delete; owner updates
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.checklist_items TO authenticated;

-- messages: immutable room messages (read & insert only)
REVOKE UPDATE, DELETE ON TABLE public.messages FROM authenticated;
GRANT SELECT, INSERT ON TABLE public.messages TO authenticated;

-- reports: participants insert; reporters read own only
REVOKE UPDATE, DELETE ON TABLE public.reports FROM authenticated;
GRANT SELECT, INSERT ON TABLE public.reports TO authenticated;

-- gratitude_notes: participants read; authors insert/update own
REVOKE DELETE ON TABLE public.gratitude_notes FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.gratitude_notes TO authenticated;

-- user_blocks: users manage strictly their own blocks
REVOKE UPDATE ON TABLE public.user_blocks FROM authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.user_blocks TO authenticated;

-- Layer-1 Open Board view (excludes private_details and email; hides blocked pairs)
GRANT SELECT ON public.public_open_board_cards TO authenticated;

-- ============================================================================
-- 4. Explicit Grants for service_role (Server-Side Admin / Email Lookups)
-- ============================================================================
GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.challenge_cards TO service_role;
GRANT ALL ON TABLE public.rooms TO service_role;
GRANT ALL ON TABLE public.checklist_items TO service_role;
GRANT ALL ON TABLE public.messages TO service_role;
GRANT ALL ON TABLE public.reports TO service_role;
GRANT ALL ON TABLE public.gratitude_notes TO service_role;
GRANT ALL ON TABLE public.user_blocks TO service_role;
GRANT SELECT ON public.public_open_board_cards TO service_role;

-- ============================================================================
-- 5. Re-Assert RLS Enabled & Clean SELECT Policies (No Recursion)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gratitude_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

-- profiles: authenticated users can read non-PII alias/avatar/wins fields
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- rooms: strictly user_a_id or user_b_id (does not reference challenge_cards -> zero recursion)
DROP POLICY IF EXISTS "rooms_select_participants" ON public.rooms;
CREATE POLICY "rooms_select_participants"
  ON public.rooms
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- challenge_cards: strict 2-layer privacy — author OR participant in a matched room.
-- (Open Board headlines continue to load safely via public.public_open_board_cards,
-- so private_details of open cards are never readable prior to joining.)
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

-- ============================================================================
-- 6. Re-Assert EXECUTE Privileges on Phase 2–4 RPCs
-- ============================================================================
DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'public.create_challenge_card(text, text, text[], text)',
    'public.join_challenge_card(uuid)',
    'public.confirm_room_win(uuid)',
    'public.start_next_round(uuid)',
    'public.report_and_close_room(uuid, text, boolean)',
    'public.switch_room_to_solo_win(uuid)',
    'public.release_room_to_board(uuid)',
    'public.record_room_nudge(uuid)',
    'public.claim_message_email_slot(uuid)'
  ] LOOP
    IF to_regprocedure(fn) IS NOT NULL THEN
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon;', fn);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated;', fn);
    END IF;
  END LOOP;
END;
$$;

-- ============================================================================
-- 7. Reload PostgREST Schema Cache
-- ============================================================================
NOTIFY pgrst, 'reload schema';
