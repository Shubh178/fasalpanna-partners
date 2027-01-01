-- ============================================================================
-- Fasal Panna Partner Portal (v2) — Built-In Gated Approval Schema
-- Idempotent migration: safe to run on a fresh project or over v1 schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Core Structured Promo Slots Table
CREATE TABLE IF NOT EXISTS public.news_promo_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  partner_org TEXT NOT NULL,
  contact_phone TEXT,
  campaign_type TEXT NOT NULL CHECK (campaign_type IN ('event', 'fair', 'sponsorship', 'fpo_notice')),
  slot_mode TEXT NOT NULL DEFAULT 'vacant_inline' CHECK (slot_mode IN ('vacant_inline', 'interstitial_card')),
  theme_accent TEXT NOT NULL DEFAULT 'emerald' CHECK (theme_accent IN ('emerald', 'amber', 'slate')),

  badge_label VARCHAR(24) NOT NULL,
  meta_strip VARCHAR(42) NOT NULL,
  title VARCHAR(60) NOT NULL,
  subtitle VARCHAR(95) NOT NULL,
  thumb_url TEXT NOT NULL,
  cta_label VARCHAR(16) NOT NULL DEFAULT 'Details ↗',
  cta_url TEXT NOT NULL,

  target_desks TEXT[] NOT NULL DEFAULT '{ALL}',
  target_states TEXT[] NOT NULL DEFAULT '{ALL}',
  target_districts TEXT[] NOT NULL DEFAULT '{ALL}',

  status TEXT NOT NULL DEFAULT 'pending',
  priority INT NOT NULL DEFAULT 10,
  reviewer_note TEXT,
  approved_at TIMESTAMPTZ,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ends_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days'),

  impressions_count BIGINT NOT NULL DEFAULT 0,
  clicks_count BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure v2 columns & status check constraint exist if upgrading from v1
ALTER TABLE public.news_promo_slots ADD COLUMN IF NOT EXISTS reviewer_note TEXT;
ALTER TABLE public.news_promo_slots ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE public.news_promo_slots DROP CONSTRAINT IF EXISTS news_promo_slots_status_check;
ALTER TABLE public.news_promo_slots
  ADD CONSTRAINT news_promo_slots_status_check
  CHECK (status IN ('pending', 'approved', 'paused', 'rejected', 'expired'));

CREATE INDEX IF NOT EXISTS idx_news_promo_active
  ON public.news_promo_slots (status, starts_at, ends_at, priority DESC);

-- ============================================================================
-- 2. PARTNER PORTAL APPROVER CREDENTIALS (LOCKED FROM PUBLIC & REGULAR USERS)
-- ============================================================================

-- Option A: Allowlisted Supabase Auth Emails (prevents regular logged-in app users from approving)
CREATE TABLE IF NOT EXISTS public.portal_approvers (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.portal_approvers ENABLE ROW LEVEL SECURITY;
-- Zero public policies: readable/writable only by SQL Editor & SECURITY DEFINER RPCs

-- Option B: Bcrypt-Hashed Partner Portal Passkey (zero-setup approval directly in Partner Portal)
CREATE TABLE IF NOT EXISTS public.portal_approver_secret (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  passkey_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.portal_approver_secret ENABLE ROW LEVEL SECURITY;
-- Zero public policies: hash is completely invisible to anon/authenticated clients

-- Admin helper to set/rotate the Partner Portal Approver Passkey from SQL Editor ONLY
CREATE OR REPLACE FUNCTION public.set_portal_approver_passkey(p_new_passkey TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  INSERT INTO public.portal_approver_secret (id, passkey_hash, updated_at)
  VALUES (1, crypt(p_new_passkey, gen_salt('bf')), now())
  ON CONFLICT (id) DO UPDATE
    SET passkey_hash = crypt(p_new_passkey, gen_salt('bf')),
        updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.set_portal_approver_passkey(TEXT) FROM PUBLIC, anon, authenticated;

-- >>> IMPORTANT: CHANGE THIS PASSKEY BEFORE RUNNING IN PRODUCTION <<<
SELECT public.set_portal_approver_passkey('FP-Approve-2027!');

-- Optional: Add your admin email if you also want Supabase Email+Password unlock
-- INSERT INTO public.portal_approvers (email) VALUES ('your-admin-email@fasalpanna.in') ON CONFLICT DO NOTHING;

-- Internal verifier (not directly callable by clients)
CREATE OR REPLACE FUNCTION public.is_valid_portal_approver(p_passkey TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_hash TEXT;
  v_email TEXT;
BEGIN
  v_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  IF v_email <> '' AND EXISTS (
    SELECT 1 FROM public.portal_approvers WHERE lower(email) = v_email
  ) THEN
    RETURN TRUE;
  END IF;

  IF p_passkey IS NOT NULL AND length(trim(p_passkey)) > 0 THEN
    SELECT passkey_hash INTO v_hash FROM public.portal_approver_secret WHERE id = 1;
    IF v_hash IS NOT NULL AND crypt(p_passkey, v_hash) = v_hash THEN
      RETURN TRUE;
    END IF;
  END IF;

  RETURN FALSE;
END;
$$;

REVOKE ALL ON FUNCTION public.is_valid_portal_approver(TEXT) FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 3. ROW-LEVEL SECURITY ON news_promo_slots
-- ============================================================================
ALTER TABLE public.news_promo_slots ENABLE ROW LEVEL SECURITY;

-- Public readers on fasalpanna.in/#tab=news can ONLY read approved, active slots
DROP POLICY IF EXISTS "Public read active approved promos" ON public.news_promo_slots;
CREATE POLICY "Public read active approved promos"
  ON public.news_promo_slots
  FOR SELECT
  USING (
    status = 'approved'
    AND now() BETWEEN starts_at AND ends_at
  );

-- Public sponsors on partners.fasalpanna.in can ONLY insert 'pending' drafts
DROP POLICY IF EXISTS "Partner portal insert pending drafts" ON public.news_promo_slots;
CREATE POLICY "Partner portal insert pending drafts"
  ON public.news_promo_slots
  FOR INSERT
  WITH CHECK (
    status = 'pending'
    AND impressions_count = 0
    AND clicks_count = 0
  );

-- Remove overly broad v1 authenticated policy so regular app users cannot approve slots
DROP POLICY IF EXISTS "Authenticated admins full access" ON public.news_promo_slots;
DROP POLICY IF EXISTS "Allowlisted portal approvers full access" ON public.news_promo_slots;
CREATE POLICY "Allowlisted portal approvers full access"
  ON public.news_promo_slots
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.portal_approvers
      WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.portal_approvers
      WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

-- ============================================================================
-- 4. GATED PARTNER-PORTAL APPROVER RPCs (LIST & MODERATE)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_list_promo_slots(p_passkey TEXT DEFAULT NULL)
RETURNS SETOF public.news_promo_slots
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NOT public.is_valid_portal_approver(p_passkey) THEN
    RAISE EXCEPTION 'Unauthorized: Invalid Partner Portal approver credentials';
  END IF;

  RETURN QUERY
  SELECT *
  FROM public.news_promo_slots
  ORDER BY
    CASE status
      WHEN 'pending'  THEN 0
      WHEN 'approved' THEN 1
      WHEN 'paused'   THEN 2
      ELSE 3
    END,
    priority DESC,
    created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_list_promo_slots(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_moderate_promo_slot(
  p_slot_id UUID,
  p_action TEXT,
  p_passkey TEXT DEFAULT NULL,
  p_priority INT DEFAULT NULL,
  p_duration_days INT DEFAULT NULL,
  p_reviewer_note TEXT DEFAULT NULL
)
RETURNS public.news_promo_slots
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_row public.news_promo_slots;
BEGIN
  IF NOT public.is_valid_portal_approver(p_passkey) THEN
    RAISE EXCEPTION 'Unauthorized: Invalid Partner Portal approver credentials';
  END IF;

  IF p_action = 'delete' THEN
    DELETE FROM public.news_promo_slots WHERE id = p_slot_id RETURNING * INTO v_row;
    RETURN v_row;
  END IF;

  UPDATE public.news_promo_slots
  SET
    status = CASE
      WHEN p_action = 'approve' THEN 'approved'
      WHEN p_action = 'pause'   THEN 'paused'
      WHEN p_action = 'reject'  THEN 'rejected'
      ELSE status
    END,
    approved_at = CASE
      WHEN p_action = 'approve' THEN now()
      ELSE approved_at
    END,
    starts_at = CASE
      WHEN p_action = 'approve' AND starts_at > now() THEN now()
      ELSE starts_at
    END,
    ends_at = CASE
      WHEN p_duration_days IS NOT NULL AND p_duration_days > 0 THEN now() + (p_duration_days || ' days')::INTERVAL
      ELSE ends_at
    END,
    priority = COALESCE(p_priority, priority),
    reviewer_note = COALESCE(p_reviewer_note, reviewer_note)
  WHERE id = p_slot_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Campaign slot not found';
  END IF;

  RETURN v_row;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_moderate_promo_slot(UUID, TEXT, TEXT, INT, INT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 5. ZERO-LOGIN IMPRESSION & CLICK TELEMETRY + STORAGE UPLOAD POLICY
-- ============================================================================
CREATE OR REPLACE FUNCTION public.track_promo_event(p_slot_id UUID, p_event TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_event = 'impression' THEN
    UPDATE public.news_promo_slots
    SET impressions_count = impressions_count + 1
    WHERE id = p_slot_id AND status = 'approved';
  ELSIF p_event = 'click' THEN
    UPDATE public.news_promo_slots
    SET clicks_count = clicks_count + 1
    WHERE id = p_slot_id AND status = 'approved';
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_promo_event(UUID, TEXT) TO anon, authenticated;

DROP POLICY IF EXISTS "Partner logo upload news-promos" ON storage.objects;
CREATE POLICY "Partner logo upload news-promos"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'fasal-media'
    AND (storage.foldername(name))[1] = 'news-promos'
  );

-- ============================================================================
-- Optional In-Place URL & Copy Editor RPC for Partner Portal Approver Console
-- Preserves impressions_count & clicks_count when editing live approved slots
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_update_promo_slot(
  p_slot_id UUID,
  p_passkey TEXT DEFAULT NULL,
  p_cta_url TEXT DEFAULT NULL,
  p_cta_label TEXT DEFAULT NULL,
  p_title TEXT DEFAULT NULL,
  p_meta_strip TEXT DEFAULT NULL
)
RETURNS public.news_promo_slots
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_row public.news_promo_slots;
BEGIN
  IF NOT public.is_valid_portal_approver(p_passkey) THEN
    RAISE EXCEPTION 'Unauthorized: Invalid Partner Portal approver credentials';
  END IF;

  UPDATE public.news_promo_slots
  SET
    cta_url    = COALESCE(NULLIF(trim(p_cta_url), ''), cta_url),
    cta_label  = COALESCE(LEFT(NULLIF(trim(p_cta_label), ''), 16), cta_label),
    title      = COALESCE(LEFT(NULLIF(trim(p_title), ''), 60), title),
    meta_strip = COALESCE(LEFT(NULLIF(trim(p_meta_strip), ''), 42), meta_strip)
  WHERE id = p_slot_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Campaign slot not found';
  END IF;

  RETURN v_row;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_promo_slot(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- Fasal Panna Partner Portal (v5) — 3-Month Pan-India Agri-Events Radar Schema
-- Safe & Idempotent: Run in Supabase SQL Editor (Project: vtsbvpebwbacgrrybewz)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.agri_events_radar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key TEXT UNIQUE NOT NULL,
  title VARCHAR(60) NOT NULL,
  state_code VARCHAR(4) NOT NULL,
  city VARCHAR(32) NOT NULL,
  venue VARCHAR(48) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  entry_type VARCHAR(20) NOT NULL DEFAULT 'Free Entry',
  category TEXT NOT NULL DEFAULT 'fair' CHECK (category IN ('fair', 'machinery', 'horti', 'dairy', 'fpo')),
  organizer VARCHAR(60) NOT NULL,
  contact_phone VARCHAR(28) DEFAULT '',
  contact_email VARCHAR(64) DEFAULT '',
  official_url TEXT NOT NULL,
  value_hook VARCHAR(95) NOT NULL,
  target_desks TEXT[] NOT NULL DEFAULT '{ALL}',
  pipeline_status TEXT NOT NULL DEFAULT 'available' CHECK (pipeline_status IN ('available', 'free_listed', 'pitched', 'sponsored', 'archived')),
  source_tag VARCHAR(24) DEFAULT 'Radar',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agri_events_radar_window
  ON public.agri_events_radar (start_date, end_date, state_code);

ALTER TABLE public.agri_events_radar ENABLE ROW LEVEL SECURITY;

-- Public visitors & partners can browse upcoming 3-month events
DROP POLICY IF EXISTS "Public read upcoming agri events" ON public.agri_events_radar;
CREATE POLICY "Public read upcoming agri events"
  ON public.agri_events_radar
  FOR SELECT
  USING (pipeline_status <> 'archived');

-- Organizers / interns can suggest new events into 'available' state
DROP POLICY IF EXISTS "Public suggest upcoming agri events" ON public.agri_events_radar;
CREATE POLICY "Public suggest upcoming agri events"
  ON public.agri_events_radar
  FOR INSERT
  WITH CHECK (pipeline_status = 'available');

-- Approver RPC 1: Batch Upsert AI-Discovered Events & Auto-Prune Past Events
CREATE OR REPLACE FUNCTION public.admin_upsert_agri_events(
  p_passkey TEXT DEFAULT NULL,
  p_events JSONB DEFAULT '[]'::JSONB
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_item JSONB;
  v_count INT := 0;
BEGIN
  IF NOT public.is_valid_portal_approver(p_passkey) THEN
    RAISE EXCEPTION 'Unauthorized: Invalid Partner Portal approver credentials';
  END IF;

  -- Archive expired events automatically
  UPDATE public.agri_events_radar
  SET pipeline_status = 'archived', updated_at = now()
  WHERE end_date < CURRENT_DATE AND pipeline_status <> 'archived';

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_events)
  LOOP
    INSERT INTO public.agri_events_radar (
      event_key, title, state_code, city, venue, start_date, end_date,
      entry_type, category, organizer, contact_phone, contact_email,
      official_url, value_hook, source_tag, updated_at
    ) VALUES (
      v_item ->> 'event_key',
      LEFT(COALESCE(v_item ->> 'title', 'Agri Event'), 60),
      UPPER(LEFT(COALESCE(v_item ->> 'state_code', 'RJ'), 4)),
      LEFT(COALESCE(v_item ->> 'city', 'India'), 32),
      LEFT(COALESCE(v_item ->> 'venue', 'Exhibition Ground'), 48),
      (v_item ->> 'start_date')::DATE,
      (COALESCE(v_item ->> 'end_date', v_item ->> 'start_date'))::DATE,
      LEFT(COALESCE(v_item ->> 'entry_type', 'Free Entry'), 20),
      COALESCE(v_item ->> 'category', 'fair'),
      LEFT(COALESCE(v_item ->> 'organizer', 'Organizer'), 60),
      LEFT(COALESCE(v_item ->> 'contact_phone', ''), 28),
      LEFT(COALESCE(v_item ->> 'contact_email', ''), 64),
      COALESCE(v_item ->> 'official_url', 'https://fasalpanna.in/#tab=news'),
      LEFT(COALESCE(v_item ->> 'value_hook', 'Regional agricultural fair & exhibition.'), 95),
      LEFT(COALESCE(v_item ->> 'source_tag', 'AI Grounded'), 24),
      now()
    )
    ON CONFLICT (event_key) DO UPDATE SET
      start_date = EXCLUDED.start_date,
      end_date = EXCLUDED.end_date,
      official_url = EXCLUDED.official_url,
      updated_at = now();
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_upsert_agri_events(TEXT, JSONB) TO anon, authenticated;

-- Approver RPC 2: Update Pipeline CRM Status (available -> free_listed / pitched / sponsored)
CREATE OR REPLACE FUNCTION public.admin_set_event_pipeline_status(
  p_event_key TEXT,
  p_status TEXT,
  p_passkey TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NOT public.is_valid_portal_approver(p_passkey) THEN
    RAISE EXCEPTION 'Unauthorized: Invalid Partner Portal approver credentials';
  END IF;

  UPDATE public.agri_events_radar
  SET pipeline_status = p_status, updated_at = now()
  WHERE event_key = p_event_key;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_set_event_pipeline_status(TEXT, TEXT, TEXT) TO anon, authenticated;
