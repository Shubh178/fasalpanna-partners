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
