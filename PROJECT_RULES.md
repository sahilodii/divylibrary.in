# Divy Library — Project Rules

Binding rules for every contributor and AI agent working on this repository.
Violating a rule requires explicit approval from the project owner first.

---

## 1. Product and pricing

| Rule | Detail |
|---|---|
| **R1.1** | The product is a digital e-book library. The membership price is **₹79, one-time (lifetime)**. |
| **R1.2** | Prices are declared **once**, server-side, in `supabase/functions/_shared/razorpay.ts` (`PACKAGES`). |
| **R1.3** | Browser copies of a price are **display only**. The server amount is always what is charged. |
| **R1.4** | Amounts are stored and sent in **paise**. ₹79 = `7900`. Never mix rupees and paise. |
| **R1.5** | Any price change updates `PACKAGES` first, then every display copy, then the functions are redeployed. |

## 2. Architecture

| Rule | Detail |
|---|---|
| **R2.1** | The site is **static HTML + CSS + vanilla JS**. No bundler, no framework, no build step. |
| **R2.2** | `index.html` is the single page. Keep it readable and hand-formatted; do not minify it. |
| **R2.3** | `styles.css` is the single stylesheet. `styles.src.css` must stay byte-identical to it. |
| **R2.4** | Client scripts talk through the small `window.DIVY_*` contracts (`DIVY_LIBRARY`, `DIVY_AUTH`, `DIVY_PAYMENTS`, `DIVY_AUTH_CONFIG`). Do not invent new global channels. |
| **R2.5** | Server work lives in Supabase Edge Functions under `supabase/functions/`. Shared helpers live only in `_shared/razorpay.ts`. |
| **R2.6** | Database changes are **append-only migrations** in `supabase/migrations/`. Never edit an applied migration; add a new one. |
| **R2.7** | Do not duplicate services, package lists, or collection data that already exist. Prefer importing from `_shared/`. |

## 3. Security — non-negotiable

| Rule | Detail |
|---|---|
| **R3.1** | **Never** commit or print a Razorpay key secret, webhook secret, service-role key, or database password. |
| **R3.2** | `auth-config.js` may contain only the public anon/publishable key. Nothing else. |
| **R3.3** | Secrets live only in **Supabase Edge Function Secrets** (or a local `.env`, which is git-ignored). |
| **R3.4** | The **backend is the source of truth** for amount, payment status, and entitlement. |
| **R3.5** | **Never** grant access from a frontend payment callback alone. Always verify server-side with Razorpay. |
| **R3.6** | Webhooks must be HMAC-verified against the raw body **before** any parsing. |
| **R3.7** | Every mutating payment endpoint must be idempotent. Duplicate requests and duplicate webhooks must not double-grant. |
| **R3.8** | Row Level Security stays **enabled** on every user-facing table. Default deny; grant the minimum. |
| **R3.9** | The client gets `SELECT` only on payment tables. All writes go through `service_role`. |
| **R3.10** | Never weaken or bypass an RLS policy to make a feature work. Fix the design instead. |
| **R3.11** | Paid e-book files must be gated server-side. Frontend-only hiding is not access control. |

## 4. Payments

| Rule | Detail |
|---|---|
| **R4.1** | Use **Razorpay**. Do not migrate providers without written approval. |
| **R4.2** | Stay in **Test Mode** (`rzp_test_`) until the owner explicitly approves going live. |
| **R4.3** | `PAYMENT_MODE` must be `test` and `ENABLE_LIVE_PAYMENTS` must be `false`. The functions enforce this. |
| **R4.4** | Every checkout carries an `idempotency_key`; reuse it for retries of the same purchase. |
| **R4.5** | Verify signature, order id, amount, currency, and status against Razorpay before recording. |
| **R4.6** | Handle: success, failure, cancel, pending, duplicate, expired, network interruption, verification failure, webhook retry, webhook duplicate, refund, and browser-closed-before-confirmation. |
| **R4.7** | Never perform a real payment without explicit approval. |

## 5. Data safety

| Rule | Detail |
|---|---|
| **R5.1** | **Never** delete, reset, or overwrite existing user or payment records. |
| **R5.2** | No destructive migration or production deployment without approval. |
| **R5.3** | Test data is isolated in `divy_sandbox_*` tables and never mixed with production entitlements. |
| **R5.4** | Prefer `create table if not exists`, `on conflict ... do nothing/update`, and additive migrations. |

## 6. Quality

| Rule | Detail |
|---|---|
| **R6.1** | A task is **not complete until it is verified** by running it, not by reading the code. |
| **R6.2** | Do not break existing working functionality. |
| **R6.3** | Do not unnecessarily change the UI. |
| **R6.4** | Follow existing naming, formatting, and structure. |
| **R6.5** | Report every step that needs **manual action** in a dashboard clearly and separately. |
| **R6.6** | Document what you change. Update `IMPLEMENTATION_PROGRESS.md` as you go. |
| **R6.7** | Load testing only in local/staging. **Never** against production. |

## 7. File map — what may change

| File | Rule |
|---|---|
| `index.html`, `styles.css`, `app.js`, `extras.js`, `auth.js`, `payments.js` | Editable; keep structure and style consistent. |
| `supabase/functions/**` | Editable; keep `_shared/razorpay.ts` as the single source of truth. |
| `supabase/migrations/*.sql` | **Append-only.** Never edit an already-applied file. |
| `auth-config.js` | Public anon key only. |
| `.env.example` | Names only, never values. |
| `divylibrary.in/` (nested) | **Read-only reference.** Not the canonical source. |
| `__l5e/` | Build/deployment artifacts. Not source. Do not edit. |

## 8. Canonical source

The **repository root** is canonical: readable, hand-formatted, git-tracked.

The nested `divylibrary.in/` folder is an older minified copy kept only as a
reference for its ₹79 pricing. It must not be edited, deployed, or treated as
source of truth.
