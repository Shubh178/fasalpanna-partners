# Fasal Panna Partners (`partners.fasalpanna.in`) — v2 with Built-In Gated Approval

Deployable static Partner Portal and `60w News` vacant-space slot bundle where **all campaign approvals happen directly inside `partners.fasalpanna.in`** behind a server-verified Approver Gate (no separate admin app edits needed).

---

## How Partner-Portal-Only Approval Works

1. **Public Sponsor View (Default on `partners.fasalpanna.in`):**
   - External sponsors, FPOs, and event organizers only see the **Structured Slot Submission Form** and the **520px Live `60w News` Card Simulator**.
   - Both the **🛡️ Approver Console** and **🗄️ SQL & Payload** tabs are hidden from public visitors, and Supabase RLS strictly restricts public queries from viewing `pending`, `paused`, or `rejected` rows.
   - Submitting a campaign writes `status = 'pending'` and shows a confirmation receipt banner.

2. **Gated Approver Console (`🔒 Approver Login` or `partners.fasalpanna.in/#approve`):**
   - Click **🔒 Approver Login** in the top bar (or open `https://partners.fasalpanna.in/#approve`).
   - Unlock right inside the Partner Portal using either:
     - **Approver Passkey (Server-Verified RPC):** Verified via `pgcrypto` bcrypt hash stored in `public.portal_approver_secret` (never exposed in `config.js` or frontend JS).
     - **Allowlisted Supabase Admin Email:** Verified against `public.portal_approvers` so regular logged-in app/community users on the shared Supabase project cannot approve campaigns.
   - Once unlocked, the **🛡️ Approver Console** tab appears with:
     - Pending / Live / Impressions / CTR KPI strip
     - Status filters (`All`, `Pending Review`, `Approved / Live`, `Paused`, `Rejected`)
     - Direct WhatsApp contact & destination link verification
     - Priority (`1–100`) and run-window (`7 / 15 / 30 / 60 days`) controls
     - 1-click **Test in Card**, **Approve & Publish**, **Pause**, **Reject**, and **Delete** actions

*(In local Offline Simulator Mode before connecting Supabase, test unlocking the Approver Console with demo passkey `fp-demo-approve`.)*

---

## Deployment Steps

### 1. Run `supabase/schema.sql`
1. Open your Supabase **SQL Editor** and paste `supabase/schema.sql`.
2. Before clicking **Run**, edit line 78 to set your own secret passkey:
   ```sql
   SELECT public.set_portal_approver_passkey('Your-Strong-Secret-Passkey');
   ```
   *(Optional)* Uncomment line 81 to also register your admin email in `public.portal_approvers`.
3. To rotate your passkey later, run `SELECT public.set_portal_approver_passkey('New-Passkey');` in the Supabase SQL Editor.

### 2. Configure `config.js` & Deploy `partners.fasalpanna.in`
1. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `config.js` (do **not** put your passkey in `config.js`).
2. Drag the `fasalpanna-partners-portal` folder to **Netlify Drop** (or push to GitHub Pages) and map `partners.fasalpanna.in`.

### 3. Embed in `fasalpanna.in/#tab=news`
```html
<link rel="stylesheet" href="https://partners.fasalpanna.in/embed/fp-news-vacant-slot.css" />
<script src="https://partners.fasalpanna.in/embed/fp-news-vacant-slot.js"></script>
```
