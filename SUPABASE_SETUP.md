# Divy Library — Supabase Setup

**Project ref:** `kupggdxtgkgxahnuypsc`
**Region:** ap-southeast-2
**Status:** Active (was paused; resumed 2026-12-05)

---

## 1. Project recovery (paused projects)

Free Supabase projects are **paused after inactivity** — this is *not* deletion. All data stays safe.

**Symptoms:** DNS returns `NXDOMAIN`, site can't reach auth/functions.

**Fix:**
1. Go to https://supabase.com/dashboard
2. Open the project → click **Resume project**
3. Wait ~60 seconds
4. Verify: DNS resolves, `/auth/v1/health` returns 200

**Verified 2026-12-05:** resume restored tables, RLS policies, all 7 Edge Functions, all secrets, and the 2 existing users. Nothing was lost.

> Data can be resumed from the dashboard until **08 Jan 2028**.

---

## 2. Client configuration

`auth-config.js` holds **only** the public anon/publishable key. Never put anything else there.

```
SUPABASE_URL    = https://kupggdxtgkgxahnuypsc.supabase.co
PUBLISHABLE KEY = sb_publishable_...
```

The service-role key exists only as the auto-managed `SUPABASE_SERVICE_ROLE_KEY` Edge secret. It must never reach browser code.

---

## 3. Edge Function secrets

Set in **Dashboard → Edge Functions → Secrets**:

| Name | Value | Notes |
|---|---|---|
| `RAZORPAY_TEST_KEY_ID` | `rzp_test_...` | ✅ present |
| `RAZORPAY_TEST_KEY_SECRET` | (secret) | ✅ present |
| `RAZORPAY_TEST_WEBHOOK_SECRET` | (secret) | ✅ present |
| `PAYMENT_MODE` | `test` | ✅ present |
| `ENABLE_LIVE_PAYMENTS` | `false` | ✅ present |
| `PAYMENT_ALLOWED_ORIGINS` | see below | ✅ **added 2026-12-05** |

`PAYMENT_ALLOWED_ORIGINS` (comma-separated):
```
http://localhost,http://localhost:8000,http://127.0.0.1,http://127.0.0.1:8000,https://divylibrary.in,https://www.divylibrary.in
```

> **Never commit these values.** They live only in the dashboard.

---

## 4. Database migrations

Apply in filename order (append-only — never edit an applied file):

1. `202611250001_member_library.sql` — `user_saved_packs`, `user_pack_purchases`
2. `202611250002_razorpay_sandbox.sql` — 6 `divy_sandbox_*` tables, RLS, `divy_record_sandbox_payment` / `_refund`
3. `20261125173000_sandbox_access_deduplication.sql` — partial unique index on active grants

### Security posture (verified live)
- **RLS enabled + default deny** on every payment table
- Client gets **SELECT only** — INSERT → `403`, UPDATE → `403`
- `divy_sandbox_webhook_events` and `divy_sandbox_audit_logs` → `403` **even when authenticated**
- `divy_record_sandbox_payment` / `_refund` granted to **`service_role` only**

### REST status codes when probing
| Code | Meaning |
|---|---|
| `42501` | table **exists**, permission denied ✅ |
| `42P01` | table **missing** ❌ |

---

## 5. Edge Functions

All 7 are deployed and responding:

| Function | Auth gate |
|---|---|
| `razorpay-create-order` | `requireUser` → 401 |
| `razorpay-verify-payment` | `requireUser` → 401 |
| `razorpay-record-failure` | `requireUser` → 401 |
| `razorpay-cancel-checkout` | `requireUser` → 401 |
| `razorpay-payment-history` | `requireUser` → 401 |
| `razorpay-admin` | `requireUser` → 401 |
| `razorpay-webhook` | **HMAC** (`verify_jwt=false`) → 400/401 |

Deploy with:
```bash
supabase functions deploy razorpay-webhook --no-verify-jwt
supabase functions deploy razorpay-create-order   # (and the rest)
```

---

## 6. Email sending — RESOLVED (2026-12-05)

**Problem:** built-in Supabase SMTP was hard-limited to **2 emails/hour** (free plan, field locked) → `429 over_email_send_rate_limit`.

**Fix applied:** enabled **custom SMTP** (Authentication → Emails → SMTP Settings).

| Setting | Value |
|---|---|
| Sender email | `knowledgebydigitallibrary@gmail.com` |
| Sender name | `Divy Library` |
| Host | `smtp.gmail.com` |
| Port | `587` |
| Username | `knowledgebydigitallibrary@gmail.com` |
| Password | Gmail **App Password** (16 chars) — stored encrypted, never echoed back |

**Result:** rate limit raised **2/hr → 30/hr**.

**Verified:** 4 signups executed, all returned `200` with `confirmation_sent_at` set (proves the email was dispatched to SMTP).

> ⚠️ Supabase shows an advisory: *"the SMTP provider you entered is designed for sending personal rather than transactional email messages. Email deliverability may be impacted."* This is a warning, not an error. Gmail may throttle or flag bulk auth email. If deliverability becomes a problem, migrate to a transactional provider (Resend, SendGrid, Mailgun) — same form, different credentials.

> **Never disable "Confirm email"** to work around sending problems. It removes email verification entirely.

---

## 7. Test account used for QA

```
email:    qa-e2e-1796465073132@example.com
password: QaTest!2026#divy
```
Auto-confirmed, created via dashboard. Safe to delete after testing.
**Never modify the 2 real user accounts.**
