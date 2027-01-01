/**
 * Drop-In Client Matcher for fasalpanna.in/#tab=news (v3 — Pre-Wired to vtsbvpebwbacgrrybewz)
 * Reads ONLY 'approved' campaigns (enforced by Supabase RLS) and renders into vacant card space (<35 words).
 * Logs viewport dwell > 1.5s impressions via IntersectionObserver + RPC track_promo_event.
 */
window.FasalPannaNewsSlots = (function () {
  const DEFAULT_SUPABASE_URL = "https://vtsbvpebwbacgrrybewz.supabase.co";
  const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_m3xss_BNMrxvNK8DhVpQsQ_nRCjCgtI";

  let cachedInline = [];
  let cachedInterstitial = [];
  let sbClient = null;
  let loggedImpressions = new Set();
  let dwellTimer = null;
  let observer = null;

  async function init({ supabaseClient = null, wordThreshold = 35 } = {}) {
    window.__fpWordThreshold = wordThreshold;

    if (supabaseClient) {
      sbClient = supabaseClient;
    } else if (window.supabase && typeof window.supabase.createClient === "function") {
      sbClient = window.supabase.createClient(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_ANON_KEY);
    }

    if (!sbClient) return;

    const { data, error } = await sbClient
      .from("news_promo_slots")
      .select("id, slot_mode, theme_accent, badge_label, meta_strip, title, subtitle, thumb_url, cta_label, cta_url, target_desks, target_states, target_districts, priority")
      .eq("status", "approved")
      .order("priority", { ascending: false });

    if (!error && Array.isArray(data)) {
      cachedInline = data.filter((x) => x.slot_mode === "vacant_inline");
      cachedInterstitial = data.filter((x) => x.slot_mode === "interstitial_card");
    }
  }

  function ensureDomMount(containerEl) {
    let strip = containerEl.querySelector("#fp-vacant-promo");
    if (strip) return strip;

    strip = document.createElement("aside");
    strip.id = "fp-vacant-promo";
    strip.className = "fp-promo-strip";
    strip.setAttribute("aria-label", "Sponsored Agri Event");
    strip.hidden = true;
    strip.innerHTML = `
      <img class="fp-promo-thumb" alt="Partner logo" loading="lazy" />
      <div class="fp-promo-content">
        <div class="fp-promo-top-row">
          <span class="fp-promo-badge"></span>
          <span class="fp-promo-meta"></span>
          <span class="fp-promo-tag">Partner</span>
        </div>
        <h4 class="fp-promo-title"></h4>
        <p class="fp-promo-sub"></p>
      </div>
      <a class="fp-promo-cta" target="_blank" rel="noopener noreferrer"></a>
    `;

    const impactEl = containerEl.querySelector(".fp-impact-bar");
    if (impactEl) {
      containerEl.insertBefore(strip, impactEl);
    } else {
      containerEl.appendChild(strip);
    }
    return strip;
  }

  function trackImpressionAfterDwell(strip, slotId) {
    if (!sbClient || loggedImpressions.has(slotId)) return;
    if (observer) observer.disconnect();
    clearTimeout(dwellTimer);

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            dwellTimer = setTimeout(() => {
              if (!loggedImpressions.has(slotId)) {
                loggedImpressions.add(slotId);
                sbClient.rpc("track_promo_event", { p_slot_id: slotId, p_event: "impression" });
              }
            }, 1500);
          } else {
            clearTimeout(dwellTimer);
          }
        });
      },
      { threshold: 0.65 }
    );
    observer.observe(strip);
  }

  function renderForArticle({ containerEl, articleWordCount, activeDesk = "ALL", userState = "ALL", userDistrict = "ALL" }) {
    if (!containerEl) return;
    const strip = ensureDomMount(containerEl);
    const threshold = window.__fpWordThreshold || 35;

    if (articleWordCount >= threshold || cachedInline.length === 0) {
      strip.hidden = true;
      return;
    }

    const match = cachedInline.find((p) => {
      const deskOk = p.target_desks.includes("ALL") || p.target_desks.includes(activeDesk);
      const stateOk = p.target_states.includes("ALL") || p.target_states.includes(userState);
      const distOk = p.target_districts.includes("ALL") || p.target_districts.includes(userDistrict);
      return deskOk && stateOk && distOk;
    });

    if (!match) {
      strip.hidden = true;
      return;
    }

    strip.className = "fp-promo-strip theme-" + (match.theme_accent || "emerald");
    strip.querySelector(".fp-promo-thumb").src = match.thumb_url;
    strip.querySelector(".fp-promo-badge").textContent = match.badge_label;
    strip.querySelector(".fp-promo-meta").textContent = match.meta_strip;
    strip.querySelector(".fp-promo-title").textContent = match.title;
    strip.querySelector(".fp-promo-sub").textContent = match.subtitle;

    const cta = strip.querySelector(".fp-promo-cta");
    cta.textContent = match.cta_label;
    cta.href = match.cta_url;
    cta.onclick = () => {
      if (sbClient) {
        sbClient.rpc("track_promo_event", { p_slot_id: match.id, p_event: "click" });
      }
    };

    strip.hidden = false;
    trackImpressionAfterDwell(strip, match.id);
  }

  function getInterstitialCards() {
    return cachedInterstitial.slice();
  }

  return { init, renderForArticle, getInterstitialCards };
})();
