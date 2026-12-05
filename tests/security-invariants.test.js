// Structural security regression tests.
//
// These run against the real source files with zero dependencies and fail the
// build if a security invariant is broken. They exist to stop the "silently
// weakening a guard while fixing a bug" failure mode.
//
// Run: node --test tests/

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const FUNCTIONS = [
  "razorpay-create-order",
  "razorpay-verify-payment",
  "razorpay-record-failure",
  "razorpay-cancel-checkout",
  "razorpay-payment-history",
  "razorpay-webhook",
  "razorpay-admin",
];

const src = Object.fromEntries(
  [...FUNCTIONS.map((f) => [`supabase/functions/${f}/index.ts`, read(`supabase/functions/${f}/index.ts`)]),
   ["supabase/functions/_shared/razorpay.ts", read("supabase/functions/_shared/razorpay.ts")]]
);

const shared = src["supabase/functions/_shared/razorpay.ts"];

test("no secret material is committed anywhere in the repo", () => {
  const walk = (dir, out = []) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, out);
      else out.push(full);
    }
    return out;
  };

  const forbidden = [
    /rzp_live_[A-Za-z0-9]{8,}/,     // live Razorpay key
    /rzp_test_[A-Za-z0-9]{16,}/,     // real (long) test secret key id
    /whsec_[A-Za-z0-9]{8,}/,         // webhook secret value
    /sk_live_[A-Za-z0-9]/,           // Stripe-style live secret
    /service_role["'\s]*[:=]\s*["'][A-Za-z0-9_-]{20,}/,
    /SUPABASE_SERVICE_ROLE_KEY["'\s]*[:=]\s*["'][A-Za-z0-9_-]{20,}/,
  ];

  const exts = new Set([".js", ".ts", ".html", ".md", ".json", ".toml", ".sql", ".txt", ".example"]);
  const offenders = [];

  for (const file of walk(ROOT)) {
    if (!exts.has(path.extname(file))) continue;
    const rel = path.relative(ROOT, file).replaceAll("\\", "/");
    // auth-config.js legitimately holds the PUBLIC anon key.
    if (rel === "auth-config.js") continue;
    const text = fs.readFileSync(file, "utf8");
    for (const pattern of forbidden) {
      if (pattern.test(text)) offenders.push(`${rel} -> ${pattern}`);
    }
  }

  assert.deepEqual(offenders, [], `Secret-like material found:\n${offenders.join("\n")}`);
});

test("every payment table has RLS enabled and default-denies clients", () => {
  const sql = read("supabase/migrations/202611250002_razorpay_sandbox.sql");
  const tables = [
    "divy_sandbox_orders",
    "divy_sandbox_transactions",
    "divy_sandbox_access",
    "divy_sandbox_refunds",
    "divy_sandbox_webhook_events",
    "divy_sandbox_audit_logs",
  ];

  for (const t of tables) {
    // Explicit enable, or covered by the DO block loop.
    const explicit = new RegExp(`alter table public\\.${t} enable row level security`, "i").test(sql);
    const inLoop = ["divy_sandbox_orders", "divy_sandbox_transactions", "divy_sandbox_access", "divy_sandbox_refunds"].includes(t)
      && /foreach t in array array\[[^\]]*divy_sandbox_orders[^\]]*\]/.test(sql)
      && /enable row level security/.test(sql);
    assert.ok(explicit || inLoop, `RLS not enabled on ${t}`);
  }

  // Webhook + audit tables must be fully revoked from clients.
  assert.match(sql, /revoke all on table public\.divy_sandbox_webhook_events from public, anon, authenticated/);
  assert.match(sql, /revoke all on table public\.divy_sandbox_audit_logs from public, anon, authenticated/);
});

test("clients get SELECT only on payment tables - never INSERT/UPDATE/DELETE", () => {
  const sql = read("supabase/migrations/202611250002_razorpay_sandbox.sql");

  // Grants appear in two forms: literally, and inside the DO block as
  //   execute format('grant select on table public.%I to authenticated', t)
  // which loops over the four payment tables. So we assert on the grant
  // STATEMENTS, not on the number of tables they cover.
  const grants = [...sql.matchAll(/grant\s+([a-z,\s]+?)\s+on\s+table\s+public\.(%I|\w+)\s+to\s+authenticated/gi)];
  assert.ok(grants.length >= 1, "expected at least one table grant to authenticated");

  for (const [, privs] of grants) {
    const clean = privs.replace(/\s+/g, " ").trim().toLowerCase();
    assert.equal(clean, "select", `grants "${clean}" to authenticated - must be select only`);
  }

  // The single grant must be the one issued inside the DO loop, covering the
  // four payment tables, and it must revoke first (default deny).
  assert.match(sql, /revoke all on table public\.%I from public, anon, authenticated/);
  assert.match(sql, /foreach t in array array\['divy_sandbox_orders','divy_sandbox_transactions','divy_sandbox_access','divy_sandbox_refunds'\]/);

  // There must be no mutating grant to `authenticated` anywhere in the file.
  const mutating = [...sql.matchAll(/grant\s+(insert|update|delete|truncate|references|trigger)[\s\S]{0,80}?to\s+authenticated/gi)];
  assert.deepEqual(
    mutating.map((m) => m[0].replace(/\s+/g, " ")),
    [],
    "found a mutating grant to the authenticated role"
  );

  // And the functions that mutate must be service_role only.
  assert.match(sql, /grant execute on function public\.divy_record_sandbox_payment[^\n]*to service_role/);
  assert.match(sql, /revoke all on function public\.divy_record_sandbox_payment[^\n]*from public, anon, authenticated/);
});

test("webhook verifies HMAC over the RAW body before parsing JSON", () => {
  const code = src["supabase/functions/razorpay-webhook/index.ts"];

  const readRaw = code.indexOf("await req.text()");
  const verify = code.indexOf("hmacHex(getWebhookSecret(),raw)");
  const parse = code.indexOf("JSON.parse(raw)");

  assert.ok(readRaw > -1, "webhook must read the raw body");
  assert.ok(verify > -1, "webhook must compute the expected signature");
  assert.ok(parse > -1, "webhook must parse JSON");

  assert.ok(readRaw < verify, "raw body must be read before verifying");
  assert.ok(verify < parse, "signature MUST be verified before JSON.parse (raw-body HMAC)");

  // Deduplication on the provider event id.
  assert.match(code, /x-razorpay-event-id/);
  assert.match(code, /23505/, "must handle unique-violation for duplicate webhook events");
});

test("payment verification checks signature, ownership, amount and currency", () => {
  const code = src["supabase/functions/razorpay-verify-payment/index.ts"];

  // Signature check.
  assert.match(code, /hmacHex\(keySecret,\s*`\$\{orderId\}\|\$\{paymentId\}`\)/);
  assert.match(code, /safeEqualHex\(expected,\s*signature\)/);

  // Ownership: the order must belong to the caller.
  assert.match(code, /order\.user_id !== user\.id/);

  // Amount + currency must be re-checked against Razorpay's own API response,
  // not just the client-supplied values.
  assert.match(code, /Number\(payment\.amount\) !== order\.amount_paise/);
  assert.match(code, /payment\.currency !== order\.currency/);
  assert.match(code, /payment\.order_id !== orderId/);

  // Access is only granted for a captured payment.
  assert.match(code, /divy_record_sandbox_payment/);
  assert.match(code, /normalized === "captured"/);
});

test("the server never trusts a client-supplied amount", () => {
  const createOrder = src["supabase/functions/razorpay-create-order/index.ts"];

  // The package is looked up from the server-side PACKAGES table by id only.
  assert.match(createOrder, /isPackageId\(body\.package_id\)/);
  assert.match(createOrder, /PACKAGES\[body\.package_id\]/);
  assert.doesNotMatch(createOrder, /body\.amount/, "create-order must not read an amount from the request");

  // Price source of truth lives in _shared.
  assert.match(shared, /export const PACKAGES/);
  assert.equal(/amount:\s*900/.test(shared), true, "single collection price must be 900 paise (₹9)");
  assert.equal(/amount:\s*2900/.test(shared), true, "complete library price must be 2900 paise (₹29)");
});

test("every customer-facing function authenticates the caller", () => {
  // payment-history, create-order, verify-payment, record-failure, cancel-checkout
  // must all call requireUser. webhook authenticates by HMAC instead.
  for (const f of ["razorpay-create-order", "razorpay-verify-payment", "razorpay-record-failure", "razorpay-cancel-checkout", "razorpay-payment-history"]) {
    assert.match(src[`supabase/functions/${f}/index.ts`], /requireUser\(req\)/, `${f} must authenticate the caller`);
  }
  assert.doesNotMatch(src["supabase/functions/razorpay-webhook/index.ts"], /requireUser/);
});

test("test-mode lock: live payments are refused", () => {
  assert.match(shared, /PAYMENT_MODE/);
  assert.match(shared, /ENABLE_LIVE_PAYMENTS/);
  assert.match(shared, /rzp_test_/);
  assert.match(shared, /Only Razorpay Test Mode is enabled/);
});

test("idempotency key is validated before use", () => {
  const code = src["supabase/functions/razorpay-create-order/index.ts"];
  assert.match(code, /idempotency_key/);
  assert.match(code, /\^\[a-f0-9-\]\{36\}\$/i, "idempotency key must be a UUID");
  // Existing order with the same key is replayed, not duplicated.
  assert.match(code, /eq\("idempotency_key",\s*idempotencyKey\)/);
});

test("all Edge Functions refuse non-POST methods", () => {
  for (const f of FUNCTIONS) {
    if (f === "razorpay-admin") continue; // admin uses its own dispatch
    assert.match(src[`supabase/functions/${f}/index.ts`], /Method not allowed/, `${f} must reject non-POST`);
  }
});

test("CORS only reflects explicitly allowed origins", () => {
  assert.match(shared, /PAYMENT_ALLOWED_ORIGINS/);
  // Must never echo an arbitrary Origin back.
  assert.doesNotMatch(shared, /"Access-Control-Allow-Origin":\s*origin\s*,\s*"Access-Control-Allow-Origin"/);
  assert.match(shared, /allowed\s*=/, "origin must be checked against an allow-list");
});
