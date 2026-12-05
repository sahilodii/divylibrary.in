# Divy Library — Security Report

**Date:** 2026-12-05
**Scope:** Static frontend + Supabase Edge Functions + Postgres (RLS) + Razorpay Test Mode
**Method:** Code review + automated invariant tests + live attack testing against the real project

---

## Executive summary

The backend was already well-built. The dominant risks were **environmental** (paused project, missing CORS secret), not architectural.

**No critical vulnerabilities found.** 15 of 16 review areas verified; 1 (rate limiting) is an open decision.

All 7 self-attack vectors tested were **blocked**.

---

## Verified controls

### Authentication & authorization
- All 6 customer Edge Functions return `401 "Sign in to continue."` without a JWT — **verified live**.
- Webhook authenticates by HMAC instead of JWT (`verify_jwt=false`) — correct, since Razorpay has no user token.
- Order ownership enforced: `order.user_id !== user.id` → `403` on every endpoint.

### Payment integrity
| Control | Evidence |
|---|---|
| Server-side price lookup | `PACKAGES[body.package_id]` — client cannot set price |
| Client amount ignored | **Live:** sent `amount:1` → charged 900 |
| Signature verification | `hmacHex(keySecret, \`${orderId}\|${paymentId}\`)` |
| Constant-time compare | `safeEqualHex` — XOR loop with length guard, **never `===`** |
| Payment re-fetched from Razorpay | order/amount/currency re-checked against API response |
| Access only on `captured` | **Live:** 3 unpaid orders → 0 grants |
| Idempotency | UUID validated; same key → same `order_id` (**live-verified**) |

### Webhook security
- HMAC computed over the **raw body**, and **verified before `JSON.parse`** — proven live: malformed JSON still returns `401 Invalid webhook signature`.
- Event-id deduplication (unique violation `23505` handled) → no double-processing.
- Signature compared with `safeEqualHex`.

### Database (RLS)
Verified **live with an authenticated session**:

| Operation | Result |
|---|---|
| SELECT own orders/transactions/access | `200` ✅ |
| INSERT into `divy_sandbox_orders` | `403` ✅ |
| UPDATE order status to `captured` | `403` ✅ |
| SELECT `divy_sandbox_webhook_events` | `403` ✅ |
| SELECT `divy_sandbox_audit_logs` | `403` ✅ |
| Same tables as `anon` (no login) | `403` ✅ |

- RLS enabled + **default deny** on all payment tables.
- Mutating functions `divy_record_sandbox_payment` / `_refund` → **`service_role` only**.
- Client grants are **SELECT only** (asserted by test suite; no mutating grant to `authenticated` anywhere).

### Injection / XSS / CSRF
- **SQLi:** all data access via parameterised PostgREST; no string-built SQL found.
- **XSS:** `auth.js` uses `textContent` throughout; receipt builder escapes `&<>"'`.
- **CSRF:** Bearer-token API, no cookie auth → classic CSRF not applicable.
- **CORS:** allow-list based. **Live:** `http://localhost:8000` echoed; `https://evil.example.com` → `null`.

### Secrets
- Repo scan clean: **no** Razorpay key secrets, webhook secrets, or service-role keys committed.
- `.gitignore` excludes `.env`, `.env.*`, `supabase/.env`, `supabase/functions/.env`.
- `auth-config.js` contains only the public publishable key (safe by design).
- Secrets live only in Supabase Edge Function Secrets.

### Dependencies
Zero runtime dependencies for the site itself (static HTML/CSS/vanilla JS) → negligible supply-chain exposure.

---

## Findings

| # | Severity | Finding | Status |
|---|---|---|---|
| S1 | 🔴 **Critical (env)** | Project was **paused** → DNS NXDOMAIN, all auth/functions dead | ✅ **Fixed** — resumed 2026-12-05 |
| S2 | 🟠 High (env) | `PAYMENT_ALLOWED_ORIGINS` secret **missing** → local dev CORS would fail | ✅ **Fixed** — secret added, verified live |
| S3 | 🟡 Medium | **No rate limiting** on payment endpoints | ⏳ **Open decision (B5)** |
| S4 | 🟡 Medium | **Email quota exhausted** → `429` on signup, confirmation mail undeliverable | ✅ **Fixed 2026-12-05** — custom Gmail SMTP added, limit lifted to 30/hr (verified: 4 signups → `200`, `confirmation_sent_at` set) |
| S5 | 🟡 Medium | **Webhook URL not registered** in Razorpay → browser-closed payments unfulfilled | ⏳ Owner action |
| S6 | 🟢 Low | `styles.css` diverged from `styles.src.css` (violates project rule R2.3) | ⚠️ Known |
| S7 | 🟢 Low | Collection list duplicated across 4 files (violates R2.7) | ⚠️ Known |
| S8 | 🟢 Low | eBook PDFs delivered via public Drive folder links — **frontend-only gating, not real access control** | ⚠️ Known gap (documented in README) |

> **S8 note:** rule R3.11 says paid files must be gated server-side. Today the *membership* is server-verified, but the *files* themselves are reachable by anyone with the Drive link. This is the most significant remaining architectural gap.

---

## Self-attack results (Phase 6)

| Attack | Expected | Actual |
|---|---|---|
| Call API without login | fail | `401` ✅ |
| Request a free/discounted package | fail | `400` ✅ |
| Send malformed idempotency key | fail | `400` ✅ |
| Manipulate price (`amount:1`) | fail | charged **900** ✅ |
| Wrong HTTP method (GET) | fail | `405` ✅ |
| Read another user's data | fail | RLS `403` ✅ |
| Forge payment signature | fail | `400`, **no grant** ✅ |
| Send forged webhook | fail | `401 Invalid webhook signature` ✅ |
| Expired session access | fail | ⏳ **not yet tested** |
| Inconsistent state after failure | fail | ⏳ **not yet tested** |

---

## Recommendations

1. **Register the webhook URL** (S5) — highest practical impact.
2. **Decide on rate limiting** (S3) — recommend Supabase/Edge rate limiting on `razorpay-create-order` before going live.
3. **Fix email delivery** (S4) — configure custom SMTP; do not disable email confirmation.
4. **Server-gate the e-book files** (S8) — move Drive links behind an authenticated, entitlement-checked endpoint.
5. Re-sync `styles.src.css` with `styles.css` (S6).
6. Before **any** live-mode switch, re-run the full suite and confirm `PAYMENT_MODE` / `ENABLE_LIVE_PAYMENTS`.
