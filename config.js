/**
 * Fasal Panna Partner Portal & 60w News Promo Slot Configuration (v2 — Gated Portal Approval)
 * Update SUPABASE_URL and SUPABASE_ANON_KEY for live database + storage sync.
 *
 * SECURITY NOTE:
 * Do NOT store your Approver Passkey in this file.
 * Live approval verification runs server-side in PostgreSQL via `supabase/schema.sql`
 * using either your bcrypt-hashed Approver Passkey or an allowlisted Supabase Auth email.
 */
window.FP_PARTNER_CONFIG = {
  SUPABASE_URL: "",          // e.g. "https://xyzcompany.supabase.co"
  SUPABASE_ANON_KEY: "",     // Public anon key (protected by RLS + SECURITY DEFINER RPCs)
  STORAGE_BUCKET: "fasal-media",
  STORAGE_FOLDER: "news-promos",
  VACANT_WORD_THRESHOLD: 35, // Render inline strip only when story < 35 words
  INTERSTITIAL_INTERVAL: 6,  // Inject standalone card every Nth swipe card
  MAIN_APP_NEWS_URL: "https://fasalpanna.in/#tab=news"
};
