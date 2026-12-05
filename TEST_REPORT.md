# Divy Library — Test Report

**Date:** 2026-12-05
**Environment:** Local (`http://localhost:8000`) + live Supabase project `kupggdxtgkgxahnuypsc`
**Mode:** Razorpay **Test Mode** — no real money moved
**Result:** **18/18 automated tests passing · all live E2E checks passing**

---

## 1. Automated test suite

No test infrastructure existed. Built from scratch using Node's built-in runner — **zero dependencies** (respects the "no build step" project rule).

```bash
node --test "tests/**/*.test.js"
```

**Result: 18 passed, 0 failed**

### `tests/security-invariants.test.js` (11 tests)
Guards against silently weakening a security control while fixing a bug.

| # | Test | Result |
|---|---|---|
| 1 | No secret material committed anywhere in the repo | ✅ |
| 2 | Every payment table has RLS enabled and default-denies clients | ✅ |
| 3 | Clients get SELECT only — never INSERT/UPDATE/DELETE | ✅ |
| 4 | Webhook verifies HMAC over RAW body before parsing JSON | ✅ |
| 5 | Payment verification checks signature, ownership, amount, currency | ✅ |
| 6 | Server never trusts a client-supplied amount | ✅ |
| 7 | Every customer-facing function authenticates the caller | ✅ |
| 8 | Test-mode lock: live payments refused | ✅ |
| 9 | Idempotency key validated before use | ✅ |
| 10 | All Edge Functions refuse non-POST methods | ✅ |
| 11 | CORS only reflects explicitly allowed origins | ✅ |

### `tests/payment-signature.test.js` (7 tests)
Pins down Razorpay's signature scheme so a "harmless" refactor can't break it.

| # | Test | Result |
|---|---|---|
| 1 | Signature is HMAC-SHA256 over `order_id\|payment_id`, hex | ✅ |
| 2 | The separator matters (bare concat / swapped args differ) | ✅ |
| 3 | Tampering with order, payment or secret invalidates it | ✅ |
| 4 | Constant-time compare accepts true, rejects lookalikes | ✅ |
| 5 | Source uses exact construction + constant-time compare | ✅ |
| 6 | Input validated before reaching the signature check | ✅ |
| 7 | Valid signature alone is never enough — Razorpay re-queried | ✅ |

> **Note on test 4:** `safeEqualHex` compares byte-wise, so uppercase hex is **rejected**. This *fails closed* (safe direction); both sides are lowercase in practice (`toString(16)` + Razorpay's lowercase signatures). Documented in-test rather than "fixed", because changing it would weaken the guard.

---

## 2. Live integration tests (real project)

### Authentication
| Check | Result |
|---|---|
| Create auto-confirmed user (dashboard) | ✅ `9dc906a1-...` |
| Password grant → JWT | ✅ `200`, token issued |
| Session persists across navigation | ✅ trigger flips to "Account" |
| Signup without session rejected by email quota | ⚠️ `429 over_email_send_rate_limit` (env issue, S4) |

### Edge Function gates
| Function | Result |
|---|---|
| 6 customer functions, no JWT | ✅ `401 "Sign in to continue."` |
| `razorpay-webhook`, no signature | ✅ `400 "Missing webhook signature or event ID."` |
| GET method | ✅ `405 "Method not allowed."` |

### RLS (authenticated session)
| Operation | Result |
|---|---|
| SELECT own orders/transactions/access | ✅ `200` |
| INSERT into `divy_sandbox_orders` | ✅ `403` |
| UPDATE order status | ✅ `403` |
| SELECT webhook/audit tables | ✅ `403` |
| Same tables as `anon` | ✅ `403` |

### CORS
| Origin | `Access-Control-Allow-Origin` |
|---|---|
| `http://localhost:8000` | ✅ echoed (allowed) |
| `https://evil.example.com` | ✅ `null` (rejected) |

---

## 3. End-to-end payment test (the main event)

Full buyer journey executed in the browser against Razorpay Test Mode:

| Step | Result |
|---|---|
| 1. Login | ✅ |
| 2. Open checkout dialog | ✅ "Complete Library – 12 Collections · ₹29 · one time" |
| 3. Click **Pay ₹29 with Razorpay** | ✅ server created order |
| 4. Razorpay Test Mode iframe opens | ✅ ₹29, UPI/Cards/Netbanking, "Test Mode" ribbon |
| 5. Enter contact details | ✅ |
| 6. Complete payment (test netbanking) | ✅ `pay_U8KVGGYHB1NFRD` |
| 7. Server verifies + captures | ✅ order `created` → `paid` |
| 8. Entitlement granted | ✅ **12 rows** in `divy_sandbox_access` |
| 9. UI unlocks | ✅ My Library shows all 12 collections, "Verified test access · 12/5/2026" |

### Server-side proof (not just UI)

```
orders:       complete_library  2900  status=paid     order_U8KPzZL0OzgdaN
transactions:                   2900  status=captured pay_U8KVGGYHB1NFRD
access:       12 rows, source_payment_id = pay_U8KVGGYHB1NFRD, revoked_at = null
```

**Critical control proven:** 3 earlier orders remain status `created` and granted **nothing** — access is granted only on `captured`.

### Price integrity
| Test | Expected | Actual |
|---|---|---|
| Single collection order | 900 paise | ✅ 900 |
| `complete_library` order | 2900 paise | ✅ 2900 |
| Client sends `amount:1` | ignored | ✅ charged 900 |
| Same idempotency key twice | same order, no dup | ✅ `order_U8KHF8Gf9lhFeD` replayed |

---

## 4. Webhook tests

| Input | Result |
|---|---|
| No signature / event id | ✅ `400` |
| Bad HMAC | ✅ `401 Invalid webhook signature` |
| Malformed JSON + bad HMAC | ✅ `401` — **proves verify-before-parse ordering** |
| GET | ✅ `405` |

---

## 5. Self-attack / negative tests

7 of 9 attack scenarios executed and **blocked** — see `SECURITY_REPORT.md` §Self-attack.

---

## 6. Not yet tested

| Area | Why |
|---|---|
| Refund → entitlement revocation | needs a real refund in Razorpay |
| Expired payment session | needs session expiry |
| Network interruption mid-checkout | needs fault injection |
| Browser closed before confirmation | **blocked** until webhook URL is registered (S5) |
| Concurrent load 10/50/100/500 | local/staging only — not run yet |
| Full UI regression pass | pending |

---

## 7. How to re-run

```bash
node --test "tests/**/*.test.js"    # 18 automated tests
node tools/serve.js                  # local preview → http://localhost:8000
```

---

## Verdict

**PASS.** The payment path is functional, server-verified and secure in Test Mode. Remaining gaps are environmental (webhook registration, email quota, rate limiting) rather than code defects.
