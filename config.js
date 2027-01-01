/**
 * Fasal Panna Partner Portal & 3-Month Pan-India Agri-Events Agent (v5)
 * Pre-wired to Fasal Panna Production Supabase Project (vtsbvpebwbacgrrybewz).
 *
 * SECURITY NOTE:
 * Approver Passkey and optional Gemini API Key are NEVER stored in this file.
 * Approver verification runs server-side in PostgreSQL via SECURITY DEFINER RPCs.
 */
window.FP_PARTNER_CONFIG = {
  SUPABASE_URL: "https://vtsbvpebwbacgrrybewz.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_m3xss_BNMrxvNK8DhVpQsQ_nRCjCgtI",
  STORAGE_BUCKET: "fasal-media",
  STORAGE_FOLDER: "news-promos",
  VACANT_WORD_THRESHOLD: 35,
  INTERSTITIAL_INTERVAL: 6,
  EVENTS_WINDOW_DAYS: 90,
  FREE_LIST_PRIORITY: 5,
  PAID_SPONSOR_PRIORITY: 25,
  MAIN_APP_NEWS_URL: "https://fasalpanna.in/#tab=news"
};
