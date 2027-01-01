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
