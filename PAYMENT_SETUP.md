# Divy Library — Payment Setup (Razorpay)

**Mode:** Razorpay **Test Mode** (`rzp_test_`) — no real money moves.
**Provider:** Razorpay Standard Checkout. Do not migrate without owner approval.

---

## 1. Pricing (single source of truth)

Declared **once**, server-side, in `supabase/functions/_shared/razorpay.ts`:

| Package | Paise | Rupees |
|---|---|---|
| Single collection (12 packs) | `900` | ₹9 |
| `complete_library` (all 12) | `2900` | ₹29 |

- Amounts are always in **paise**. ₹9 = 900, ₹29 = 2900.
- The browser copy (`payments.js`, `app.js`, `index.html`) is **display only**.
- The server ignores any `amount` sent by the client. **Verified live:** sending `amount:1` still charged 900.

> Owner decision 2026-12-05: keep the repo's ₹9/₹29 model. The ₹79 figure from earlier notes is **not** used.

---

## 2. Secrets

Set in Supabase → Edge Functions → Secrets (never in the repo):

| Name | Purpose |
|---|---|
| `RAZORPAY_TEST_KEY_ID` | Key ID shown in checkout |
| `RAZORPAY_TEST_KEY_SECRET` | Signs/verifies server-side calls |
| `RAZORPAY_TEST_WEBHOOK_SECRET` | HMAC key for webhook verification |
| `PAYMENT_MODE` | must be `test` |
| `ENABLE_LIVE_PAYMENTS` | must be `false` |
| `PAYMENT_ALLOWED_ORIGINS` | CORS allow-list |

The functions **refuse** to run if `PAYMENT_MODE != test` or `ENABLE_LIVE_PAYMENTS` is truthy.

---

## 3. Payment flow (verified end-to-end)

```
1. User logs in                     → JWT issued
2. User picks a pack                → checkout dialog opens
3. POST razorpay-create-order       → server looks up PACKAGES[package_id]
                                      + idempotency_key → creates Razorpay order
4. Razorpay checkout opens          → user pays in Test Mode
5. razorpay-verify-payment          → HMAC(order_id|payment_id) checked
                                      + payment re-fetched from Razorpay
                                      + amount/currency/order re-checked
                                      + only "captured" grants access
6. divy_record_sandbox_payment RPC  → writes transaction + 12 access rows
7. Webhook (backup path)            → HMAC over raw body, deduped on event_id
```

**Backend is the source of truth.** Access is never granted from a frontend callback alone.

### Live verification (2026-12-05)
| Stage | Result |
|---|---|
| Order | `order_U8KPzZL0OzgdaN` → `paid` |
| Payment | `pay_U8KVGGYHB1NFRD` → `captured` |
| Grants | **12 rows** in `divy_sandbox_access`, `revoked_at = null` |
| Unpaid orders | 3 × `created` → **0 grants** |

---

## 4. Idempotency

`razorpay-create-order` requires `idempotency_key` (UUID) **in the request body**.

- Malformed key → `400 A valid checkout request key is required.`
- Same key reused → **same `order_id` replayed**, no duplicate row. **Verified live.**

---

## 5. Webhook — ⚠️ ACTION REQUIRED

The webhook endpoint is implemented and its HMAC gate is verified, **but the URL is not yet registered in Razorpay.**

**Why it matters:** if a buyer closes the browser after paying but before `verify-payment` returns, the *webhook* is what activates their membership. Without registration, those payments stay unfulfilled.

### Manual steps (owner)
1. Razorpay Dashboard → **Settings → Webhooks → Add New Webhook**
2. URL: `https://kupggdxtgkgxahnuypsc.supabase.co/functions/v1/razorpay-webhook`
3. Secret: must equal `RAZORPAY_TEST_WEBHOOK_SECRET`
4. Events: `payment.captured`, `payment.failed`, `refund.processed`
5. Save (Test Mode)

### Verified webhook behaviour
| Input | Response |
|---|---|
| No signature / no event id | `400 Missing webhook signature or event ID.` |
| Bad HMAC | `401 Invalid webhook signature.` (checked **before** JSON parse) |
| Malformed JSON | `401 Invalid webhook signature.` (proves verify-before-parse ordering) |
| GET | `405 Method not allowed.` |

Duplicates are deduped on `x-razorpay-event-id` (unique violation `23505` handled).

---

## 6. Lifecycle coverage

| Case | Behaviour | Status |
|---|---|---|
| Success | capture → grant | ✅ verified live |
| Failure | `razorpay-record-failure` | code-verified |
| Cancel | `razorpay-cancel-checkout` | code-verified |
| Pending | no access until `captured` | ✅ verified live |
| Duplicate | idempotency replay | ✅ verified live |
| Bad signature | `400`, no grant | ✅ verified live |
| Price tampering | client amount ignored | ✅ verified live |
| Webhook duplicate | deduped on event id | code-verified |
| Refund | revoke on full refund | code-verified, **not yet live-tested** |
| Expired / interrupted | — | **not yet tested** |
| Browser closed | relies on webhook | **blocked on §5** |

---

## 7. Test card (sandbox only)

Use **Razorpay's test instruments only — never real card details.**

- Test card: `4111 1111 1111 1111` (or Razorpay's published test cards)
- Expiry: any future date · CVV: `123`
- Test UPI: `success@razorpay`

The live payment completed via **netbanking** in Test Mode.

---

## 8. Going live (not approved yet)

Requires explicit owner approval, and:
1. `PAYMENT_MODE=live`, `ENABLE_LIVE_PAYMENTS=true`
2. Live key id/secret + live webhook secret
3. Live webhook URL registered
4. Re-run the full test suite
5. Confirm prices and DB constraints still match
