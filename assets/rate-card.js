/**
 * Fasal Panna Partner Portal (v6) — Visual Sponsor Rate Card & Printable 1-Page Media Kit
 * Deep-linkable at https://partners.fasalpanna.in/#rates
 */
(function initFasalPannaRateCard() {
  const cfg = Object.assign(
    {
      RATE_SPRINT_15D: "₹4,999",
      RATE_TAKEOVER_30D: "₹11,999",
      FREE_LIST_PRIORITY: 5,
      PAID_SPONSOR_PRIORITY: 25,
      TAKEOVER_PRIORITY: 40
    },
    window.FP_PARTNER_CONFIG || {}
  );

  const STATES = [
    { code: "RJ", name: "Rajasthan", hi: "राजस्थान" },
    { code: "MP", name: "Madhya Pradesh", hi: "मध्य प्रदेश" },
    { code: "MH", name: "Maharashtra", hi: "महाराष्ट्र" },
    { code: "UP", name: "Uttar Pradesh", hi: "उत्तर प्रदेश" },
    { code: "DL", name: "Delhi / NCR", hi: "दिल्ली / एनसीआर" },
    { code: "GJ", name: "Gujarat", hi: "गुजरात" },
    { code: "PB", name: "Punjab", hi: "पंजाब" },
    { code: "HR", name: "Haryana", hi: "हरियाणा" },
    { code: "BR", name: "Bihar", hi: "बिहार" },
    { code: "KA", name: "Karnataka", hi: "कर्नाटक" },
    { code: "TG", name: "Telangana", hi: "तेलंगाना" },
    { code: "TN", name: "Tamil Nadu", hi: "तमिलनाडु" },
    { code: "CG", name: "Chhattisgarh", hi: "छत्तीसगढ़" },
    { code: "OD", name: "Odisha", hi: "ओडिशा" },
    { code: "WB", name: "West Bengal", hi: "पश्चिम बंगाल" },
    { code: "ALL", name: "Pan-India (All 36 States)", hi: "अखिल भारतीय (सभी राज्य)" }
  ];

  let rcLang = "en";
  let rcState = "RJ";

  const COPY = {
    en: {
      title: "State-Wise 60w Agri-News Sponsorship & Event Packages",
      sub: "Native, zero-popup placements inside Fasal Panna's 520px 60-Word Agri-News cards — reaching progressive farmers, Krishi Seva Kendra dealers, FPOs & B.Sc. Ag students by state.",
      note: "Illustrative Q1 2027 regional package rates (customizable for multi-state expos, SAU/ICAR melas, and seasonal input launches). Select any package below to preview your live 60w News card and submit.",
      st1: ["Core Reader Segments", "Farmers · Dealers · FPOs", "Plus B.Sc. Ag Students & KVKs"],
      st2: ["Geo-Targeting Precision", "36 States & 6 Desks", "State & District Mandi Sync"],
      st3: ["Native Card UX", "Zero-Popup · 520px Lock", "Renders cleanly above Impact bar"],
      st4: ["Live Partner Telemetry", "1.5s Dwell + Click RPC", "Direct WhatsApp / Pass Leads"],
      t1: {
        badge: "COMMUNITY · FREE",
        name: "Ecosystem Event Listing",
        period: "/ Event Window",
        desc: "Complimentary discovery listing for verified Krishi Melas, ICAR/SAU farmer camps & FPO advisories.",
        list: [
          "✓ State-targeted vacant-space strip (<35w stories)",
          "✓ Standard community rotation (Priority 5)",
          "✓ Event dates, city venue & official info link",
          "✓ Approver-verified badge in Emerald surface"
        ],
        cta: "🆓 List Event Free (₹0) →"
      },
      t2: {
        ribbon: "★ MOST POPULAR FOR EXPOS",
        badge: "FEATURED STATE SLOT",
        name: "State Vacant-Space Sprint",
        period: "/ 15 Days · 1 State",
        desc: "High-priority native banner above the 60w Impact bar driving direct WhatsApp visitor passes & dealer inquiries.",
        list: [
          "✓ Priority 25 preemption over free listings",
          "✓ Harvest Amber brand surface + 1:1 squircle logo",
          "✓ Direct WhatsApp Pass / Stall Booking CTA pill",
          "✓ Targeted across chosen State & 60w News Desks",
          "✓ Live 1.5s dwell impression & click count report"
        ],
        cta: "⚡ Book 15-Day State Sprint →"
      },
      t3: {
        badge: "INLINE + 6TH CARD DECK",
        name: "Full-Deck State Takeover",
        period: "/ 30 Days · Up to 3 States",
        desc: "Maximum regional visibility combining vacant-space inline banners with a standalone 6th-card swipe deck.",
        list: [
          "✓ Top-tier Priority 40 share-of-voice lock",
          "✓ Inline <35w Strip + 6th-Card Interstitial Swipe Card",
          "✓ Bilingual English + हिंदी regional copy support",
          "✓ Multi-state farming belt targeting (up to 3 states)",
          "✓ Mid-campaign headline & CTA A/B refresh"
        ],
        cta: "🔥 Book 30-Day Takeover →"
      },
      t4: {
        badge: "CO-BRANDED · BARTER",
        name: "Official Digital Partner",
        price: "Media Barter",
        period: "/ Flagship Melas",
        desc: "Strategic ecosystem collaboration for national/state Krishi Melas, SAU summits & FPO federations.",
        list: [
          "✓ Geo-targeted 60w News visitor pass campaign",
          "✓ Featured post in Fasal Panna Community vertical",
          "✓ Co-branded QR standee for farmer Crop Guide access",
          "✓ Exchanged for Digital Partner logo / demo stall"
        ],
        cta: "🤝 Propose Media Partnership →"
      },
      steps: [
        ["Pick Package or 3M Event", "Choose a tier above or select your mela from the 3M India Events radar."],
        ["Preview Live 520px Card", "Upload your 1:1 logo, test EN/HI copy & verify your WhatsApp/registration link."],
        ["Approval & Live Tracking", "Goes live on fasalpanna.in/#tab=news across your target state with real-time CTR stats."]
      ]
    },
    hi: {
      title: "राज्यवार 60-शब्द कृषि समाचार स्पॉन्सरशिप एवं मेला पैकेज",
      sub: "Fasal Panna के 520px 60w Agri-News कार्ड्स में बिना पॉपअप के नेटिव प्लेसमेंट — राज्यवार प्रगतिशील किसानों, कृषि सेवा केंद्र डीलरों, FPOs और B.Sc. Ag छात्रों तक सीधी पहुँच।",
      note: "Q1 2027 के क्षेत्रीय मानक पैकेज (बहु-राज्य मेलों, कृषि विश्वविद्यालय/ICAR शिविरों व सीज़नल कैंपेन के लिए कस्टमाइज़ योग्य)। लाइव कार्ड प्रिव्यू व सबमिशन के लिए नीचे पैकेज चुनें।",
      st1: ["प्रमुख पाठक वर्ग", "किसान · एग्री-डीलर · FPO", "साथ में कृषि छात्र एवं KVK"],
      st2: ["सटीक जियो-टारगेटिंग", "36 राज्य · 6 न्यूज़ डेस्क", "राज्य व मंडी आधारित फ़िल्टर"],
      st3: ["नेटिव कार्ड अनुभव", "Zero-Popup · 520px लॉक", "Impact बार के ठीक ऊपर स्पष्ट स्थान"],
      st4: ["लाइव पार्टनर टेलीमेट्री", "1.5s इम्प्रेशन + क्लिक डेटा", "सीधे WhatsApp पास व स्टॉल लीड्स"],
      t1: {
        badge: "कम्युनिटी · निःशुल्क",
        name: "फ्री इवेंट लिस्टिंग",
        period: "/ मेला अवधि",
        desc: "प्रमाणित कृषि मेलों, ICAR/KVK किसान शिविरों और FPO सूचनाओं के लिए निःशुल्क कम्युनिटी लिस्टिंग।",
        list: [
          "✓ राज्य-आधारित रिक्त स्थान बैनर (<35 शब्द समाचार)",
          "✓ सामान्य कम्युनिटी रोटेशन (Priority 5)",
          "✓ मेला तिथि, शहर व आधिकारिक लिंक",
          "✓ एमराल्ड थीम के साथ वेरिफ़ाइड बैज"
        ],
        cta: "🆓 निःशुल्क लिस्टिंग चुनें (₹0) →"
      },
      t2: {
        ribbon: "★ कृषि मेलों हेतु सर्वाधिक लोकप्रिय",
        badge: "फ़ीचर्ड स्टेट स्लॉट",
        name: "स्टेट वेकेंट-स्पेस स्प्रिंट",
        period: "/ 15 दिन · 1 राज्य",
        desc: "60w Impact बार के ऊपर हाई-प्रायोरिटी बैनर — सीधे WhatsApp विज़िटर पास व डीलर/स्टॉल बुकिंग के लिए।",
        list: [
          "✓ फ्री लिस्टिंग से ऊपर Priority 25 प्राथमिकता",
          "✓ हार्वेस्ट एम्बर ब्रांड थीम + 1:1 लोगो",
          "✓ डायरेक्ट WhatsApp पास / स्टॉल बुकिंग CTA बटन",
          "✓ चुने गए राज्य व न्यूज़ डेस्क पर सटीक टारगेटिंग",
          "✓ लाइव इम्प्रेशन एवं क्लिक रिपोर्ट"
        ],
        cta: "⚡ 15-दिवसीय स्टेट स्प्रिंट चुनें →"
      },
      t3: {
        badge: "इनलाइन + 6वाँ स्वाइप कार्ड",
        name: "फुल-डेक स्टेट टेकओवर",
        period: "/ 30 दिन · 3 राज्यों तक",
        desc: "वेकेंट-स्पेस बैनर के साथ हर 6वें स्वाइप कार्ड पर फुल-साइज़ इंटरस्टिशियल डेक कार्ड।",
        list: [
          "✓ सर्वोच्च Priority 40 विज़िबिलिटी लॉक",
          "✓ इनलाइन स्ट्रिप + 6th-Card फुल स्वाइप कार्ड",
          "✓ द्विभाषी (हिंदी + English) क्रिएटिव सपोर्ट",
          "✓ 3 प्रमुख कृषि राज्यों तक एक साथ प्रसार",
          "✓ कैंपेन के बीच हेडलाइन/CTA ऑप्टिमाइज़ेशन"
        ],
        cta: "🔥 30-दिवसीय टेकओवर चुनें →"
      },
      t4: {
        badge: "को-ब्रांडेड · मीडिया पार्टनर",
        name: "ऑफिशियल डिजिटल पार्टनर",
        price: "मीडिया बार्टर",
        period: "/ प्रमुख कृषि मेले",
        desc: "राष्ट्रीय/राज्य कृषि मेलों, कृषि विश्वविद्यालयों व FPO महासंघों के लिए डिजिटल आउटरीच साझेदारी।",
        list: [
          "✓ राज्यवार 60w News विज़िटर पास अभियान",
          "✓ Fasal Panna कम्युनिटी फ़ीड में विशेष पोस्ट",
          "✓ किसानों हेतु को-ब्रांडेड QR फसल गाइड स्टैंडी",
          "✓ बदले में डिजिटल पार्टनर लोगो / डेमो स्टॉल सहयोग"
        ],
        cta: "🤝 मीडिया पार्टनरशिप प्रस्ताव भेजें →"
      },
      steps: [
        ["पैकेज या मेला चुनें", "ऊपर से उपयुक्त टियर चुनें या 3M Events टैब से अपना इवेंट लोड करें।"],
        ["520px लाइव कार्ड देखें", "अपना 1:1 लोगो लगाएँ, हिंदी/EN कॉपी जाँचें व WhatsApp लिंक जोड़ें।"],
        ["अप्रूवल व लाइव ट्रैकिंग", "fasalpanna.in/#tab=news पर आपके राज्य में लाइव इम्प्रेशन/क्लिक डेटा के साथ प्रसारण।"]
      ]
    }
  };

  function setTxt(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function setList(id, items) {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = items.map((x) => `<li>${x}</li>`).join("");
    }
  }

  function renderRateCardLang() {
    const c = COPY[rcLang] || COPY.en;
    setTxt("rc-hero-title", c.title);
    setTxt("rc-hero-sub", c.sub);
    setTxt("rc-pricing-note", c.note);

    setTxt("rc-st1-lbl", c.st1[0]); setTxt("rc-st1-val", c.st1[1]); setTxt("rc-st1-sub", c.st1[2]);
    setTxt("rc-st2-lbl", c.st2[0]); setTxt("rc-st2-val", c.st2[1]); setTxt("rc-st2-sub", c.st2[2]);
    setTxt("rc-st3-lbl", c.st3[0]); setTxt("rc-st3-val", c.st3[1]); setTxt("rc-st3-sub", c.st3[2]);
    setTxt("rc-st4-lbl", c.st4[0]); setTxt("rc-st4-val", c.st4[1]); setTxt("rc-st4-sub", c.st4[2]);

    setTxt("rc-t1-badge", c.t1.badge);
    setTxt("rc-t1-name", c.t1.name);
    setTxt("rc-t1-period", c.t1.period);
    setTxt("rc-t1-desc", c.t1.desc);
    setList("rc-t1-list", c.t1.list);
    setTxt("rc-t1-cta", c.t1.cta);

    setTxt("rc-t2-ribbon", c.t2.ribbon);
    setTxt("rc-t2-badge", c.t2.badge);
    setTxt("rc-t2-name", c.t2.name);
    setTxt("rc-t2-price", cfg.RATE_SPRINT_15D);
    setTxt("rc-t2-period", c.t2.period);
    setTxt("rc-t2-desc", c.t2.desc);
    setList("rc-t2-list", c.t2.list);
    setTxt("rc-t2-cta", c.t2.cta);

    setTxt("rc-t3-badge", c.t3.badge);
    setTxt("rc-t3-name", c.t3.name);
    setTxt("rc-t3-price", cfg.RATE_TAKEOVER_30D);
    setTxt("rc-t3-period", c.t3.period);
    setTxt("rc-t3-desc", c.t3.desc);
    setList("rc-t3-list", c.t3.list);
    setTxt("rc-t3-cta", c.t3.cta);

    setTxt("rc-t4-badge", c.t4.badge);
    setTxt("rc-t4-name", c.t4.name);
    setTxt("rc-t4-price", c.t4.price);
    setTxt("rc-t4-period", c.t4.period);
    setTxt("rc-t4-desc", c.t4.desc);
    setList("rc-t4-list", c.t4.list);
    setTxt("rc-t4-cta", c.t4.cta);

    setTxt("rc-s1-t", c.steps[0][0]); setTxt("rc-s1-d", c.steps[0][1]);
    setTxt("rc-s2-t", c.steps[1][0]); setTxt("rc-s2-d", c.steps[1][1]);
    setTxt("rc-s3-t", c.steps[2][0]); setTxt("rc-s3-d", c.steps[2][1]);
  }

  function handleSelectTier(tierKey) {
    const b = window.FPPortalBridge;
    if (!b) return;

    const stObj = STATES.find((s) => s.code === rcState) || STATES[0];
    const stCode = stObj.code;

    if (tierKey === "barter") {
      const msg =
        rcLang === "hi"
          ? `नमस्ते Fasal Panna पार्टनरशिप टीम, हम ${stObj.hi} (${stCode}) में अपने आगामी कृषि आयोजन के लिए "Official Digital Media Partner (Barter)" सहयोग पर बात करना चाहते हैं।`
          : `Hi Fasal Panna Partnerships Team, we'd like to explore an Official Digital Media Partnership for our upcoming agri event in ${stObj.name} (${stCode}).`;
      window.open(`https://wa.me/?text=${encodeURIComponent(msg + " https://partners.fasalpanna.in/#rates")}`, "_blank", "noopener,noreferrer");
      return;
    }

    const isTakeover = tierKey === "takeover";
    const isSprint = tierKey === "sprint";

    const draft = {
      slot_mode: isTakeover ? "interstitial_6th" : "vacant_inline",
      theme_accent: isSprint || isTakeover ? "amber" : "emerald",
      campaign_type: isSprint || isTakeover ? "sponsorship" : "fair",
      badge_label: (isTakeover
        ? `FEATURED · ${stCode === "ALL" ? "INDIA" : stCode}`
        : isSprint
        ? `SPONSORED · ${stCode === "ALL" ? "INDIA" : stCode}`
        : `KRISHI MELA · ${stCode === "ALL" ? "INDIA" : stCode}`
      ).slice(0, 24),
      cta_label: isSprint || isTakeover ? "Free Pass ↗" : "Event Info ↗",
      target_states: stCode === "ALL" ? ["ALL"] : [stCode],
      target_districts: ["ALL"],
      priority: isTakeover
        ? cfg.TAKEOVER_PRIORITY
        : isSprint
        ? cfg.PAID_SPONSOR_PRIORITY
        : cfg.FREE_LIST_PRIORITY
    };

    b.loadDraftIntoPortal(draft, {
      switchToPreview: true,
      mobileFormFirst: window.innerWidth <= 1080,
      scrollForm: true,
      toast:
        tierKey === "free"
          ? `🆓 Loaded Free Listing (${stObj.name}) — enter your event details & submit!`
          : isSprint
          ? `⚡ Loaded 15-Day State Sprint (${cfg.RATE_SPRINT_15D} · ${stObj.name}) into Slot Builder!`
          : `🔥 Loaded 30-Day Full-Deck Takeover (${cfg.RATE_TAKEOVER_30D} · ${stObj.name})!`
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const stateSel = document.getElementById("rc-state-focus");
    if (stateSel) {
      stateSel.innerHTML = STATES.map(
        (s) => `<option value="${s.code}">📍 Focus: ${s.name}</option>`
      ).join("");
      stateSel.value = rcState;
      stateSel.onchange = (e) => {
        rcState = e.target.value;
      };
    }

    document.querySelectorAll("[data-rc-lang]").forEach((btn) => {
      btn.onclick = () => {
        rcLang = btn.dataset.rcLang;
        document.querySelectorAll("[data-rc-lang]").forEach((b) => b.classList.toggle("active", b === btn));
        renderRateCardLang();
      };
    });

    document.querySelectorAll("[data-rc-select]").forEach((btn) => {
      btn.onclick = () => handleSelectTier(btn.dataset.rcSelect);
    });

    const printBtn = document.getElementById("btn-rc-print");
    if (printBtn) {
      printBtn.onclick = () => window.print();
    }

    const waBtn = document.getElementById("btn-rc-wa-share");
    if (waBtn) {
      waBtn.onclick = () => {
        const stObj = STATES.find((s) => s.code === rcState) || STATES[0];
        const shareTxt =
          rcLang === "hi"
            ? `🌱 *Fasal Panna (fasalpanna.in) — 2027 कृषि मेला एवं ब्रांड स्पॉन्सरशिप पैकेज (${stObj.hi})*\n\n• 🆓 फ्री इवेंट लिस्टिंग: ₹0\n• ⚡ 15-दिन स्टेट स्प्रिंट: ${cfg.RATE_SPRINT_15D}\n• 🔥 30-दिन फुल-डेक टेकओवर: ${cfg.RATE_TAKEOVER_30D}\n\nलाइव 60w कार्ड प्रिव्यू व बुकिंग: https://partners.fasalpanna.in/#rates`
            : `🌱 *Fasal Panna (fasalpanna.in) — 2027 State-Wise 60w Agri-News Sponsorship Rate Card (${stObj.name})*\n\n• 🆓 Ecosystem Event Listing: ₹0\n• ⚡ 15-Day State Vacant-Space Sprint: ${cfg.RATE_SPRINT_15D}\n• 🔥 30-Day Full-Deck State Takeover: ${cfg.RATE_TAKEOVER_30D}\n\nInteractive Card Simulator & Self-Serve Booking: https://partners.fasalpanna.in/#rates`;
        window.open(`https://wa.me/?text=${encodeURIComponent(shareTxt)}`, "_blank", "noopener,noreferrer");
      };
    }

    renderRateCardLang();
  });
})();
