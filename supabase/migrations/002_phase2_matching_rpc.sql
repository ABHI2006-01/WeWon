-- WeWon — Phase 2 Migration: Open Board View, 2-Active-Item Cap & Atomic Matching RPC
-- Safe to paste and run once in the Supabase SQL Editor after 001_initial_schema.sql.

-- ============================================================================
-- 1. Upgrade Layer-1 Safe View for Open Board (never exposes private_details)
-- ============================================================================
-- Keeps the exact original 7 columns from 001_initial_schema.sql in order and
-- appends author_alias + author_avatar_seed for single-query Open Board loading.
-- Still intentionally owned by the migration role (security_invoker = false) so
-- authenticated users never receive direct SELECT access to challenge_cards.private_details.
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
WHERE c.status = 'open';

REVOKE ALL ON public.public_open_board_cards FROM PUBLIC, anon;
GRANT SELECT ON public.public_open_board_cards TO authenticated;

-- ============================================================================
-- 2. Database-Level 2-Active-Item Cap Trigger (open cards + active rooms < 2)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.enforce_active_item_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_active_rooms int;
  v_open_cards int;
BEGIN
  IF NEW.status <> 'open' THEN
    RETURN NEW;
  END IF;

  -- Serialize concurrent inserts/joins for this user by locking their profile row.
  PERFORM 1
  FROM public.profiles
  WHERE id = NEW.author_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  SELECT COUNT(*)::int INTO v_active_rooms
  FROM public.rooms
  WHERE status = 'active'
    AND (user_a_id = NEW.author_id OR user_b_id = NEW.author_id);

  SELECT COUNT(*)::int INTO v_open_cards
  FROM public.challenge_cards
  WHERE status = 'open'
    AND author_id = NEW.author_id;

  IF (v_active_rooms + v_open_cards) >= 2 THEN
    RAISE EXCEPTION 'ACTIVE_LIMIT_REACHED' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_active_item_cap() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_active_item_cap ON public.challenge_cards;
CREATE TRIGGER trg_enforce_active_item_cap
  BEFORE INSERT ON public.challenge_cards
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_active_item_cap();

-- ============================================================================
-- 3. RPC: create_challenge_card (validated, returns public columns ONLY)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_challenge_card(
  p_public_headline text,
  p_private_details text,
  p_tags text[],
  p_mode text
)
RETURNS TABLE (
  id uuid,
  author_id uuid,
  public_headline text,
  tags text[],
  mode text,
  status text,
  created_at timestamptz,
  author_alias text,
  author_avatar_seed text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_headline text := trim(coalesce(p_public_headline, ''));
  v_details text := trim(coalesce(p_private_details, ''));
  v_allowed_tags text[] := ARRAY[
    'Stress',
    'Career',
    'Study',
    'Relationships',
    'Habits',
    'Loneliness',
    'Overthinking',
    'Other'
  ];
  v_clean_tags text[];
  v_profile_alias text;
  v_profile_seed text;
  v_inserted public.challenge_cards%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  IF char_length(v_headline) < 1 OR char_length(v_headline) > 120 THEN
    RAISE EXCEPTION 'INVALID_HEADLINE' USING ERRCODE = 'P0001';
  END IF;

  IF char_length(v_details) < 1 THEN
    RAISE EXCEPTION 'INVALID_DETAILS' USING ERRCODE = 'P0001';
  END IF;

  IF p_mode NOT IN ('healer', 'ally') THEN
    RAISE EXCEPTION 'INVALID_MODE' USING ERRCODE = 'P0001';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT t ORDER BY t), ARRAY[]::text[])
  INTO v_clean_tags
  FROM unnest(COALESCE(p_tags, ARRAY[]::text[])) AS t
  WHERE t = ANY(v_allowed_tags);

  IF cardinality(v_clean_tags) < 1 OR cardinality(v_clean_tags) > 3 THEN
    RAISE EXCEPTION 'INVALID_TAGS' USING ERRCODE = 'P0001';
  END IF;

  -- Lock caller's profile row to serialize concurrent posts/joins.
  SELECT p.alias, p.avatar_seed
  INTO v_profile_alias, v_profile_seed
  FROM public.profiles p
  WHERE p.id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  -- trg_enforce_active_item_cap also enforces active_rooms + open_cards < 2.
  INSERT INTO public.challenge_cards (
    author_id,
    public_headline,
    private_details,
    tags,
    mode,
    status
  )
  VALUES (
    v_user_id,
    v_headline,
    v_details,
    v_clean_tags,
    p_mode,
    'open'
  )
  RETURNING * INTO v_inserted;

  RETURN QUERY
  SELECT
    v_inserted.id,
    v_inserted.author_id,
    v_inserted.public_headline,
    v_inserted.tags,
    v_inserted.mode,
    v_inserted.status,
    v_inserted.created_at,
    v_profile_alias,
    v_profile_seed;
END;
$$;

REVOKE ALL ON FUNCTION public.create_challenge_card(text, text, text[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_challenge_card(text, text, text[], text) TO authenticated;

-- ============================================================================
-- 4. RPC: join_challenge_card (atomic FOR UPDATE matching -> returns room_id)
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
