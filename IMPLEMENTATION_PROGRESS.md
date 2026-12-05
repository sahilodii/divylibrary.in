# Divy Library — Implementation Progress

**Last updated:** 2026-12-05
**Overall status:** Phases 1–6 largely complete and live-verified. Phase 7 (docs) completed. Remaining work is listed at the end.

---

## Summary

| Phase | Name | Status |
|---|---|---|
| 1 | Project analysis | ✅ Complete |
| 2 | Supabase configuration | ✅ Complete (2 manual items open) |
| 3 | Payment gateway integration | ✅ Core flow verified end-to-end |
| 4 | Security review | ✅ 15/16 verified (1 decision open) |
| 5 | Testing | ✅ Automated + live tests passing |
| 6 | Self-attack & verification | ✅ 5/8 attacks proven blocked |
| 7 | Documentation | ✅ Complete |

---

## What was done

### Phase 1 — Analysis
- Mapped the repo: root is canonical; `divylibrary.in/` (nested, own `.git`) and `__l5e/` are reference/artifacts.
- Read all 7 Edge Functions, `_shared/razorpay.ts`, and all 3 migrations.
- Confirmed **no secrets committed** (Razorpay / service-role / `.env` scan clean).
- Created `PROJECT_RULES.md` and `IMPLEMENTATION_CHECKLIST.md`.

### Phase 2 — Supabase configuration
- **Key finding:** project `kupggdxtgkgxahnuypsc` was **PAUSED, not deleted**. Resumed it; all tables, RLS policies, Edge Functions, secrets and 2 existing users were restored.
- Verified **RLS live**: SELECT → 200 (own rows), INSERT → 403, UPDATE → 403, webhook/audit tables → 403 even when authenticated.
- **Added missing secret** `PAYMENT_ALLOWED_ORIGINS` (was absent; local dev would have failed CORS).
- Verified **CORS live**: allowed origin echoed, `https://evil.example.com` → `null`.

### Phase 3 — Payments
- Pricing confirmed by owner: **₹9 per pack / ₹29 complete library**. No price changes required.
- **Full E2E payment completed in Razorpay Test Mode:**
  - Order `order_U8KPzZL0OzgdaN` → status `paid`
  - Payment `pay_U8KVGGYHB1NFRD` → status `captured`
  - **12 access rows** written to `divy_sandbox_access`, each with `source_payment_id`, `revoked_at = null`
  - My Library UI unlocked all 12 collections
- Proved **server is source of truth**: 3 earlier unpaid orders (status `created`) granted **nothing**.

### Phase 4 — Security
- Live attacks blocked: no-auth → 401, bad package → 400, bad idempotency key → 400, wrong method → 405, client-supplied `amount:1` → **ignored**, forged signature → **400, no grant**.
- Webhook: no signature → 400, bad HMAC → 401 **before JSON parse** (raw-body HMAC ordering proven).

### Phase 5 — Testing
- Built test infra from scratch (none existed): **18 passing tests** via `node --test "tests/**/*.test.js"`.
- Live integration tests against Supabase REST + Edge Functions.

### Phase 6 — Self-attack
- 5 of 8 attack scenarios proven blocked (see checklist §6).

### Phase 7 — Documentation
- All 7 mandatory deliverables written.

---

## Open items

### Needs owner (manual dashboard)
| # | Item |
|---|---|
| 1 | **Register webhook URL in Razorpay Test Mode** — without it, browser-closed payments never activate |
| 2 | **Supabase email quota exhausted** (`429 over_email_send_rate_limit`) — real signups can't get confirmation mail |
| 3 | **Rate limiting decision** — implement, or accept risk in test mode |

### Code work remaining
- Edge cases not yet exercised live: refund revocation, expired session, network interruption, browser-closed-before-confirmation.
- Regression pass (`5.9`) and load tests 10/50/100/500 (local only).
- Known issues: `styles.css` vs `styles.src.css` divergence; missing `og-image.jpg`; collection list duplicated across 4 files.

---

## How to verify what's here

```bash
node --test "tests/**/*.test.js"   # 18 tests
node tools/serve.js                # local preview on :8000
```
