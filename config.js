/**
 * Fasal Panna Partner Portal & 60w News Promo Slot Configuration (v3 — Ready-to-Upload)
 * Pre-wired to Fasal Panna Production Supabase Project (vtsbvpebwbacgrrybewz).
 *
 * SECURITY NOTE:
 * Approver Passkey is NEVER stored here. Verification runs server-side in PostgreSQL
 * via `admin_list_promo_slots` and `admin_moderate_promo_slot` RPCs.
 */
window.FP_PARTNER_CONFIG = {
  SUPABASE_URL: "https://vtsbvpebwbacgrrybewz.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_m3xss_BNMrxvNK8DhVpQsQ_nRCjCgtI",
  STORAGE_BUCKET: "fasal-media",
  STORAGE_FOLDER: "news-promos",
  VACANT_WORD_THRESHOLD: 35, // Render inline strip only when story < 35 words
  INTERSTITIAL_INTERVAL: 6,  // Inject standalone card every Nth swipe card
  MAIN_APP_NEWS_URL: "https://fasalpanna.in/#tab=news"
};
