-- WeWon — Phase 3 Migration: Realtime Publication, Rounds, Gratitude Notes & Win RPCs
-- Safe to paste and run once in the Supabase SQL Editor after 001 and 002 migrations.

-- ============================================================================
-- 1. Round Tracking & Gratitude Notes
-- ============================================================================

ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS round_number int NOT NULL DEFAULT 1 CHECK (round_number >= 1);

ALTER TABLE public.checklist_items
  ADD COLUMN IF NOT EXISTS round_number int NOT NULL DEFAULT 1 CHECK (round_number >= 1);

CREATE INDEX IF NOT EXISTS idx_checklist_items_room_round_owner
  ON public.checklist_items (room_id, round_number, owner_id);

CREATE TABLE IF NOT EXISTS public.gratitude_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  round_number int NOT NULL DEFAULT 1 CHECK (round_number >= 1),
  note text NOT NULL CHECK (char_length(trim(note)) > 0 AND char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_gratitude_notes_room_author_round
  ON public.gratitude_notes (room_id, author_id, round_number);

CREATE INDEX IF NOT EXISTS idx_gratitude_notes_room_id
  ON public.gratitude_notes (room_id);

-- RLS & least-privilege grants for gratitude_notes
REVOKE ALL ON public.gratitude_notes FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.gratitude_notes TO authenticated;

ALTER TABLE public.gratitude_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gratitude_notes_select_participants" ON public.gratitude_notes;
CREATE POLICY "gratitude_notes_select_participants"
  ON public.gratitude_notes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = gratitude_notes.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "gratitude_notes_insert_own" ON public.gratitude_notes;
CREATE POLICY "gratitude_notes_insert_own"
  ON public.gratitude_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = gratitude_notes.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "gratitude_notes_update_own" ON public.gratitude_notes;
CREATE POLICY "gratitude_notes_update_own"
  ON public.gratitude_notes
  FOR UPDATE
  TO authenticated
  USING (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = gratitude_notes.room_id
        AND (r.user_a_id = auth.uid() OR r.user_b_id = auth.uid())
    )
  )
  WITH CHECK (author_id = auth.uid());

-- ============================================================================
-- 2. Restrict Direct Client Updates on rooms to last_activity_at Only
-- ============================================================================
-- Win confirmation flags, status='won', round_number, and wins_count MUST only
-- change atomically inside SECURITY DEFINER RPCs below.
REVOKE UPDATE ON public.rooms FROM authenticated;
GRANT UPDATE (last_activity_at) ON public.rooms TO authenticated;

-- ============================================================================
-- 3. Supabase Realtime Publication & DELETE Replica Identity
-- ============================================================================

ALTER TABLE public.checklist_items REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'checklist_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.checklist_items;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'rooms'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
  END IF;
END;
$$;

-- ============================================================================
-- 4. Atomic RPC: confirm_room_win(p_room_id uuid)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.confirm_room_win(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_a_total int := 0;
  v_a_incomplete int := 0;
  v_b_total int := 0;
  v_b_incomplete int := 0;
  v_a_confirmed boolean;
  v_b_confirmed boolean;
  v_new_status text;
  v_both_won boolean := false;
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

  -- Idempotent return if the room is already marked won (no double increment).
  IF v_room.status = 'won' THEN
    RETURN jsonb_build_object(
      'status', v_room.status,
      'round_number', v_room.round_number,
      'user_a_confirmed_win', v_room.user_a_confirmed_win,
      'user_b_confirmed_win', v_room.user_b_confirmed_win,
      'both_won', true
    );
  END IF;

  IF v_room.status <> 'active' THEN
    RAISE EXCEPTION 'ROOM_NOT_ACTIVE' USING ERRCODE = 'P0001';
  END IF;

  -- Verify 100% completion of approved checklist items for the current round.
  SELECT
    COUNT(*) FILTER (WHERE owner_id = v_room.user_a_id)::int,
    COUNT(*) FILTER (WHERE owner_id = v_room.user_a_id AND NOT is_completed)::int,
    COUNT(*) FILTER (WHERE owner_id = v_room.user_b_id)::int,
    COUNT(*) FILTER (WHERE owner_id = v_room.user_b_id AND NOT is_completed)::int
  INTO v_a_total, v_a_incomplete, v_b_total, v_b_incomplete
  FROM public.checklist_items
  WHERE room_id = p_room_id
    AND round_number = v_room.round_number
    AND is_approved = true;

  IF v_room.mode = 'ally' THEN
    IF v_a_total < 1 OR v_b_total < 1 OR v_a_incomplete > 0 OR v_b_incomplete > 0 THEN
      RAISE EXCEPTION 'CHECKLIST_INCOMPLETE' USING ERRCODE = 'P0001';
    END IF;
  ELSE
    -- Healer mode: seeker (user_a_id, the card author) must complete 100% of their approved steps.
    IF v_a_total < 1 OR v_a_incomplete > 0 THEN
      RAISE EXCEPTION 'CHECKLIST_INCOMPLETE' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  v_a_confirmed := v_room.user_a_confirmed_win OR (v_user_id = v_room.user_a_id);
  v_b_confirmed := v_room.user_b_confirmed_win OR (v_user_id = v_room.user_b_id);

  IF v_a_confirmed AND v_b_confirmed THEN
    v_new_status := 'won';
    v_both_won := true;

    -- Deadlock-free lock ordering on both participant profiles before incrementing wins_count.
    PERFORM 1
    FROM public.profiles
    WHERE id IN (v_room.user_a_id, v_room.user_b_id)
    ORDER BY id
    FOR UPDATE;

    UPDATE public.profiles
    SET wins_count = wins_count + 1
    WHERE id IN (v_room.user_a_id, v_room.user_b_id);
  ELSE
    v_new_status := 'active';
  END IF;

  UPDATE public.rooms
  SET
    user_a_confirmed_win = v_a_confirmed,
    user_b_confirmed_win = v_b_confirmed,
    status = v_new_status,
    last_activity_at = now()
  WHERE id = p_room_id;

  RETURN jsonb_build_object(
    'status', v_new_status,
    'round_number', v_room.round_number,
    'user_a_confirmed_win', v_a_confirmed,
    'user_b_confirmed_win', v_b_confirmed,
    'both_won', v_both_won
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_room_win(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_room_win(uuid) TO authenticated;

-- ============================================================================
-- 5. Atomic RPC: start_next_round(p_room_id uuid)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.start_next_round(p_room_id uuid)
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

  -- Idempotent if partner already triggered Round 2 simultaneously.
  IF v_room.status = 'active' THEN
    RETURN jsonb_build_object(
      'status', v_room.status,
      'round_number', v_room.round_number,
      'user_a_confirmed_win', v_room.user_a_confirmed_win,
      'user_b_confirmed_win', v_room.user_b_confirmed_win
    );
  END IF;

  IF v_room.status <> 'won' THEN
    RAISE EXCEPTION 'ROUND_NOT_WON' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.rooms
  SET
    status = 'active',
    user_a_confirmed_win = false,
    user_b_confirmed_win = false,
    round_number = v_room.round_number + 1,
    last_activity_at = now()
  WHERE id = p_room_id
  RETURNING * INTO v_room;

  RETURN jsonb_build_object(
    'status', v_room.status,
    'round_number', v_room.round_number,
    'user_a_confirmed_win', v_room.user_a_confirmed_win,
    'user_b_confirmed_win', v_room.user_b_confirmed_win
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_next_round(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_next_round(uuid) TO authenticated;
