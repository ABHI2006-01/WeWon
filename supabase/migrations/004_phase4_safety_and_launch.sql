-- WeWon — Phase 4 Migration: Safety Blocks, Ghosting Fallbacks & Alert Throttling
-- Safe to paste and run once in the Supabase SQL Editor after 001, 002, and 003 migrations.

-- ============================================================================
-- 1. User Blocks Table + Strict RLS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_blocks_not_self CHECK (blocker_id <> blocked_id),
  CONSTRAINT user_blocks_unique_pair UNIQUE (blocker_id, blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker_id
  ON public.user_blocks (blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id
  ON public.user_blocks (blocked_id);

REVOKE ALL ON public.user_blocks FROM anon;
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_blocks_select_own" ON public.user_blocks;
CREATE POLICY "user_blocks_select_own"
  ON public.user_blocks
  FOR SELECT
  TO authenticated
  USING (blocker_id = auth.uid());

DROP POLICY IF EXISTS "user_blocks_insert_own" ON public.user_blocks;
CREATE POLICY "user_blocks_insert_own"
  ON public.user_blocks
  FOR INSERT
  TO authenticated
  WITH CHECK (blocker_id = auth.uid() AND blocker_id <> blocked_id);

DROP POLICY IF EXISTS "user_blocks_delete_own" ON public.user_blocks;
CREATE POLICY "user_blocks_delete_own"
  ON public.user_blocks
  FOR DELETE
  TO authenticated
  USING (blocker_id = auth.uid());

-- ============================================================================
-- 2. Notification Preferences & Throttle Columns
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email_notifications_enabled boolean NOT NULL DEFAULT true;

-- Allow authenticated users to update only their own pledge and email toggle.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (pledge_accepted, email_notifications_enabled) ON public.profiles TO authenticated;

ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS last_nudged_at timestamptz;

ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS last_email_notified_at timestamptz;

-- ============================================================================
-- 3. Update Open Board View to Hide Blocked Users Bidirectionally
-- ============================================================================
CREATE OR REPLACE VIEW public.public_open_board_cards AS
SELECT
  c.id,
  c.author_id,
  c.public_headline,
  c.tags,
  c.mode,
  c.status,
  c.created_at,
  p.alias AS author_alias,
  p.avatar_seed AS author_avatar_seed
FROM public.challenge_cards c
JOIN public.profiles p ON p.id = c.author_id
WHERE c.status = 'open'
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_blocks ub
    WHERE (ub.blocker_id = auth.uid() AND ub.blocked_id = c.author_id)
       OR (ub.blocker_id = c.author_id AND ub.blocked_id = auth.uid())
  );

REVOKE ALL ON public.public_open_board_cards FROM PUBLIC, anon;
GRANT SELECT ON public.public_open_board_cards TO authenticated;

-- ============================================================================
-- 4. Update join_challenge_card to Reject Blocked Pairs
-- ============================================================================
CREATE OR REPLACE FUNCTION public.join_challenge_card(p_card_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_card public.challenge_cards%ROWTYPE;
  v_active_rooms int;
  v_open_cards int;
  v_room_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  -- Deadlock-free lock order: 1) caller's profile row, 2) target card row.
  PERFORM 1
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  SELECT *
  INTO v_card
  FROM public.challenge_cards
  WHERE id = p_card_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CARD_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF v_card.status <> 'open' THEN
    RAISE EXCEPTION 'CARD_NOT_OPEN' USING ERRCODE = 'P0001';
  END IF;

  IF v_card.author_id = v_user_id THEN
    RAISE EXCEPTION 'CANNOT_JOIN_OWN_CARD' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.user_blocks ub
    WHERE (ub.blocker_id = v_user_id AND ub.blocked_id = v_card.author_id)
       OR (ub.blocker_id = v_card.author_id AND ub.blocked_id = v_user_id)
  ) THEN
    RAISE EXCEPTION 'USER_BLOCKED' USING ERRCODE = 'P0001';
  END IF;

  SELECT COUNT(*)::int INTO v_active_rooms
  FROM public.rooms
  WHERE status = 'active'
    AND (user_a_id = v_user_id OR user_b_id = v_user_id);

  SELECT COUNT(*)::int INTO v_open_cards
  FROM public.challenge_cards
  WHERE status = 'open'
    AND author_id = v_user_id;

  IF (v_active_rooms + v_open_cards) >= 2 THEN
    RAISE EXCEPTION 'ACTIVE_LIMIT_REACHED' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.challenge_cards
  SET status = 'matched'
  WHERE id = p_card_id;

  INSERT INTO public.rooms (
    card_id,
    user_a_id,
    user_b_id,
    mode,
    status
  )
  VALUES (
    p_card_id,
    v_card.author_id,
    v_user_id,
    v_card.mode,
    'active'
  )
  RETURNING id INTO v_room_id;

  RETURN v_room_id;
END;
$$;

REVOKE ALL ON FUNCTION public.join_challenge_card(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_challenge_card(uuid) TO authenticated;

-- ============================================================================
-- 5. Safety & Ghosting Fallback RPCs
-- ============================================================================

-- 5.1 report_and_close_room
CREATE OR REPLACE FUNCTION public.report_and_close_room(
  p_room_id uuid,
  p_reason text,
  p_should_block boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_partner_id uuid;
  v_clean_reason text := trim(coalesce(p_reason, ''));
  v_blocked boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  IF char_length(v_clean_reason) < 1 OR char_length(v_clean_reason) > 1000 THEN
    RAISE EXCEPTION 'INVALID_REASON' USING ERRCODE = 'P0001';
  END IF;

  SELECT *
  INTO v_room
  FROM public.rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF v_user_id IS DISTINCT FROM v_room.user_a_id
     AND v_user_id IS DISTINCT FROM v_room.user_b_id THEN
    RAISE EXCEPTION 'NOT_ROOM_PARTICIPANT' USING ERRCODE = 'P0001';
  END IF;

  v_partner_id := CASE
    WHEN v_room.user_a_id = v_user_id THEN v_room.user_b_id
    ELSE v_room.user_a_id
  END;

  INSERT INTO public.reports (
    room_id,
    reporter_id,
    reported_user_id,
    reason
  )
  VALUES (
    p_room_id,
    v_user_id,
    v_partner_id,
    v_clean_reason
  );

  UPDATE public.rooms
  SET
    status = 'reported',
    last_activity_at = now()
  WHERE id = p_room_id;

  IF COALESCE(p_should_block, false) AND v_partner_id IS NOT NULL THEN
    INSERT INTO public.user_blocks (blocker_id, blocked_id)
    VALUES (v_user_id, v_partner_id)
    ON CONFLICT (blocker_id, blocked_id) DO NOTHING;
    v_blocked := true;
  END IF;

  RETURN jsonb_build_object(
    'status', 'reported',
    'blocked', v_blocked
  );
END;
$$;

REVOKE ALL ON FUNCTION public.report_and_close_room(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_and_close_room(uuid, text, boolean) TO authenticated;

-- 5.2 switch_room_to_solo_win (allowed after 4 days of inactivity when caller completes own steps)
CREATE OR REPLACE FUNCTION public.switch_room_to_solo_win(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_my_total int := 0;
  v_my_incomplete int := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  SELECT *
  INTO v_room
  FROM public.rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF v_user_id IS DISTINCT FROM v_room.user_a_id
     AND v_user_id IS DISTINCT FROM v_room.user_b_id THEN
    RAISE EXCEPTION 'NOT_ROOM_PARTICIPANT' USING ERRCODE = 'P0001';
  END IF;

  IF v_room.status = 'solo_won' THEN
    RETURN jsonb_build_object(
      'status', 'solo_won',
      'round_number', v_room.round_number
    );
  END IF;

  IF v_room.status <> 'active' THEN
    RAISE EXCEPTION 'ROOM_NOT_ACTIVE' USING ERRCODE = 'P0001';
  END IF;

  IF v_room.last_activity_at > now() - interval '4 days' THEN
    RAISE EXCEPTION 'INACTIVITY_NOT_REACHED' USING ERRCODE = 'P0001';
  END IF;

  SELECT
    COUNT(*)::int,
    COUNT(*) FILTER (WHERE NOT is_completed)::int
  INTO v_my_total, v_my_incomplete
  FROM public.checklist_items
  WHERE room_id = p_room_id
    AND round_number = v_room.round_number
    AND owner_id = v_user_id
    AND is_approved = true;

  IF v_my_total < 1 OR v_my_incomplete > 0 THEN
    RAISE EXCEPTION 'CHECKLIST_INCOMPLETE' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  UPDATE public.profiles
  SET wins_count = wins_count + 1
  WHERE id = v_user_id;

  UPDATE public.rooms
  SET
    status = 'solo_won',
    last_activity_at = now()
  WHERE id = p_room_id;

  RETURN jsonb_build_object(
    'status', 'solo_won',
    'round_number', v_room.round_number
  );
END;
$$;

REVOKE ALL ON FUNCTION public.switch_room_to_solo_win(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.switch_room_to_solo_win(uuid) TO authenticated;

-- 5.3 release_room_to_board (archives inactive room to free active slot)
CREATE OR REPLACE FUNCTION public.release_room_to_board(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  SELECT *
  INTO v_room
  FROM public.rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF v_user_id IS DISTINCT FROM v_room.user_a_id
     AND v_user_id IS DISTINCT FROM v_room.user_b_id THEN
    RAISE EXCEPTION 'NOT_ROOM_PARTICIPANT' USING ERRCODE = 'P0001';
  END IF;

  IF v_room.status = 'archived' THEN
    RETURN jsonb_build_object('status', 'archived');
  END IF;

  IF v_room.status <> 'active' THEN
    RAISE EXCEPTION 'ROOM_NOT_ACTIVE' USING ERRCODE = 'P0001';
  END IF;

  IF v_room.last_activity_at > now() - interval '4 days' THEN
    RAISE EXCEPTION 'INACTIVITY_NOT_REACHED' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.rooms
  SET
    status = 'archived',
    last_activity_at = now()
  WHERE id = p_room_id;

  RETURN jsonb_build_object('status', 'archived');
END;
$$;

REVOKE ALL ON FUNCTION public.release_room_to_board(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.release_room_to_board(uuid) TO authenticated;

-- 5.4 record_room_nudge (24-hour per-room cooldown after 4-day inactivity)
CREATE OR REPLACE FUNCTION public.record_room_nudge(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_partner_id uuid;
  v_now timestamptz := now();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  SELECT *
  INTO v_room
  FROM public.rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF v_user_id IS DISTINCT FROM v_room.user_a_id
     AND v_user_id IS DISTINCT FROM v_room.user_b_id THEN
    RAISE EXCEPTION 'NOT_ROOM_PARTICIPANT' USING ERRCODE = 'P0001';
  END IF;

  IF v_room.status <> 'active' THEN
    RAISE EXCEPTION 'ROOM_NOT_ACTIVE' USING ERRCODE = 'P0001';
  END IF;

  IF v_room.last_activity_at > v_now - interval '4 days' THEN
    RAISE EXCEPTION 'INACTIVITY_NOT_REACHED' USING ERRCODE = 'P0001';
  END IF;

  IF v_room.last_nudged_at IS NOT NULL
     AND v_room.last_nudged_at > v_now - interval '24 hours' THEN
    RAISE EXCEPTION 'NUDGE_COOLDOWN' USING ERRCODE = 'P0001';
  END IF;

  v_partner_id := CASE
    WHEN v_room.user_a_id = v_user_id THEN v_room.user_b_id
    ELSE v_room.user_a_id
  END;

  UPDATE public.rooms
  SET last_nudged_at = v_now
  WHERE id = p_room_id;

  RETURN jsonb_build_object(
    'partner_id', v_partner_id,
    'last_nudged_at', v_now
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_room_nudge(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_room_nudge(uuid) TO authenticated;

-- 5.5 claim_message_email_slot (1-hour atomic throttle per room for new-message emails)
CREATE OR REPLACE FUNCTION public.claim_message_email_slot(p_room_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT *
  INTO v_room
  FROM public.rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND OR v_room.status <> 'active' THEN
    RETURN false;
  END IF;

  IF v_user_id IS DISTINCT FROM v_room.user_a_id
     AND v_user_id IS DISTINCT FROM v_room.user_b_id THEN
    RETURN false;
  END IF;

  IF v_room.last_email_notified_at IS NOT NULL
     AND v_room.last_email_notified_at > now() - interval '1 hour' THEN
    RETURN false;
  END IF;

  UPDATE public.rooms
  SET last_email_notified_at = now()
  WHERE id = p_room_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_message_email_slot(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_message_email_slot(uuid) TO authenticated;
