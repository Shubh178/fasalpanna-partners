# Fasal Panna Partners (`partners.fasalpanna.in`) — v5 with 3-Month Pan-India Agri-Events Agent

Ready-to-upload static repository bundle for `Shubh178/fasalpanna-partners` (`https://partners.fasalpanna.in/`), pre-wired to `https://vtsbvpebwbacgrrybewz.supabase.co`.

## Key Features in v5
1. **`🤖 3M India Events` Tab (`https://partners.fasalpanna.in/#events`):**
   - **State-Wise 90-Day Directory:** Pre-loaded with **27 verified Q1 2027 (Jan–Mar 2027) Indian Agri Expos, ICAR Fairs & Krishi Melas across 14 States/UTs**, with filter chips across all 36 Indian States/UTs, months, sectors, and CRM pipeline statuses.
   - **Auto-Pruning Rolling Window:** Automatically rolls forward `today -> today + 90 days` and prunes expired events.
2. **3-Engine Auto-Update Agent:**
   - **`🔄 Update 3M Radar` (Zero-Key):** Syncs Supabase `agri_events_radar` + scans live Google News India Agri Wire RSS (`api.rss2json.com`) for newly announced regional Krishi Melas.
   - **`✨ AI Deep Scan` (Gemini + Google Search Grounding):** Paste a Google AI Studio Gemini API Key (stored strictly in your browser's `localStorage`) to run live Google-Search-grounded scans for any Indian state or Pan-India over the next 90 days.
   - **`➕ Add Event`:** Quick structured drawer for organizers or BD interns to add regional SAU/KVK melas.
3. **Dual Action Flows (`🆓 Free List` & `📲 Pitch / Sponsor`):**
   - **`🆓 Free List`:** 1-click live publishing into `fasalpanna.in/#tab=news` vacant card space (`Priority 5`) when Approver is unlocked, or pre-filled ₹0 community submission for external organizers.
   - **`📲 Pitch / Sponsor`:** Interactive Bilingual (`English` / `हिंदी`) Outreach Studio with 3 pitch angles (`Free + Upgrade`, `Reverse Pitch`, `Media Partner Barter`), WhatsApp & Email deep links, CRM status tracking (`Available -> Free Listed -> Pitched -> Sponsored`), and `💎 Load Paid Slot (Priority 25)`.
