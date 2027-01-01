/**
 * Fasal Panna Partner Portal, 3M Pan-India Events Agent & Visual Rate Card (v6 — Mobile & Desktop Responsive)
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
  TAKEOVER_PRIORITY: 40,
  RATE_SPRINT_15D: "₹4,999",
  RATE_TAKEOVER_30D: "₹11,999",
  PARTNER_DESK_EMAIL: "partners@fasalpanna.in",
  MAIN_APP_NEWS_URL: "https://fasalpanna.in/#tab=news",
  PORTAL_BASE_URL: "https://partners.fasalpanna.in/"
};
