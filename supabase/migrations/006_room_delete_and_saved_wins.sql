-- WeWon — Migration 006: Permanent Saved Wins Archive & Delete Room RPC
-- 1) Snapshots completed shared & solo wins into public.saved_wins so wins and
--    gratitude notes persist permanently even after starting Round 2 OR deleting a room.
-- 2) Adds atomic delete_room(p_room_id) RPC so participants can delete a room cleanly
--    without ever losing saved wins or safety reports.
-- Safe and idempotent to paste and run in the Supabase SQL Editor after 001–005.

-- ============================================================================
-- 1. Permanent Saved Wins Table + Strict RLS & Grants
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.saved_wins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  room_id uuid, -- intentionally no FK cascade so deleting a room preserves saved wins
  round_number int NOT NULL DEFAULT 1 CHECK (round_number >= 1),
  mode text NOT NULL CHECK (mode IN ('healer', 'ally')),
  win_type text NOT NULL CHECK (win_type IN ('shared', 'solo')),
  headline text NOT NULL,
  partner_alias text NOT NULL,
  partner_avatar_seed text NOT NULL,
  steps_completed int NOT NULL DEFAULT 0 CHECK (steps_completed >= 0),
  my_note text,
  partner_note text,
  won_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT saved_wins_unique_user_room_round UNIQUE (user_id, room_id, round_number)
);

CREATE INDEX IF NOT EXISTS idx_saved_wins_user_won_at
  ON public.saved_wins (user_id, won_at DESC);

REVOKE ALL ON TABLE public.saved_wins FROM anon;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.saved_wins FROM authenticated;
GRANT SELECT ON TABLE public.saved_wins TO authenticated;
GRANT ALL ON TABLE public.saved_wins TO service_role;

ALTER TABLE public.saved_wins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "saved_wins_select_own" ON public.saved_wins;
CREATE POLICY "saved_wins_select_own"
  ON public.saved_wins
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Ensure DELETE events on public.rooms deliver old.id for live Realtime redirects.
ALTER TABLE public.rooms REPLICA IDENTITY FULL;

-- ============================================================================
-- 2. Internal Helper: _snapshot_room_win (called by SECURITY DEFINER RPCs)
-- ============================================================================
CREATE OR REPLACE FUNCTION public._snapshot_room_win(
  p_room_id uuid,
  p_win_type text,
  p_target_user_id uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_headline text;
  v_alias_a text;
  v_seed_a text;
  v_alias_b text;
  v_seed_b text;
  v_steps int := 0;
  v_note_a text;
  v_note_b text;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT c.public_headline
  INTO v_headline
  FROM public.challenge_cards c
  WHERE c.id = v_room.card_id;

  v_headline := COALESCE(NULLIF(trim(v_headline), ''), 'Shared challenge won');

  SELECT p.alias, p.avatar_seed
  INTO v_alias_a, v_seed_a
  FROM public.profiles p
  WHERE p.id = v_room.user_a_id;

  SELECT p.alias, p.avatar_seed
  INTO v_alias_b, v_seed_b
  FROM public.profiles p
  WHERE p.id = v_room.user_b_id;

  SELECT COUNT(*)::int INTO v_steps
  FROM public.checklist_items ci
  WHERE ci.room_id = p_room_id
    AND ci.round_number = v_room.round_number
    AND ci.is_approved = true
    AND ci.is_completed = true;

  SELECT g.note INTO v_note_a
  FROM public.gratitude_notes g
  WHERE g.room_id = p_room_id
    AND g.round_number = v_room.round_number
    AND g.author_id = v_room.user_a_id
  LIMIT 1;

  SELECT g.note INTO v_note_b
  FROM public.gratitude_notes g
  WHERE g.room_id = p_room_id
    AND g.round_number = v_room.round_number
    AND g.author_id = v_room.user_b_id
  LIMIT 1;

  -- Snapshot for user_a if included
  IF v_room.user_a_id IS NOT NULL
     AND (p_target_user_id IS NULL OR p_target_user_id = v_room.user_a_id) THEN
    INSERT INTO public.saved_wins (
      user_id, room_id, round_number, mode, win_type, headline,
      partner_alias, partner_avatar_seed, steps_completed,
      my_note, partner_note, won_at
    )
    VALUES (
      v_room.user_a_id,
      v_room.id,
      v_room.round_number,
      v_room.mode,
      p_win_type,
      v_headline,
      COALESCE(v_alias_b, 'DeletedUser'),
      COALESCE(v_seed_b, 'deleted-user'),
      v_steps,
      v_note_a,
      v_note_b,
      COALESCE(v_room.last_activity_at, now())
    )
    ON CONFLICT (user_id, room_id, round_number) DO UPDATE
    SET
      steps_completed = GREATEST(public.saved_wins.steps_completed, EXCLUDED.steps_completed),
      my_note = COALESCE(EXCLUDED.my_note, public.saved_wins.my_note),
      partner_note = COALESCE(EXCLUDED.partner_note, public.saved_wins.partner_note);
  END IF;

  -- Snapshot for user_b if included
  IF v_room.user_b_id IS NOT NULL
     AND (p_target_user_id IS NULL OR p_target_user_id = v_room.user_b_id) THEN
    INSERT INTO public.saved_wins (
      user_id, room_id, round_number, mode, win_type, headline,
      partner_alias, partner_avatar_seed, steps_completed,
      my_note, partner_note, won_at
    )
    VALUES (
      v_room.user_b_id,
      v_room.id,
      v_room.round_number,
      v_room.mode,
      p_win_type,
      v_headline,
      COALESCE(v_alias_a, 'DeletedUser'),
      COALESCE(v_seed_a, 'deleted-user'),
      v_steps,
      v_note_b,
      v_note_a,
      COALESCE(v_room.last_activity_at, now())
    )
    ON CONFLICT (user_id, room_id, round_number) DO UPDATE
    SET
      steps_completed = GREATEST(public.saved_wins.steps_completed, EXCLUDED.steps_completed),
      my_note = COALESCE(EXCLUDED.my_note, public.saved_wins.my_note),
      partner_note = COALESCE(EXCLUDED.partner_note, public.saved_wins.partner_note);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public._snapshot_room_win(uuid, text, uuid) FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 3. Backfill Already-Won & Solo-Won Rooms into public.saved_wins
-- ============================================================================
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT id, status
    FROM public.rooms
    WHERE status IN ('won', 'solo_won')
  LOOP
    IF r.status = 'won' THEN
      PERFORM public._snapshot_room_win(r.id, 'shared', NULL);
    ELSE
      PERFORM public._snapshot_room_win(r.id, 'solo', NULL);
    END IF;
  END LOOP;
END;
$$;

-- ============================================================================
-- 4. Update confirm_room_win & switch_room_to_solo_win to Snapshot Saved Wins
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

  IF v_room.status = 'won' THEN
    PERFORM public._snapshot_room_win(p_room_id, 'shared', NULL);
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
    IF v_a_total < 1 OR v_a_incomplete > 0 THEN
      RAISE EXCEPTION 'CHECKLIST_INCOMPLETE' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  v_a_confirmed := v_room.user_a_confirmed_win OR (v_user_id = v_room.user_a_id);
  v_b_confirmed := v_room.user_b_confirmed_win OR (v_user_id = v_room.user_b_id);

  IF v_a_confirmed AND v_b_confirmed THEN
    v_new_status := 'won';
    v_both_won := true;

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

  IF v_both_won THEN
    PERFORM public._snapshot_room_win(p_room_id, 'shared', NULL);
  END IF;

  RETURN jsonb_build_object(
    'status', v_new_status,
    'round_number', v_room.round_number,
    'user_a_confirmed_win', v_a_confirmed,
    'user_b_confirmed_win', v_b_confirmed,
    'both_won', v_both_won
  );
END;
$$;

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
    PERFORM public._snapshot_room_win(p_room_id, 'solo', v_user_id);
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

  PERFORM public._snapshot_room_win(p_room_id, 'solo', v_user_id);

  RETURN jsonb_build_object(
    'status', 'solo_won',
    'round_number', v_room.round_number
  );
END;
$$;

-- ============================================================================
-- 5. RPC: save_win_gratitude_note (persists note in gratitude_notes & saved_wins)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.save_win_gratitude_note(
  p_room_id uuid,
  p_round_number int,
  p_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_partner_id uuid;
  v_clean_note text := trim(coalesce(p_note, ''));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  IF char_length(v_clean_note) < 1 OR char_length(v_clean_note) > 500 THEN
    RAISE EXCEPTION 'INVALID_NOTE' USING ERRCODE = 'P0001';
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

  INSERT INTO public.gratitude_notes (room_id, author_id, round_number, note)
  VALUES (p_room_id, v_user_id, p_round_number, v_clean_note)
  ON CONFLICT (room_id, author_id, round_number) DO UPDATE
  SET note = EXCLUDED.note;

  -- Ensure snapshot exists if this room round was won.
  IF v_room.status = 'won' THEN
    PERFORM public._snapshot_room_win(p_room_id, 'shared', NULL);
  ELSIF v_room.status = 'solo_won' THEN
    PERFORM public._snapshot_room_win(p_room_id, 'solo', v_user_id);
  END IF;

  -- Mirror into saved_wins for both author (my_note) and partner (partner_note).
  UPDATE public.saved_wins
  SET my_note = v_clean_note
  WHERE user_id = v_user_id
    AND room_id = p_room_id
    AND round_number = p_round_number;

  v_partner_id := CASE
    WHEN v_room.user_a_id = v_user_id THEN v_room.user_b_id
    ELSE v_room.user_a_id
  END;

  IF v_partner_id IS NOT NULL THEN
    UPDATE public.saved_wins
    SET partner_note = v_clean_note
    WHERE user_id = v_partner_id
      AND room_id = p_room_id
      AND round_number = p_round_number;
  END IF;
END;
$$;

-- ============================================================================
-- 6. RPC: delete_room (preserves saved_wins & safety reports)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.delete_room(p_room_id uuid)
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

  -- Always preserve completed wins before removing the room row.
  IF v_room.status = 'won' THEN
    PERFORM public._snapshot_room_win(p_room_id, 'shared', NULL);
  ELSIF v_room.status = 'solo_won' THEN
    PERFORM public._snapshot_room_win(p_room_id, 'solo', NULL);
  END IF;

  -- Mark linked card closed so it never stays stuck in 'matched'.
  IF v_room.card_id IS NOT NULL THEN
    UPDATE public.challenge_cards
    SET status = 'closed'
    WHERE id = v_room.card_id
      AND status = 'matched';
  END IF;

  -- Delete room (cascades messages, checklist_items, gratitude_notes; reports.room_id -> NULL; saved_wins preserved!).
  DELETE FROM public.rooms
  WHERE id = p_room_id;

  RETURN jsonb_build_object(
    'deleted', true,
    'room_id', p_room_id
  );
END;
$$;

-- ============================================================================
-- 7. Grants & PostgREST Reload
-- ============================================================================
REVOKE ALL ON FUNCTION public.confirm_room_win(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_room_win(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.switch_room_to_solo_win(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.switch_room_to_solo_win(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.save_win_gratitude_note(uuid, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_win_gratitude_note(uuid, int, text) TO authenticated;

REVOKE ALL ON FUNCTION public.delete_room(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_room(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
