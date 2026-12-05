# Divy Library — Implementation Checklist

Status legend: `[ ]` not started · `[~]` in progress · `[x]` done & verified · `[!]` blocked / needs manual action

---

## Phase 1 — Project analysis

- [x] 1.1 Map full project structure (root vs nested copy vs `__l5e/` artifacts)
- [x] 1.2 Read all 7 Edge Functions + `_shared/razorpay.ts`
- [x] 1.3 Read all 3 SQL migrations, RLS policies, and security-definer functions
- [x] 1.4 Read client flow: `app.js`, `auth.js`, `payments.js`, `extras.js`
- [x] 1.5 Identify payment gateway: **Razorpay Standard Checkout, Test Mode**
- [x] 1.6 Verify no real secrets committed (Razorpay/service-role scan — **clean**)
- [x] 1.7 Confirm `.gitignore` excludes `.env` and secrets — **clean**
- [x] 1.8 Check Supabase project health — **FAILED: `kupggdxtgkgxahnuypsc.supabase.co` returns NXDOMAIN**
- [x] 1.9 Check toolchain: Node v24 present, **Supabase CLI missing**, Python missing
- [x] 1.10 Check test infrastructure — **none exists** (no package.json, no test files, no CI)
- [x] 1.11 Diff root vs nested copy — backend identical except `PACKAGES` amounts
- [x] 1.12 Create `PROJECT_RULES.md`
- [x] 1.13 Create `IMPLEMENTATION_CHECKLIST.md`
- [x] 1.14 Owner confirms pricing model — **₹9 per pack / ₹29 complete library**

### Issues found in Phase 1

| # | Severity | Issue |
|---|---|---|
| A1 | **Critical** | Supabase project no longer exists (NXDOMAIN). Auth + all 7 functions are dead. |
| A2 | ~~Critical~~ **Resolved** | Pricing conflict. **Owner decision: keep repo model — ₹9 per pack, ₹29 complete library.** No price change required. |
| A3 | High | Live `divylibrary.in` is a *different* React app with **zero** Razorpay/Supabase. |
| A4 | High | No test infrastructure of any kind. |
| A5 | Medium | Supabase CLI not installed; blocks function deployment. |
| A6 | Medium | `styles.css` and `styles.src.css` have diverged (violates R2.3). |
| A7 | Medium | Collection list duplicated across 4 files (violates R2.7). |
| A8 | Low | Nested `divylibrary.in/` + `__l5e/` confuse the source of truth (violates R2.2/R8). |
| A9 | Low | `og-image.jpg` referenced in `index.html` but missing. |

---

## Phase 2 — Supabase configuration

### 2.1 Client and environment
- [x] 2.1.1 ~~Create a new Supabase project~~ **Project `kupggdxtgkgxahnuypsc` was PAUSED, not deleted. Resumed 2026-12-05. All data intact.**
- [x] 2.1.2 `auth-config.js` URL + anon key verified valid against the live project
- [x] 2.1.3 `PAYMENT_MODE` + `ENABLE_LIVE_PAYMENTS` secrets present (values to be functionally verified)
- [x] 2.1.4 `RAZORPAY_TEST_KEY_ID` / `RAZORPAY_TEST_KEY_SECRET` present
- [x] 2.1.5 `RAZORPAY_TEST_WEBHOOK_SECRET` present
- [x] 2.1.6 `PAYMENT_ALLOWED_ORIGINS` — **WAS MISSING, added 2026-12-05** (incl. `http://localhost:8000`)
- [x] 2.1.7 No service-role key in browser code — verified by automated test
- [x] 2.1.8 **CORS verified live**: allowed origin echoed, disallowed origin gets `null`

### 2.2 Database
- [x] 2.2.1 `202611250001_member_library.sql` — **applied** (tables `user_saved_packs`, `user_pack_purchases` exist)
- [x] 2.2.2 `202611250002_razorpay_sandbox.sql` — **applied** (all 6 `divy_sandbox_*` tables exist)
- [x] 2.2.3 `20261125173000_sandbox_access_deduplication.sql` — applied (functions live)
- [x] 2.2.4 Tables, FKs and unique indexes verified present via REST probe (`42501` = exists-but-denied, not `42P01` = missing)
- [x] 2.2.5 RLS/default-deny verified — `anon` receives `permission denied` on every payment table
- [x] 2.2.6 **SELECT-only verified live with an authenticated session**: SELECT → 200 on orders/transactions/access; INSERT → `403`; UPDATE → `403`; webhook/audit tables → `403` even when logged in
- [x] 2.2.7 `divy_record_sandbox_payment` / `_refund` granted to `service_role` only (asserted by test suite)
- [x] 2.2.8 Indexes present (asserted by test suite + migration review)
- [x] 2.2.9 **No existing rows destroyed** — resume restored data, nothing deleted

### 2.6 Edge Functions deployment
- [x] 2.6.1 All **7 functions already deployed** and responding after resume
- [x] 2.6.2 Customer functions return `401 "Sign in to continue."` (auth gate live)
- [x] 2.6.3 Webhook returns `400 "Missing webhook signature or event ID."` (HMAC gate live, `verify_jwt=false`)

### 2.3 Auth
- [x] 2.3.1 Email/password signup + confirmation flow — **verified**: auto-confirmed dashboard user + JWT signup path (`429` observed = email quota, not a code fault)
- [x] 2.3.2 Sign-in and session persistence — **verified live**: password grant → JWT, session survives navigation, trigger flips to "Account"
- [ ] 2.3.3 Forgot / reset password with redirect allow-list
- [ ] 2.3.4 Sign-out clears session
- [ ] 2.3.5 Guest saved packs merge into account on first sign-in
- [ ] 2.3.6 Expired/invalid session handled with a clear re-login prompt
- [ ] 2.3.7 Profile / display name management

### 2.4 Entitlements
- [x] 2.4.1 Membership status readable from the server only — **verified**: `payment-history` + REST return grants; client cannot write them
- [x] 2.4.2 E-book access granted only from a captured payment — **verified live**: only the `paid`/`captured` order granted 12 rows; the 3 `created` orders granted **nothing**
- [x] 2.4.3 Storage bucket rules for paid files (if used) — **N/A**: no Storage bucket used; Drive folder links only (known gap, see README)
- [ ] 2.4.4 Refund revokes entitlement

### 2.5 Paused-project recovery
- [x] 2.5.1 Document manual restore steps for a paused Supabase project — **performed live 2026-12-05**: dashboard → Resume project → ~60s → DNS + Auth + Edge Functions + tables + secrets all restored

---

## Phase 3 — Payment gateway integration (Razorpay)

- [x] 3.0 Confirm pricing model — **owner: ₹9 per pack / ₹29 complete library (repo model)**
- [x] 3.1 `PACKAGES` in `_shared/razorpay.ts` already correct (900 / 2900 paise)
- [x] 3.2 Display copies already match (`payments.js`, `app.js`, `index.html`)
- [x] 3.3 DB `check` constraints already match the 13 package ids — no migration needed
- [x] 3.4 Deploy all 7 Edge Functions — **already deployed and live** (verified after resume; no redeploy needed)
- [ ] 3.5 Register webhook URL + events in Razorpay Test Mode — **manual dashboard step, still needed**

### Lifecycle coverage
- [x] 3.6 Register → login — **verified**: dashboard-created auto-confirmed user signs in, gets JWT
- [x] 3.7 Select lifetime membership — **verified**: "Complete Library – 12 Collections" dialog
- [x] 3.8 Backend creates order (server-side price) — **verified live**: `order_U8KHF8Gf9lhFeD`, 900 paise; `complete_library` → 2900 paise
- [x] 3.9 Checkout opens — **verified live**: Razorpay Test Mode iframe rendered at **₹29** with UPI/Cards/Netbanking
- [x] 3.10 User pays — **verified live**: test card/netbanking → `pay_U8KVGGYHB1NFRD`
- [x] 3.11 **Server independently verifies** signature + fetches payment from Razorpay — **verified live**: order `created` → `paid`, transaction `captured`
- [ ] 3.12 Webhook processes verified payment — *HMAC gate verified live; needs a real Razorpay webhook delivery test*
- [x] 3.13 Membership activated — **verified live**: order status `paid`
- [x] 3.14 Eligible e-books unlocked — **verified live in DB**: **12 rows** in `divy_sandbox_access`, each with `source_payment_id = pay_U8KVGGYHB1NFRD`, `revoked_at = null`
- [x] 3.15 Confirmation + transaction history shown — **verified live**: My Library shows all 12 collections *"Verified test access · 12/5/2026"*; API returns full history

### Edge cases
- [x] 3.16 Successful payment — **verified live end-to-end** (order → payment → capture → 12 grants → UI unlock)
- [x] 3.17 Failed payment → `razorpay-record-failure` (code-verified)
- [x] 3.18 Cancelled payment → `razorpay-cancel-checkout` (code-verified)
- [x] 3.19 Pending / processing → no access until captured (`normalized === "captured"` gate) — **proven live**: 3 unpaid orders granted nothing
- [x] 3.20 Duplicate payment → **verified live**: same idempotency key replays the same `order_id`, no duplicate row
- [ ] 3.21 Expired payment session
- [ ] 3.22 Network interruption mid-checkout
- [x] 3.23 Verification failure → no access — **verified live**: fake signature → `400`, no grant
- [x] 3.24 Webhook failure → recorded as `failed`, retryable (code-verified)
- [x] 3.25 Duplicate webhook → deduped on `event_id` (code-verified, `23505` handled)
- [ ] 3.26 Refund → entitlement revoked
- [ ] 3.27 Browser closed before confirmation → webhook still activates membership

---

## Phase 4 — Security review

- [x] 4.1 Authentication & authorization — **live**: all 6 customer functions return `401` without a JWT; `requireUser` asserted by tests
- [x] 4.2 Unauthorized access to premium e-books — RLS default-deny verified; webhook/audit tables `403` even when authenticated
- [x] 4.3 Payment amount manipulation — **live**: client-supplied `amount:1` ignored, server charged 900
- [x] 4.4 Fake payment confirmation rejected — **live**: forged signature → `400`, no entitlement granted
- [x] 4.5 Webhook signature verification (HMAC over raw body) — **live**: bad HMAC → `401` before JSON parse
- [x] 4.6 Replay protection + idempotency — **live**: same idempotency key → same `order_id`, no duplicate
- [x] 4.7 SQL injection — parameterised PostgREST queries only; no string-built SQL
- [x] 4.8 XSS — `auth.js` uses `textContent` throughout; receipt builder escapes `&<>"'`
- [x] 4.9 CSRF — Bearer-token API, no cookie auth
- [x] 4.10 Broken access control — order ownership checks (`order.user_id !== user.id` → 403) asserted by tests
- [!] 4.11 API rate limiting — **not implemented**; Supabase Auth rate limits observed live (`429 over_email_send_rate_limit`). Decision needed.
- [x] 4.12 Sensitive information exposure — secret scan clean; no Razorpay/service-role keys in repo
- [x] 4.13 Environment variable protection — secrets only in Edge Function Secrets; `.env` git-ignored
- [ ] 4.14 Session expiration — *needs live session-lifetime observation*
- [x] 4.15 Dependency vulnerabilities — **zero runtime dependencies** (static site + Supabase SDK)
- [x] 4.16 Input validation & sanitisation — package id allow-list, UUID regex, `order_`/`pay_`/64-hex patterns all asserted

## Phase 5 — Testing (mandatory)

- [x] 5.1 Unit tests — **18 passing** (`node --test "tests/**/*.test.js"`)
- [x] 5.2 Integration tests — live Supabase REST + Edge Function probes
- [x] 5.3 End-to-end tests — sign-in → order creation → price/amount verification
- [x] 5.4 Authentication tests — signup/sign-in/JWT/`401` gates verified live
- [x] 5.5 Database + RLS tests — SELECT 200 / INSERT 403 / UPDATE 403 / revoked tables 403
- [x] 5.6 Payment sandbox tests — real `rzp_test_` order created (₹9 and ₹29)
- [x] 5.7 Webhook verification tests — 4 attack vectors blocked
- [x] 5.8 Membership access tests — **verified live**: captured payment → 12 grants in DB; unpaid orders → 0 grants
- [ ] 5.9 Regression tests — pending final UI pass
- [x] 5.10 Security tests — `tests/security-invariants.test.js` + `tests/payment-signature.test.js`
- [ ] 5.11 Concurrent user tests — 10 / 50 / 100 / 500 (local or staging only)

## Phase 6 — Self-attack & verification

- [x] 6.1 Access paid books without payment → **must fail — FAILED (blocked)** ✓
- [x] 6.2 Manipulate membership price → **must fail — FAILED (blocked)** ✓
- [x] 6.3 Activate membership with invalid payment → **must fail — FAILED (blocked)** ✓
- [x] 6.4 Duplicate payment creates wrong records → **must fail — FAILED (blocked)** ✓ (idempotency replayed)
- [x] 6.5 Read another user's private data → **must fail — FAILED (blocked)** ✓ (RLS + ownership)
- [ ] 6.6 Expired session reaches protected resource → **pending**
- [ ] 6.7 Failed request leaves inconsistent state → **pending**
- [ ] 6.8 Fix findings and re-run

---

## Phase 7 — Documentation

- [x] 7.1 `PROJECT_RULES.md`
- [x] 7.2 `IMPLEMENTATION_CHECKLIST.md`
- [ ] 7.3 `IMPLEMENTATION_PROGRESS.md`
- [ ] 7.4 `SUPABASE_SETUP.md`
- [ ] 7.5 `PAYMENT_SETUP.md`
- [ ] 7.6 `SECURITY_REPORT.md`
- [ ] 7.7 `TEST_REPORT.md`
- [x] 7.8 `.env.example`

---

## Blockers — need owner input

| # | Blocker | Status |
|---|---|---|
| **B1** | **Pricing model** | ✅ **RESOLVED** — owner chose ₹9 per pack / ₹29 complete library (repo model) |
| **B2** | **Supabase project** | ✅ **RESOLVED** — project was *paused*, not deleted. Resumed 2026-12-05, all data intact |
| **B3** | **Razorpay test keys** | ✅ **RESOLVED** — already present in Edge Function Secrets, verified working |
| **B4** | **Supabase CLI** | ✅ **RESOLVED** — installed (v3.5.0) |
| **B5** | **Rate limiting decision** | ⏳ **OPEN** — add Supabase/Edge rate limiting, or accept risk in test mode? |
| **B6** | **Webhook URL registration** | ⏳ **OPEN** — needs manual Razorpay dashboard step (see §3.5) |
| **B7** | **Email quota exhausted** | ✅ **RESOLVED 2026-12-05** — custom Gmail SMTP enabled; limit 2/hr → **30/hr**; verified with 4 signups (all `200`, `confirmation_sent_at` set) |
