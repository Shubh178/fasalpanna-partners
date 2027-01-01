/**
 * Fasal Panna Partner Portal (v2) — Built-In Gated Approver Access
 * - Public sponsors can preview & submit campaigns into 'pending' queue ONLY.
 * - Approver Console & SQL Inspector are strictly hidden until unlocked right inside
 *   this Partner Portal via Server-Verified Passkey RPC or Allowlisted Supabase Auth Email.
 */
(function () {
  const cfg = Object.assign(
    {
      SUPABASE_URL: "",
      SUPABASE_ANON_KEY: "",
      STORAGE_BUCKET: "fasal-media",
      STORAGE_FOLDER: "news-promos",
      VACANT_WORD_THRESHOLD: 35
    },
    window.FP_PARTNER_CONFIG || {}
  );

  // Simulator-only fallback key (strictly disabled whenever Supabase Live is connected)
  const SIMULATOR_DEMO_PASSKEY = "fp-demo-approve";

  const savedUrl = (localStorage.getItem("fp_sb_url") || "").trim() || cfg.SUPABASE_URL;
  const savedKey = (localStorage.getItem("fp_sb_key") || "").trim() || cfg.SUPABASE_ANON_KEY;
  let supabaseClient = null;

  // Approver Session State (kept in sessionStorage so closing browser tab auto-locks)
  let approverState = {
    unlocked: false,
    method: null,     // 'passkey' | 'supabase_auth' | 'simulator_demo'
    passkey: null,    // held in memory/sessionStorage only for active RPC calls
    email: null
  };

  let activeFilter = "all";

  function initSupabase(url, key) {
    if (url && key && window.supabase && typeof window.supabase.createClient === "function") {
      try {
        supabaseClient = window.supabase.createClient(url, key);
        updateConnectionBadge(true);
        return true;
      } catch (err) {
        console.warn("Supabase init error:", err);
      }
    }
    supabaseClient = null;
    updateConnectionBadge(false);
    return false;
  }

  function updateConnectionBadge(isLive) {
    const badge = document.getElementById("fp-conn-status");
    const hint = document.getElementById("approver-mode-hint");
    if (badge) {
      badge.textContent = isLive ? "SUPABASE LIVE" : "SIMULATOR MODE";
      badge.classList.toggle("is-live", isLive);
    }
    if (hint) {
      hint.innerHTML = isLive
        ? "Verified server-side against <code>portal_approver_secret</code> (bcrypt RPC) or <code>portal_approvers</code>."
        : "Simulator mode active (Supabase not connected). Test Approver Console using demo passkey <code>fp-demo-approve</code>.";
    }
  }

  // Crisp SVG Data-URI Thumbnails
  function makeSvgThumb(bg, accent, label) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="24" fill="${bg}"/>
      <circle cx="92" cy="28" r="24" fill="${accent}" fill-opacity="0.22"/>
      <path d="M28 84 C42 58, 66 48, 92 38" stroke="${accent}" stroke-width="6" stroke-linecap="round" fill="none"/>
      <circle cx="92" cy="38" r="7" fill="${accent}"/>
      <text x="60" y="102" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18" fill="#FFFFFF">${label}</text>
    </svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  const PRESETS = {
    jaipur_expo: {
      partner_org: "Rajasthan Krishi Vigyan Fair",
      contact_phone: "+91 98290 11223",
      campaign_type: "fair",
      slot_mode: "vacant_inline",
      theme_accent: "emerald",
      badge_label: "KRISHI FAIR · JAIPUR",
      meta_strip: "14–16 Feb · JECC Sitapura · Free",
      title: "Rajasthan AgriTech & FPO Machinery Expo 2027",
      subtitle: "Live drone spray trials, NABARD FPO pavilion & 120+ seed and input stalls.",
      cta_label: "Free Pass ↗",
      cta_url: "https://wa.me/919829011223?text=Please%20share%20Free%20Visitor%20Pass%20for%20Rajasthan%20AgriTech%20%26%20FPO%20Expo%202027",
      target_desks: ["Startups & Funding", "FPO & Processing", "Crop Tech & ICAR"],
      target_states: ["RJ"],
      target_districts: ["Jaipur", "Dausa"],
      priority: 20,
      thumb_url: makeSvgThumb("#064E3B", "#34D399", "MELA")
    },
    kisantech: {
      partner_org: "KisanTech Drone Labs",
      contact_phone: "+91 94140 55880",
      campaign_type: "sponsorship",
      slot_mode: "vacant_inline",
      theme_accent: "amber",
      badge_label: "DRONE DEMO · MEWAR",
      meta_strip: "22 Jan · Chittorgarh Mandi · Live",
      title: "₹250/Acre Nano-Urea Spray Booking & Dealer Meet",
      subtitle: "On-spot DGCA pilot booking & 15% early rabi foliar nutrition subsidy.",
      cta_label: "Book Demo ↗",
      cta_url: "https://wa.me/919414055880?text=Book%20Nano-Urea%20Drone%20Spray%20Demo%20-%20Fasal%20Panna",
      target_desks: ["ALL"],
      target_states: ["RJ", "MP"],
      target_districts: ["ALL"],
      priority: 15,
      thumb_url: makeSvgThumb("#7C2D12", "#FDBA74", "DRONE")
    },
    icar_pusa: {
      partner_org: "ICAR-IARI Extension Desk",
      contact_phone: "+91 11 2584 3375",
      campaign_type: "event",
      slot_mode: "interstitial_card",
      theme_accent: "slate",
      badge_label: "ICAR KRISHI MELA",
      meta_strip: "5–7 Mar · Pusa Campus · Registration",
      title: "Pusa Krishi Vigyan Mela: Climate-Resilient Seeds",
      subtitle: "Direct breeder seed kits for mustard, wheat & chickpea FPO collectives.",
      cta_label: "Get Token ↗",
      cta_url: "https://www.iari.res.in/?utm_source=fasalpanna_60w_news",
      target_desks: ["Crop Tech & ICAR", "Policy & MSP"],
      target_states: ["ALL"],
      target_districts: ["ALL"],
      priority: 25,
      thumb_url: makeSvgThumb("#1E3A8A", "#93C5FD", "ICAR")
    },
    hindi_camp: {
      partner_org: "फसल पन्ना किसान चौपाल",
      contact_phone: "+91 99280 44110",
      campaign_type: "fpo_notice",
      slot_mode: "vacant_inline",
      theme_accent: "emerald",
      badge_label: "रबी फसल शिविर · दौसा",
      meta_strip: "18 जनवरी · कृषि मंडी दौसा · निःशुल्क",
      title: "सरसों व गेहूँ रोग निदान एवं मृदा जाँच शिविर",
      subtitle: "कृषि विशेषज्ञों द्वारा तना गलन बचाव व माइक्रोन्यूट्रिएंट किट वितरण।",
      cta_label: "पंजीकरण ↗",
      cta_url: "https://wa.me/919928044110?text=%E0%A4%B0%E0%A4%AC%E0%A5%80%20%E0%A4%AB%E0%A4%B8%E0%A4%B2%20%E0%A4%B6%E0%A4%BF%E0%A4%B5%E0%A4%BF%E0%A4%B0%20%E0%A4%A6%E0%A5%8C%E0%A4%B8%E0%A4%BE%20%E0%A4%AA%E0%A4%82%E0%A4%9C%E0%A5%80%E0%A4%95%E0%A4%B0%E0%A4%A3",
      target_desks: ["ALL"],
      target_states: ["RJ"],
      target_districts: ["Jaipur", "Dausa"],
      priority: 30,
      thumb_url: makeSvgThumb("#065F46", "#6EE7B7", "शिविर")
    }
  };

  const STORIES = {
    short_5w: {
      desk: "Startups & Funding",
      heroTag: "✓ Agritech & Startups",
      pillTag: "# AGRITECH & VENTURE",
      wordCount: 5,
      readTime: "~20s",
      cardIndex: "8 / 38",
      title: "Wrap · 2026 - Inc42",
      summary: "Wrap · 2026 - Inc42",
      impact: "Track DPIIT, RKVY-RAFTAAR & NABARD windows for non-dilutive agri capital."
    },
    mid_26w: {
      desk: "Markets & Trade",
      heroTag: "✓ Mandi & Commodity Wire",
      pillTag: "# APMC & MSP PULSE",
      wordCount: 26,
      readTime: "~25s",
      cardIndex: "9 / 38",
      title: "Jaipur & Alwar Mustard Arrivals Hold Above ₹5,850/Q",
      summary: "Fresh conditioning demand from crushing mills kept 42% oil-content mustard firm across eastern Rajasthan mandis ahead of peak winter cold-wave moisture.",
      impact: "Check moisture below 8% before mandi dispatch to secure oil-premium bonus."
    },
    full_58w: {
      desk: "Startups & Funding",
      heroTag: "✓ Policy & Venture",
      pillTag: "# RKVY-RAFTAAR COHORT",
      wordCount: 58,
      readTime: "~45s",
      cardIndex: "10 / 38",
      title: "RKVY-RAFTAAR Opens ₹25 Lakh Seed Grant Cohort for Post-Harvest & FPO SaaS",
      summary: "Ministry of Agriculture incubators across CCS NIAM Jaipur, IARI Pusa, and MANAGE Hyderabad have opened applications for early-stage agritech founders building farm-gate grading hardware, biological crop protection, and vernacular FPO market-linkage tools. Selected startups receive milestone-linked non-dilutive capital up to ₹25 lakh alongside pilot access to 10,000-FPO clusters.",
      impact: "Submit pitch deck & DPIIT certificate before 15 Feb cohort deadline."
    }
  };

  const ALL_DESKS = [
    "ALL",
    "Startups & Funding",
    "FPO & Processing",
    "Policy & MSP",
    "Markets & Trade",
    "Crop Tech & ICAR"
  ];

  let currentStoryKey = "short_5w";
  let simLocation = { state: "RJ", district: "Jaipur", label: "Jaipur, RJ" };
  let simActiveDesk = "Startups & Funding";
  let metrics = { impressions: 1, clicks: 0 };

  let formState = JSON.parse(JSON.stringify(PRESETS.jaipur_expo));

  let moderationQueue = [
    Object.assign(
      {
        id: "slot-102",
        status: "pending",
        impressions_count: 0,
        clicks_count: 0,
        created_at: new Date().toISOString(),
        ends_at: new Date(Date.now() + 30 * 86400000).toISOString()
      },
      JSON.parse(JSON.stringify(PRESETS.kisantech))
    ),
    Object.assign(
      {
        id: "slot-101",
        status: "approved",
        impressions_count: 1240,
        clicks_count: 86,
        created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        ends_at: new Date(Date.now() + 28 * 86400000).toISOString()
      },
      JSON.parse(JSON.stringify(PRESETS.jaipur_expo))
    ),
    Object.assign(
      {
        id: "slot-103",
        status: "approved",
        impressions_count: 690,
        clicks_count: 51,
        created_at: new Date(Date.now() - 86400000).toISOString(),
        ends_at: new Date(Date.now() + 14 * 86400000).toISOString()
      },
      JSON.parse(JSON.stringify(PRESETS.hindi_camp))
    )
  ];

  function showToast(msg) {
    const t = document.getElementById("fp-toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(window.__fpToastTimer);
    window.__fpToastTimer = setTimeout(() => {
      t.hidden = true;
    }, 3000);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================================
  // GATED APPROVER AUTHENTICATION (INSIDE PARTNER PORTAL ONLY)
  // =========================================================================
  function syncApproverGateUI() {
    const isUnlocked = approverState.unlocked;
    const tabQueue = document.getElementById("tab-btn-queue");
    const tabSql = document.getElementById("tab-btn-sql");
    const gateBtn = document.getElementById("btn-approver-gate");

    if (tabQueue) tabQueue.hidden = !isUnlocked;
    if (tabSql) tabSql.hidden = !isUnlocked;
    const mQueueBtn = document.getElementById("mdock-btn-queue");
    if (mQueueBtn) mQueueBtn.hidden = !isUnlocked;

    if (gateBtn) {
      if (isUnlocked) {
        gateBtn.textContent = "🛡️ Approver Unlocked · Lock";
        gateBtn.classList.add("approver-unlocked");
      } else {
        gateBtn.textContent = "🔒 Approver Login";
        gateBtn.classList.remove("approver-unlocked");
      }
    }

    if (!isUnlocked) {
      const eventsPane = document.getElementById("pane-events");
      const ratesPane = document.getElementById("pane-rates");
      const keepCurrent = (eventsPane && !eventsPane.hidden) || (ratesPane && !ratesPane.hidden);
      if (!keepCurrent) switchTab("preview");
    } else {
      updatePendingBadgeAndKpis();
      renderQueue();
    }
    window.dispatchEvent(new CustomEvent("fp:approverchange", { detail: Object.assign({}, approverState) }));
  }

  async function attemptPasskeyUnlock(passkeyInput) {
    const cleanKey = (passkeyInput || "").trim();
    if (!cleanKey) {
      showToast("Enter your Approver Passkey");
      return false;
    }

    if (supabaseClient) {
      // Server-side bcrypt hash check + queue fetch via SECURITY DEFINER RPC
      const { data, error } = await supabaseClient.rpc("admin_list_promo_slots", {
        p_passkey: cleanKey
      });
      if (error) {
        showToast("Access denied: " + (error.message || "Invalid passkey"));
        return false;
      }
      moderationQueue = Array.isArray(data) ? data : [];
      approverState = {
        unlocked: true,
        method: "passkey",
        passkey: cleanKey,
        email: null
      };
      sessionStorage.setItem("fp_approver_passkey", cleanKey);
    } else {
      // Offline simulator demo check
      if (cleanKey !== SIMULATOR_DEMO_PASSKEY) {
        showToast("Simulator mode: Use demo passkey 'fp-demo-approve' (or connect Supabase)");
        return false;
      }
      approverState = {
        unlocked: true,
        method: "simulator_demo",
        passkey: cleanKey,
        email: "simulator@fasalpanna.in"
      };
    }

    document.getElementById("approver-identity-label").textContent =
      supabaseClient ? "Verified via Server Passkey RPC" : "Simulator Demo Approver";
    syncApproverGateUI();
    switchTab("queue");
    showToast("Approver Console unlocked inside Partner Portal");
    return true;
  }

  async function attemptEmailAuthUnlock(email, password) {
    if (!supabaseClient) {
      showToast("Connect your Supabase URL & Anon Key first to use Email Login");
      return false;
    }
    const { data: authData, error: authErr } = await supabaseClient.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (authErr) {
      showToast("Auth failed: " + authErr.message);
      return false;
    }

    // Verify allowlist membership in public.portal_approvers via RPC
    const { data: rows, error: rpcErr } = await supabaseClient.rpc("admin_list_promo_slots", {
      p_passkey: null
    });
    if (rpcErr) {
      await supabaseClient.auth.signOut();
      showToast("Email is not registered in portal_approvers table");
      return false;
    }

    moderationQueue = Array.isArray(rows) ? rows : [];
    approverState = {
      unlocked: true,
      method: "supabase_auth",
      passkey: null,
      email: authData.user ? authData.user.email : email
    };
    document.getElementById("approver-identity-label").textContent =
      "Signed in as " + approverState.email;
    syncApproverGateUI();
    switchTab("queue");
    showToast("Approver Console unlocked (" + approverState.email + ")");
    return true;
  }

  async function lockApproverConsole() {
    sessionStorage.removeItem("fp_approver_passkey");
    if (supabaseClient && approverState.method === "supabase_auth") {
      await supabaseClient.auth.signOut();
    }
    approverState = { unlocked: false, method: null, passkey: null, email: null };
    syncApproverGateUI();
    showToast("Approver Console locked — Public Partner View active");
  }

  async function refreshApproverQueue() {
    if (!approverState.unlocked) return;
    if (supabaseClient) {
      const { data, error } = await supabaseClient.rpc("admin_list_promo_slots", {
        p_passkey: approverState.passkey
      });
      if (!error && Array.isArray(data)) {
        moderationQueue = data;
      } else if (error) {
        showToast("Refresh error: " + error.message);
      }
    }
    updatePendingBadgeAndKpis();
    renderQueue();
  }

  function updatePendingBadgeAndKpis() {
    const pendingCount = moderationQueue.filter((x) => x.status === "pending").length;
    const approvedCount = moderationQueue.filter((x) => x.status === "approved").length;
    const totalImp = moderationQueue.reduce((acc, x) => acc + Number(x.impressions_count || 0), 0);
    const totalClk = moderationQueue.reduce((acc, x) => acc + Number(x.clicks_count || 0), 0);
    const avgCtr = totalImp > 0 ? ((totalClk / totalImp) * 100).toFixed(1) + "%" : "0.0%";

    const badge = document.getElementById("pending-count-badge");
    if (badge) {
      badge.textContent = pendingCount;
      badge.hidden = pendingCount === 0;
    }
    const mBadge = document.getElementById("mdock-pending-badge");
    if (mBadge) {
      mBadge.textContent = pendingCount;
      mBadge.hidden = pendingCount === 0;
    }

    const kPending = document.getElementById("kpi-pending");
    const kLive = document.getElementById("kpi-live");
    const kImp = document.getElementById("kpi-imp");
    const kCtr = document.getElementById("kpi-ctr");
    if (kPending) kPending.textContent = pendingCount;
    if (kLive) kLive.textContent = approvedCount;
    if (kImp) kImp.textContent = totalImp.toLocaleString();
    if (kCtr) kCtr.textContent = `${totalClk.toLocaleString()} (${avgCtr})`;
  }

  // =========================================================================
  // FORM & 520px SIMULATOR LOGIC
  // =========================================================================
  function renderDeskPills() {
    const container = document.getElementById("fp-desk-pills");
    if (!container) return;
    container.innerHTML = "";
    ALL_DESKS.forEach((desk) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fp-desk-pill" + (formState.target_desks.includes(desk) ? " selected" : "");
      btn.textContent = desk === "ALL" ? "All Desks" : desk;
      btn.onclick = () => {
        if (desk === "ALL") {
          formState.target_desks = ["ALL"];
        } else {
          formState.target_desks = formState.target_desks.filter((d) => d !== "ALL");
          if (formState.target_desks.includes(desk)) {
            formState.target_desks = formState.target_desks.filter((d) => d !== desk);
          } else {
            formState.target_desks.push(desk);
          }
          if (formState.target_desks.length === 0) formState.target_desks = ["ALL"];
        }
        renderDeskPills();
        syncPreviewAndCode();
      };
      container.appendChild(btn);
    });
  }

  function hydrateForm() {
    const map = {
      "in-org": "partner_org",
      "in-phone": "contact_phone",
      "in-type": "campaign_type",
      "in-badge": "badge_label",
      "in-meta": "meta_strip",
      "in-title": "title",
      "in-sub": "subtitle",
      "in-cta-label": "cta_label",
      "in-cta-url": "cta_url"
    };
    Object.entries(map).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) el.value = formState[key] || "";
    });

    const stateSel = document.getElementById("in-target-state");
    if (stateSel) {
      stateSel.value = formState.target_states.includes("ALL") ? "ALL" : formState.target_states[0];
    }

    const thumbPrev = document.getElementById("fp-upload-preview");
    if (thumbPrev) thumbPrev.src = formState.thumb_url;

    document.querySelectorAll("[data-slot-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.slotMode === formState.slot_mode);
    });

    document.querySelectorAll("[data-theme-accent]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeAccent === formState.theme_accent);
    });

    renderDeskPills();
    updateCharCounters();
  }

  function updateCharCounters() {
    const limits = [
      ["in-badge", "cnt-badge", "bar-badge", 24],
      ["in-meta", "cnt-meta", "bar-meta", 42],
      ["in-title", "cnt-title", "bar-title", 60],
      ["in-sub", "cnt-sub", "bar-sub", 95],
      ["in-cta-label", "cnt-cta", "bar-cta", 16]
    ];
    limits.forEach(([inputId, cntId, barId, max]) => {
      const el = document.getElementById(inputId);
      const cnt = document.getElementById(cntId);
      const bar = document.getElementById(barId);
      if (!el || !cnt) return;
      const len = el.value.length;
      const pct = Math.min(100, Math.round((len / max) * 100));
      cnt.textContent = `${len}/${max}`;
      cnt.classList.toggle("near-limit", pct >= 85);
      if (bar) {
        bar.style.width = pct + "%";
        bar.classList.toggle("warn", pct >= 85);
      }
    });
  }

  function compressSquareImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = 240;
          canvas.height = 240;
          const ctx = canvas.getContext("2d");
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, 240, 240);
          canvas.toBlob(
            (blob) => resolve({ blob, dataUrl: canvas.toDataURL("image/jpeg", 0.88) }),
            "image/jpeg",
            0.88
          );
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function checkTargetingMatch() {
    const deskOk =
      formState.target_desks.includes("ALL") ||
      simActiveDesk === "ALL" ||
      formState.target_desks.includes(simActiveDesk);
    const stateOk =
      formState.target_states.includes("ALL") ||
      formState.target_states.includes(simLocation.state);
    return { matched: deskOk && stateOk };
  }

  function syncPreviewAndCode() {
    updateCharCounters();
    const story = STORIES[currentStoryKey];
    const matchInfo = checkTargetingMatch();

    document.getElementById("sim-loc-pill").textContent = "📍 " + simLocation.label;
    const strip = document.getElementById("fp-vacant-promo");
    const statusLabel = document.getElementById("sim-slot-state");

    if (formState.slot_mode === "interstitial_card") {
      document.getElementById("card-hero-tag").textContent = "📅 Sponsored Event · Partner";
      document.getElementById("card-pill-tag").textContent = "# " + (formState.badge_label || "PARTNER EVENT");
      document.getElementById("card-word-pill").textContent = "Sponsored · 6th Card";
      document.getElementById("card-index-pill").textContent = "6 / 38";
      document.getElementById("card-title").textContent = formState.title || "Untitled Partner Event";
      document.getElementById("card-summary").textContent =
        (formState.meta_strip ? formState.meta_strip + " — " : "") + (formState.subtitle || "");
      document.getElementById("card-impact-text").textContent =
        "Verified Partner: " + (formState.partner_org || "Fasal Panna Ecosystem") + " · Tap below to register.";
      document.getElementById("card-source-btn").textContent = formState.cta_label || "Register ↗";
      document.getElementById("card-source-btn").href = formState.cta_url || "#";
      strip.hidden = true;
      statusLabel.textContent = "Mode: Interstitial Deck Card (Every 6th Swipe)";
      statusLabel.style.color = "#047857";
    } else {
      document.getElementById("card-hero-tag").textContent = story.heroTag;
      document.getElementById("card-pill-tag").textContent = story.pillTag;
      document.getElementById("card-word-pill").textContent = `${story.wordCount} words · ${story.readTime}`;
      document.getElementById("card-index-pill").textContent = story.cardIndex;
      document.getElementById("card-title").textContent = story.title;
      document.getElementById("card-summary").textContent = story.summary;
      document.getElementById("card-impact-text").textContent = story.impact;
      document.getElementById("card-source-btn").textContent = "🔗 Source ↗";
      document.getElementById("card-source-btn").href = "#";

      const isVacant = story.wordCount < cfg.VACANT_WORD_THRESHOLD;

      if (!isVacant) {
        strip.hidden = true;
        statusLabel.textContent = `Hidden (${story.wordCount}w >= ${cfg.VACANT_WORD_THRESHOLD}w threshold — clean reading mode)`;
        statusLabel.style.color = "#64748B";
      } else if (!matchInfo.matched) {
        strip.hidden = true;
        statusLabel.textContent = `Hidden (Geo/Desk mismatch for ${simLocation.label} · ${simActiveDesk})`;
        statusLabel.style.color = "#EA580C";
      } else {
        strip.hidden = false;
        strip.className = "fp-promo-strip theme-" + (formState.theme_accent || "emerald");
        document.getElementById("fp-promo-thumb").src = formState.thumb_url;
        document.getElementById("fp-promo-badge").textContent = formState.badge_label || "PARTNER";
        document.getElementById("fp-promo-meta").textContent = formState.meta_strip || "";
        document.getElementById("fp-promo-title").textContent = formState.title || "";
        document.getElementById("fp-promo-sub").textContent = formState.subtitle || "";
        const cta = document.getElementById("fp-promo-cta");
        cta.textContent = formState.cta_label || "Details ↗";
        cta.href = formState.cta_url || "#";

        statusLabel.textContent = `Active in Vacant Space (${story.wordCount}w < ${cfg.VACANT_WORD_THRESHOLD}w · 520px Height Locked)`;
        statusLabel.style.color = "#047857";
      }
    }

    updateMetricsDisplay();
    updateSqlAndJsonOutput();
  }

  function updateMetricsDisplay() {
    const imp = document.getElementById("metric-imp");
    const clk = document.getElementById("metric-clk");
    const ctr = document.getElementById("metric-ctr");
    if (!imp) return;
    imp.textContent = metrics.impressions;
    clk.textContent = metrics.clicks;
    const rate = metrics.impressions > 0 ? ((metrics.clicks / metrics.impressions) * 100).toFixed(1) : "0.0";
    ctr.textContent = rate + "%";
  }

  function escSql(val) {
    return String(val || "").replace(/'/g, "''");
  }

  function toPgArray(arr) {
    const items = (arr && arr.length ? arr : ["ALL"]).map((v) => `"${String(v).replace(/"/g, '\"')}"`);
    return `'{${items.join(",")}}'`;
  }

  function updateSqlAndJsonOutput() {
    const payload = {
      partner_org: formState.partner_org,
      contact_phone: formState.contact_phone,
      campaign_type: formState.campaign_type,
      slot_mode: formState.slot_mode,
      theme_accent: formState.theme_accent,
      badge_label: formState.badge_label,
      meta_strip: formState.meta_strip,
      title: formState.title,
      subtitle: formState.subtitle,
      thumb_url: formState.thumb_url.startsWith("data:")
        ? "https://<project>.supabase.co/storage/v1/object/public/fasal-media/news-promos/thumb.jpg"
        : formState.thumb_url,
      cta_label: formState.cta_label,
      cta_url: formState.cta_url,
      target_desks: formState.target_desks,
      target_states: formState.target_states,
      target_districts: formState.target_districts,
      status: "pending"
    };

    const sql = `INSERT INTO public.news_promo_slots (
  partner_org, contact_phone, campaign_type, slot_mode, theme_accent,
  badge_label, meta_strip, title, subtitle, thumb_url,
  cta_label, cta_url, target_desks, target_states, target_districts,
  status, ends_at
) VALUES (
  '${escSql(payload.partner_org)}',
  '${escSql(payload.contact_phone)}',
  '${escSql(payload.campaign_type)}',
  '${escSql(payload.slot_mode)}',
  '${escSql(payload.theme_accent)}',
  '${escSql(payload.badge_label)}',
  '${escSql(payload.meta_strip)}',
  '${escSql(payload.title)}',
  '${escSql(payload.subtitle)}',
  '${escSql(payload.thumb_url)}',
  '${escSql(payload.cta_label)}',
  '${escSql(payload.cta_url)}',
  ${toPgArray(payload.target_desks)},
  ${toPgArray(payload.target_states)},
  ${toPgArray(payload.target_districts)},
  'pending',
  now() + interval '30 days'
);`;

    const jsonBox = document.getElementById("code-json");
    const sqlBox = document.getElementById("code-sql");
    if (jsonBox) jsonBox.textContent = JSON.stringify(payload, null, 2);
    if (sqlBox) sqlBox.textContent = sql;
  }

  // =========================================================================
  // PARTNER-PORTAL APPROVER CONSOLE RENDERING & MODERATION ACTIONS
  // =========================================================================
  function renderQueue() {
    const list = document.getElementById("fp-queue-list");
    if (!list || !approverState.unlocked) return;
    list.innerHTML = "";

    const filtered = moderationQueue.filter((item) => {
      if (activeFilter === "all") return true;
      return item.status === activeFilter;
    });

    if (filtered.length === 0) {
      list.innerHTML = `<div style="padding:28px;text-align:center;color:#64748B;border:1px dashed #CBD5E1;border-radius:14px;">
        No campaigns in <strong>${escapeHtml(activeFilter.toUpperCase())}</strong> state.
      </div>`;
      return;
    }

    filtered.forEach((item) => {
      const card = document.createElement("div");
      card.className = `fp-queue-card is-${item.status}`;
      const desks = Array.isArray(item.target_desks) ? item.target_desks.join(", ") : "ALL";
      const states = Array.isArray(item.target_states) ? item.target_states.join(", ") : "ALL";
      const cleanPhone = String(item.contact_phone || "").replace(/[^0-9]/g, "");
      const waLink = cleanPhone ? `https://wa.me/${cleanPhone}` : null;
      const endsDate = item.ends_at ? new Date(item.ends_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "30d";

      card.innerHTML = `
        <div class="fp-queue-top">
          <div style="display:flex;align-items:flex-start;gap:12px;min-width:0;flex:1;">
            <img src="${escapeHtml(item.thumb_url)}" alt="" style="width:50px;height:50px;border-radius:11px;object-fit:cover;border:1px solid #E2E8F0;flex-shrink:0;" />
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="fp-status-pill ${escapeHtml(item.status)}">${escapeHtml(item.status)}</span>
                <span style="font-family:var(--font-mono);font-size:11px;color:#059669;font-weight:700;">[${escapeHtml(item.badge_label)}]</span>
                <strong style="font-family:var(--font-display);font-size:14px;color:#0F172A;">${escapeHtml(item.title)}</strong>
              </div>
              <div style="font-size:12.5px;color:#475569;margin-top:3px;">
                ${escapeHtml(item.meta_strip)} — ${escapeHtml(item.subtitle)}
              </div>
              <div style="font-size:11.5px;color:#64748B;margin-top:6px;display:flex;gap:12px;flex-wrap:wrap;">
                <span>🏢 <strong>${escapeHtml(item.partner_org)}</strong></span>
                ${waLink ? `<a href="${waLink}" target="_blank" rel="noopener noreferrer" style="color:#047857;text-decoration:none;font-weight:600;">💬 ${escapeHtml(item.contact_phone)}</a>` : ""}
                <a href="${escapeHtml(item.cta_url)}" target="_blank" rel="noopener noreferrer" style="color:#1D4ED8;text-decoration:none;font-weight:600;">🔗 Verify Link (${escapeHtml(item.cta_label)})</a>
                <span>🎯 Desks: ${escapeHtml(desks)} · States: ${escapeHtml(states)}</span>
                <span>⏳ Ends: ${escapeHtml(endsDate)}</span>
              </div>
            </div>
          </div>

          <div style="font-family:var(--font-mono);font-size:11.5px;color:#334155;text-align:right;white-space:nowrap;">
            <div><strong>${Number(item.impressions_count || 0).toLocaleString()}</strong> imp</div>
            <div><strong>${Number(item.clicks_count || 0).toLocaleString()}</strong> clk</div>
          </div>
        </div>

        <div class="fp-queue-controls">
          <div class="fp-inline-tuning">
            <label>Priority:
              <input type="number" min="1" max="100" value="${Number(item.priority || 10)}" class="fp-mini-input" data-prio-for="${escapeHtml(item.id)}" />
            </label>
            <label>Extend Run:
              <select class="fp-mini-select" data-days-for="${escapeHtml(item.id)}">
                <option value="15">15 Days</option>
                <option value="30" selected>30 Days</option>
                <option value="60">60 Days</option>
                <option value="7">7 Days</option>
              </select>
            </label>
          </div>

          <div class="fp-action-group">
            <button type="button" class="fp-btn-sm" data-act="toggle-edit" data-id="${escapeHtml(item.id)}">✏️ Edit URL</button>
            <button type="button" class="fp-btn-sm" data-act="preview" data-id="${escapeHtml(item.id)}">👁️ Test in Card</button>
            ${item.status !== "approved" ? `<button type="button" class="fp-btn-sm approve" data-act="approve" data-id="${escapeHtml(item.id)}">✅ Approve &amp; Publish</button>` : ""}
            ${item.status === "approved" ? `<button type="button" class="fp-btn-sm pause" data-act="pause" data-id="${escapeHtml(item.id)}">⏸️ Pause</button>` : ""}
            ${item.status !== "rejected" ? `<button type="button" class="fp-btn-sm reject" data-act="reject" data-id="${escapeHtml(item.id)}">✕ Reject</button>` : ""}
            <button type="button" class="fp-btn-sm" data-act="delete" data-id="${escapeHtml(item.id)}" title="Delete permanently">🗑️</button>
          </div>
        </div>

        <div class="fp-edit-drawer" id="edit-drawer-${escapeHtml(item.id)}" hidden>
          ${/^https?:\/\/(?:www\.)?fasalpanna\.in\/?(?:\?[^#]*)?$/i.test(String(item.cta_url || "").trim())
            ? `<div class="fp-url-warn">⚠️ Current URL points to <code>fasalpanna.in</code> without a <code>#tab=</code> target or external registration page. Paste the sponsor's registration/WhatsApp link below.</div>`
            : ""}
          <div class="fp-edit-grid">
            <div>
              <label>Destination / Registration URL (<code>cta_url</code>)</label>
              <input type="url" class="fp-input" data-edit-url="${escapeHtml(item.id)}" value="${escapeHtml(item.cta_url)}" placeholder="https://wa.me/91... or https://event-link.com" />
            </div>
            <div>
              <label>CTA Pill Text (max 16)</label>
              <input type="text" maxlength="16" class="fp-input" data-edit-label="${escapeHtml(item.id)}" value="${escapeHtml(item.cta_label)}" />
            </div>
          </div>
          <div class="fp-edit-grid">
            <div>
              <label>Headline (max 60)</label>
              <input type="text" maxlength="60" class="fp-input" data-edit-title="${escapeHtml(item.id)}" value="${escapeHtml(item.title)}" />
            </div>
            <div>
              <label>Date · Venue · Entry (max 42)</label>
              <input type="text" maxlength="42" class="fp-input" data-edit-meta="${escapeHtml(item.id)}" value="${escapeHtml(item.meta_strip)}" />
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <button type="button" class="fp-btn-sm" data-act="gen-wa-url" data-id="${escapeHtml(item.id)}">💬 Auto-Fill WhatsApp Pass Link</button>
            <div style="display:flex;gap:8px;">
              <button type="button" class="fp-btn-sm" data-act="toggle-edit" data-id="${escapeHtml(item.id)}">Cancel</button>
              <button type="button" class="fp-btn-sm approve" data-act="save-edit" data-id="${escapeHtml(item.id)}">💾 Save URL &amp; Update Live</button>
            </div>
          </div>
        </div>
      `;
      list.appendChild(card);
    });

    list.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.onclick = () => handleModerationAction(btn.dataset.id, btn.dataset.act);
    });
  }

  async function handleModerationAction(slotId, action) {
    if (!approverState.unlocked) {
      showToast("Unlock Approver Console first");
      return;
    }

    const item = moderationQueue.find((x) => String(x.id) === String(slotId));
    if (!item) return;

    if (action === "toggle-edit") {
      const drawer = document.getElementById(`edit-drawer-${slotId}`);
      if (drawer) drawer.hidden = !drawer.hidden;
      return;
    }

    if (action === "gen-wa-url") {
      const rawDigits = String(item.contact_phone || "919829011223").replace(/[^0-9]/g, "");
      const phone = rawDigits.length === 10 ? "91" + rawDigits : (rawDigits || "919829011223");
      const titleInp = document.querySelector(`[data-edit-title="${slotId}"]`);
      const urlInp = document.querySelector(`[data-edit-url="${slotId}"]`);
      const tText = titleInp ? titleInp.value.trim() : item.title;
      if (urlInp) {
        urlInp.value = `https://wa.me/${phone}?text=${encodeURIComponent("Hi, please share pass/registration details for " + tText)}`;
        showToast("Generated WhatsApp registration URL from contact number");
      }
      return;
    }

    if (action === "save-edit") {
      const urlInp = document.querySelector(`[data-edit-url="${slotId}"]`);
      const lblInp = document.querySelector(`[data-edit-label="${slotId}"]`);
      const titInp = document.querySelector(`[data-edit-title="${slotId}"]`);
      const metInp = document.querySelector(`[data-edit-meta="${slotId}"]`);

      let nextUrl = (urlInp ? urlInp.value : item.cta_url).trim();
      const nextLbl = (lblInp ? lblInp.value : item.cta_label).trim() || item.cta_label;
      const nextTit = (titInp ? titInp.value : item.title).trim() || item.title;
      const nextMet = (metInp ? metInp.value : item.meta_strip).trim() || item.meta_strip;

      if (!nextUrl || !/^https?:\/\//i.test(nextUrl)) {
        showToast("Enter a valid https:// destination or wa.me URL");
        return;
      }
      // Prevent bare fasalpanna.in root loop without a hash
      if (/^https?:\/\/(?:www\.)?fasalpanna\.in\/?(?:\?[^#]*)?$/i.test(nextUrl)) {
        nextUrl = nextUrl + "#tab=news";
      }

      if (supabaseClient && String(slotId).length > 12) {
        // 1. Try in-place RPC admin_update_promo_slot first (preserves impression/click counters)
        const { data: rpcData, error: rpcErr } = await supabaseClient.rpc("admin_update_promo_slot", {
          p_slot_id: slotId,
          p_passkey: approverState.passkey,
          p_cta_url: nextUrl,
          p_cta_label: nextLbl,
          p_title: nextTit,
          p_meta_strip: nextMet
        });

        if (!rpcErr && rpcData) {
          const updatedRow = Array.isArray(rpcData) ? rpcData[0] : rpcData;
          const idx = moderationQueue.findIndex((x) => String(x.id) === String(slotId));
          if (idx !== -1 && updatedRow) moderationQueue[idx] = updatedRow;
          renderQueue();
          showToast("Updated live campaign URL & copy in-place!");
          return;
        }

        // 2. Automatic zero-SQL fallback using existing v2 RPCs (clone -> restore status -> delete old)
        const prevStatus = item.status;
        const prevPrio = Number(item.priority || 10);
        const endsAt = item.ends_at || new Date(Date.now() + 30 * 86400000).toISOString();

        const { error: insErr } = await supabaseClient.from("news_promo_slots").insert([{
          partner_org: item.partner_org,
          contact_phone: item.contact_phone,
          campaign_type: item.campaign_type || "fair",
          slot_mode: item.slot_mode || "vacant_inline",
          theme_accent: item.theme_accent || "emerald",
          badge_label: item.badge_label,
          meta_strip: nextMet,
          title: nextTit,
          subtitle: item.subtitle,
          thumb_url: item.thumb_url,
          cta_label: nextLbl,
          cta_url: nextUrl,
          target_desks: item.target_desks || ["ALL"],
          target_states: item.target_states || ["ALL"],
          target_districts: item.target_districts || ["ALL"],
          status: "pending",
          priority: prevPrio,
          ends_at: endsAt
        }]);

        if (insErr) {
          showToast("Update failed: " + insErr.message);
          return;
        }

        const { data: freshRows } = await supabaseClient.rpc("admin_list_promo_slots", {
          p_passkey: approverState.passkey
        });
        const newPending = (freshRows || []).find(
          (r) => String(r.id) !== String(slotId) && r.status === "pending" && r.cta_url === nextUrl && r.title === nextTit
        );

        if (newPending && prevStatus !== "pending") {
          const actMap = { approved: "approve", paused: "pause", rejected: "reject" };
          if (actMap[prevStatus]) {
            await supabaseClient.rpc("admin_moderate_promo_slot", {
              p_slot_id: newPending.id,
              p_action: actMap[prevStatus],
              p_passkey: approverState.passkey,
              p_priority: prevPrio,
              p_duration_days: 30,
              p_reviewer_note: null
            });
          }
        }

        await supabaseClient.rpc("admin_moderate_promo_slot", {
          p_slot_id: slotId,
          p_action: "delete",
          p_passkey: approverState.passkey,
          p_priority: null,
          p_duration_days: null,
          p_reviewer_note: null
        });

        await refreshApproverQueue();
        showToast("Updated live campaign URL & republished!");
        return;
      } else {
        item.cta_url = nextUrl;
        item.cta_label = nextLbl;
        item.title = nextTit;
        item.meta_strip = nextMet;
        renderQueue();
        showToast("Updated campaign URL in simulator queue");
        return;
      }
    }

    if (action === "preview") {
      formState = JSON.parse(JSON.stringify(item));
      hydrateForm();
      syncPreviewAndCode();
      switchTab("preview");
      showToast("Loaded submission into 520px 60w News Simulator");
      return;
    }

    const prioEl = document.querySelector(`[data-prio-for="${slotId}"]`);
    const daysEl = document.querySelector(`[data-days-for="${slotId}"]`);
    const newPriority = prioEl ? Number(prioEl.value || 10) : Number(item.priority || 10);
    const durationDays = daysEl ? Number(daysEl.value || 30) : 30;

    if (supabaseClient && String(slotId).length > 12) {
      const { data, error } = await supabaseClient.rpc("admin_moderate_promo_slot", {
        p_slot_id: slotId,
        p_action: action,
        p_passkey: approverState.passkey,
        p_priority: newPriority,
        p_duration_days: durationDays,
        p_reviewer_note: null
      });
      if (error) {
        showToast("Moderation failed: " + error.message);
        return;
      }
      if (action === "delete") {
        moderationQueue = moderationQueue.filter((x) => String(x.id) !== String(slotId));
      } else if (data) {
        const updatedRow = Array.isArray(data) ? data[0] : data;
        const idx = moderationQueue.findIndex((x) => String(x.id) === String(slotId));
        if (idx !== -1 && updatedRow) moderationQueue[idx] = updatedRow;
      }
    } else {
      // Simulator queue mutation
      if (action === "delete") {
        moderationQueue = moderationQueue.filter((x) => String(x.id) !== String(slotId));
      } else {
        item.status = action === "approve" ? "approved" : action === "pause" ? "paused" : "rejected";
        item.priority = newPriority;
        item.ends_at = new Date(Date.now() + durationDays * 86400000).toISOString();
      }
    }

    updatePendingBadgeAndKpis();
    renderQueue();
    const msgMap = {
      approve: "Approved & Published Live to fasalpanna.in/#tab=news!",
      pause: "Campaign paused",
      reject: "Submission marked rejected",
      delete: "Submission deleted"
    };
    showToast(msgMap[action] || "Updated");
  }

  let activeWorkspaceTab = "preview";

  function setMobileView(viewMode, targetTab) {
    if (targetTab) {
      switchTab(targetTab);
      return;
    }
    document.body.dataset.mobileView = viewMode === "form" ? "form" : "workspace";
    syncMobileDockActive();
    if (window.innerWidth <= 1080) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function syncMobileDockActive() {
    const isForm = document.body.dataset.mobileView === "form";
    document.querySelectorAll("[data-mnav]").forEach((btn) => {
      const target = btn.dataset.mnav;
      const active = isForm ? target === "form" : target === activeWorkspaceTab;
      btn.classList.toggle("active", active);
    });
  }

  function switchTab(tabName) {
    if ((tabName === "queue" || tabName === "sql") && !approverState.unlocked) {
      document.getElementById("fp-approver-modal").hidden = false;
      return;
    }
    activeWorkspaceTab = tabName;
    document.body.dataset.mobileView = "workspace";

    document.querySelectorAll("[data-tab-target]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tabTarget === tabName);
    });
    document.getElementById("pane-preview").hidden = tabName !== "preview";
    const paneEvents = document.getElementById("pane-events");
    if (paneEvents) paneEvents.hidden = tabName !== "events";
    const paneRates = document.getElementById("pane-rates");
    if (paneRates) paneRates.hidden = tabName !== "rates";
    document.getElementById("pane-queue").hidden = tabName !== "queue";
    document.getElementById("pane-sql").hidden = tabName !== "sql";

    const slotStateLbl = document.getElementById("sim-slot-state");
    if (slotStateLbl) {
      slotStateLbl.hidden = tabName !== "preview";
    }

    syncMobileDockActive();
    window.dispatchEvent(new CustomEvent("fp:tabchange", { detail: { tab: tabName } }));
  }

  // =========================================================================
  // INITIALIZE & BIND EVENTS
  // =========================================================================
  document.addEventListener("DOMContentLoaded", async () => {
    document.body.dataset.mobileView = "workspace";
    initSupabase(savedUrl, savedKey);
    hydrateForm();
    syncPreviewAndCode();
    syncApproverGateUI();

    document.querySelectorAll("[data-mnav]").forEach((btn) => {
      btn.onclick = () => {
        const dest = btn.dataset.mnav;
        if (dest === "form") {
          setMobileView("form");
        } else {
          switchTab(dest);
          if (window.innerWidth <= 1080) window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };
    });

    const topRatesBtn = document.getElementById("btn-top-rates");
    if (topRatesBtn) {
      topRatesBtn.onclick = () => {
        switchTab("rates");
        if (window.innerWidth <= 1080) window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }

    const mobJumpPreview = document.getElementById("btn-mobile-jump-preview");
    if (mobJumpPreview) {
      mobJumpPreview.onclick = () => {
        switchTab("preview");
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }

    const mobEditSlot = document.getElementById("btn-mob-edit-slot");
    if (mobEditSlot) {
      mobEditSlot.onclick = () => setMobileView("form");
    }

    const mobQuickRates = document.getElementById("btn-mob-quick-rates");
    if (mobQuickRates) {
      mobQuickRates.onclick = () => {
        switchTab("rates");
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }

    const wideBtn = document.getElementById("btn-desktop-wide");
    const wsEl = document.getElementById("fp-workspace");
    if (wideBtn && wsEl) {
      wideBtn.onclick = () => {
        const wide = wsEl.classList.toggle("is-wide");
        wideBtn.textContent = wide ? "◫ Split View" : "⤢ Wide View";
      };
    }

    document.querySelectorAll("[data-sim-frame]").forEach((btn) => {
      btn.onclick = () => {
        const isMob = btn.dataset.simFrame === "mobile";
        document.querySelectorAll("[data-sim-frame]").forEach((b) => b.classList.toggle("active", b === btn));
        const shell = document.querySelector(".fp-news-shell");
        if (shell) shell.classList.toggle("is-mobile-frame", isMob);
      };
    });

    function applyHashRoute() {
      const h = (window.location.hash || "").toLowerCase();
      if (h === "#rates" || h === "#rate-card" || h === "#packages") {
        switchTab("rates");
      } else if (h === "#events") {
        switchTab("events");
      } else if (h === "#submit" || h === "#form") {
        setMobileView("form");
      } else if (h === "#preview") {
        switchTab("preview");
      }
    }
    applyHashRoute();
    window.addEventListener("hashchange", applyHashRoute);

    // Auto-restore active passkey session if tab refreshed
    const savedSessionPasskey = sessionStorage.getItem("fp_approver_passkey");
    if (savedSessionPasskey) {
      await attemptPasskeyUnlock(savedSessionPasskey);
    } else if (
      window.location.hash === "#approve" ||
      new URLSearchParams(window.location.search).get("approve") === "1"
    ) {
      document.getElementById("fp-approver-modal").hidden = false;
    }

    // Presets
    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const p = PRESETS[btn.dataset.preset];
        if (p) {
          formState = JSON.parse(JSON.stringify(p));
          hydrateForm();
          metrics.impressions += 1;
          syncPreviewAndCode();
        }
      };
    });

    // Live Form inputs
    const bindings = [
      ["in-org", "partner_org"],
      ["in-phone", "contact_phone"],
      ["in-type", "campaign_type"],
      ["in-badge", "badge_label"],
      ["in-meta", "meta_strip"],
      ["in-title", "title"],
      ["in-sub", "subtitle"],
      ["in-cta-label", "cta_label"],
      ["in-cta-url", "cta_url"]
    ];
    bindings.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", () => {
          formState[key] = el.value;
          syncPreviewAndCode();
        });
      }
    });

    document.getElementById("in-target-state").addEventListener("change", (e) => {
      const val = e.target.value;
      formState.target_states = val === "ALL" ? ["ALL"] : [val];
      formState.target_districts = ["ALL"];
      syncPreviewAndCode();
    });

    document.querySelectorAll("[data-slot-mode]").forEach((btn) => {
      btn.onclick = () => {
        formState.slot_mode = btn.dataset.slotMode;
        document.querySelectorAll("[data-slot-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        syncPreviewAndCode();
      };
    });

    document.querySelectorAll("[data-theme-accent]").forEach((btn) => {
      btn.onclick = () => {
        formState.theme_accent = btn.dataset.themeAccent;
        document.querySelectorAll("[data-theme-accent]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        syncPreviewAndCode();
      };
    });

    let pendingBlob = null;
    document.getElementById("in-thumb-file").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const { blob, dataUrl } = await compressSquareImage(file);
        pendingBlob = blob;
        formState.thumb_url = dataUrl;
        document.getElementById("fp-upload-preview").src = dataUrl;
        syncPreviewAndCode();
        showToast("Cropped & optimized to 240x240 1:1 thumbnail");
      } catch (err) {
        showToast("Could not process image file");
      }
    });

    document.querySelectorAll("[data-story]").forEach((btn) => {
      btn.onclick = () => {
        currentStoryKey = btn.dataset.story;
        document.querySelectorAll("[data-story]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        if (STORIES[currentStoryKey].wordCount < cfg.VACANT_WORD_THRESHOLD) {
          metrics.impressions += 1;
        }
        syncPreviewAndCode();
      };
    });

    document.getElementById("sim-geo-select").addEventListener("change", (e) => {
      const [state, district] = e.target.value.split(":");
      simLocation = { state, district, label: `${district}, ${state}` };
      syncPreviewAndCode();
    });

    document.getElementById("sim-desk-select").addEventListener("change", (e) => {
      simActiveDesk = e.target.value;
      document.querySelectorAll(".fp-shell-desk-chip").forEach((chip) => {
        chip.classList.toggle("active", chip.dataset.desk === simActiveDesk);
      });
      syncPreviewAndCode();
    });

    document.getElementById("fp-promo-cta").addEventListener("click", (e) => {
      e.preventDefault();
      metrics.clicks += 1;
      updateMetricsDisplay();
      showToast("Logged slot_click telemetry -> Opening UTM partner link");
    });

    document.querySelectorAll("[data-tab-target]").forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.tabTarget);
    });

    // Queue Status Filters
    document.querySelectorAll("[data-q-filter]").forEach((btn) => {
      btn.onclick = () => {
        activeFilter = btn.dataset.qFilter;
        document.querySelectorAll("[data-q-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderQueue();
      };
    });

    document.getElementById("btn-refresh-queue").onclick = () => {
      refreshApproverQueue();
      showToast("Refreshed Partner Portal moderation queue");
    };

    document.getElementById("btn-lock-console").onclick = () => lockApproverConsole();

    document.getElementById("btn-copy-sql").onclick = () => {
      navigator.clipboard.writeText(document.getElementById("code-sql").textContent);
      showToast("Copied PostgreSQL INSERT query");
    };
    document.getElementById("btn-copy-json").onclick = () => {
      navigator.clipboard.writeText(document.getElementById("code-json").textContent);
      showToast("Copied JSON slot payload");
    };

    // Public Partner Form Submission -> Always lands in 'pending'
    document.getElementById("fp-partner-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById("btn-submit-slot");
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting Campaign...";

      if (/^https?:\/\/(?:www\.)?fasalpanna\.in\/?(?:\?[^#]*)?$/i.test(String(formState.cta_url || "").trim())) {
        formState.cta_url = String(formState.cta_url).trim() + "#tab=news";
        const urlEl = document.getElementById("in-cta-url");
        if (urlEl) urlEl.value = formState.cta_url;
      }
      let finalThumbUrl = formState.thumb_url;
      let refCode = "FP-" + Math.floor(1000 + Math.random() * 9000);

      try {
        if (supabaseClient) {
          if (pendingBlob) {
            const path = `${cfg.STORAGE_FOLDER}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
            const up = await supabaseClient.storage
              .from(cfg.STORAGE_BUCKET)
              .upload(path, pendingBlob, { contentType: "image/jpeg", upsert: false });
            if (!up.error) {
              const pub = supabaseClient.storage.from(cfg.STORAGE_BUCKET).getPublicUrl(path);
              finalThumbUrl = pub.data.publicUrl;
            }
          }

          const endsAt = new Date(Date.now() + 30 * 86400000).toISOString();
          // Note: Do NOT chain .select() on public anon INSERT because RLS SELECT only exposes 'approved' rows to anon
          const { error } = await supabaseClient
            .from("news_promo_slots")
            .insert([
              {
                partner_org: formState.partner_org,
                contact_phone: formState.contact_phone,
                campaign_type: formState.campaign_type,
                slot_mode: formState.slot_mode,
                theme_accent: formState.theme_accent,
                badge_label: formState.badge_label,
                meta_strip: formState.meta_strip,
                title: formState.title,
                subtitle: formState.subtitle,
                thumb_url: finalThumbUrl,
                cta_label: formState.cta_label,
                cta_url: formState.cta_url,
                target_desks: formState.target_desks,
                target_states: formState.target_states,
                target_districts: formState.target_districts,
                status: "pending",
                ends_at: endsAt
              }
            ]);

          if (error) throw error;
          if (approverState.unlocked) {
            await refreshApproverQueue();
          }
        } else {
          const newItem = Object.assign(
            {
              id: refCode,
              status: "pending",
              impressions_count: 0,
              clicks_count: 0,
              priority: 10,
              created_at: new Date().toISOString(),
              ends_at: new Date(Date.now() + 30 * 86400000).toISOString()
            },
            JSON.parse(JSON.stringify(formState))
          );
          moderationQueue.unshift(newItem);
          if (approverState.unlocked) {
            updatePendingBadgeAndKpis();
            renderQueue();
          }
        }

        // Show clean receipt banner to the submitting partner
        const receipt = document.getElementById("fp-receipt-banner");
        document.getElementById("fp-receipt-text").innerHTML =
          `<strong>Campaign Submitted (${escapeHtml(refCode)})</strong> — Queued as <code>pending</code> for Partner Portal Approver review before going live on 60w News.`;
        receipt.hidden = false;

        if (approverState.unlocked) {
          switchTab("queue");
        }
        showToast("Campaign submitted to pending approval queue!");
      } catch (err) {
        showToast("Submission error: " + (err.message || "Verify Supabase schema"));
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Campaign for Approval ->";
      }
    });

    // Approver Gate Modal Events
    const appModal = document.getElementById("fp-approver-modal");
    document.getElementById("btn-approver-gate").onclick = () => {
      if (approverState.unlocked) {
        lockApproverConsole();
      } else {
        appModal.hidden = false;
        document.getElementById("approver-passkey-input").focus();
      }
    };
    document.getElementById("btn-close-approver").onclick = () => {
      appModal.hidden = true;
    };

    // Switch between Passkey Auth and Email Auth inside Approver Modal
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.onclick = () => {
        const mode = btn.dataset.authTab;
        document.querySelectorAll("[data-auth-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        document.getElementById("form-unlock-passkey").hidden = mode !== "passkey";
        document.getElementById("form-unlock-email").hidden = mode !== "email";
      };
    });

    document.getElementById("form-unlock-passkey").addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = document.getElementById("approver-passkey-input").value;
      const ok = await attemptPasskeyUnlock(val);
      if (ok) {
        document.getElementById("approver-passkey-input").value = "";
        appModal.hidden = true;
      }
    });

    document.getElementById("form-unlock-email").addEventListener("submit", async (e) => {
      e.preventDefault();
      const em = document.getElementById("approver-email-input").value;
      const pw = document.getElementById("approver-password-input").value;
      const ok = await attemptEmailAuthUnlock(em, pw);
      if (ok) {
        document.getElementById("approver-password-input").value = "";
        appModal.hidden = true;
      }
    });

    // Supabase Connection Modal
    const sbModal = document.getElementById("fp-sb-modal");
    document.getElementById("btn-open-sb").onclick = () => {
      document.getElementById("sb-url-input").value = localStorage.getItem("fp_sb_url") || cfg.SUPABASE_URL;
      document.getElementById("sb-key-input").value = localStorage.getItem("fp_sb_key") || cfg.SUPABASE_ANON_KEY;
      sbModal.hidden = false;
    };
    document.getElementById("btn-close-sb").onclick = () => {
      sbModal.hidden = true;
    };
    document.getElementById("btn-save-sb").onclick = async () => {
      const u = document.getElementById("sb-url-input").value.trim();
      const k = document.getElementById("sb-key-input").value.trim();
      await lockApproverConsole();
      if (u && k) {
        localStorage.setItem("fp_sb_url", u);
        localStorage.setItem("fp_sb_key", k);
        const ok = initSupabase(u, k);
        showToast(ok ? "Connected to live Supabase project" : "Saved credentials (verify URL & Anon Key)");
      } else {
        localStorage.removeItem("fp_sb_url");
        localStorage.removeItem("fp_sb_key");
        initSupabase("", "");
        showToast("Switched to Simulator Mode");
      }
      sbModal.hidden = true;
    };
  });

  // Bridge for 3-Month Pan-India Agri-Events Agent (assets/events-agent.js)
  window.FPPortalBridge = {
    getSupabase: function () { return supabaseClient; },
    getApproverState: function () { return Object.assign({}, approverState); },
    openApproverModal: function () {
      const m = document.getElementById("fp-approver-modal");
      if (m) m.hidden = false;
    },
    switchTab: switchTab,
    showToast: showToast,
    makeSvgThumb: makeSvgThumb,
    refreshApproverQueue: refreshApproverQueue,
    setMobileView: setMobileView,
    loadDraftIntoPortal: function (draft, options) {
      const opts = options || {};
      formState = Object.assign({}, formState, JSON.parse(JSON.stringify(draft)));
      hydrateForm();
      syncPreviewAndCode();

      const wsEl = document.getElementById("fp-workspace");
      const wideBtn = document.getElementById("btn-desktop-wide");
      if (wsEl && wsEl.classList.contains("is-wide")) {
        wsEl.classList.remove("is-wide");
        if (wideBtn) wideBtn.textContent = "⤢ Wide View";
      }

      if (window.innerWidth <= 1080 && opts.mobileFormFirst) {
        setMobileView("form");
      } else if (opts.switchToPreview !== false) {
        switchTab("preview");
        if (window.innerWidth <= 1080) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (opts.scrollForm) {
          const formEl = document.getElementById("fp-partner-form");
          if (formEl) formEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
      if (opts.toast) showToast(opts.toast);
    }
  };
})();
