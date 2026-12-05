// Payment signature verification tests.
//
// Razorpay signs a payment as:
//   hex( HMAC_SHA256( key_secret, order_id + "|" + payment_id ) )
//
// The Edge Function must build exactly that string and compare it in
// constant time. These tests pin the construction down so a well-meaning
// refactor (swapping the separator, signing the wrong field, using a plain
// === compare) fails loudly.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const verifySrc = fs.readFileSync(path.join(ROOT, "supabase/functions/razorpay-verify-payment/index.ts"), "utf8");
const sharedSrc = fs.readFileSync(path.join(ROOT, "supabase/functions/_shared/razorpay.ts"), "utf8");

/** Reference implementation of Razorpay's documented signature scheme. */
function razorpaySignature(keySecret, orderId, paymentId) {
  return crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
}

/** Mirrors the constant-time comparison used by safeEqualHex(). */
function constantTimeEqual(a, b) {
  if (!/^[a-f0-9]+$/i.test(a) || !/^[a-f0-9]+$/i.test(b) || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const KEY = "rzp_test_1DP5mmOlF5G5th";
const SECRET = "thisisasecretkeyforunit testing";
const ORDER = "order_NbQvGvTlbjDvHS";
const PAY = "pay_NbQx2fTlbbDvHs";

test("signature is HMAC-SHA256 over order_id|payment_id, hex encoded", () => {
  const sig = razorpaySignature(SECRET, ORDER, PAY);

  assert.match(sig, /^[a-f0-9]{64}$/, "must be a 64-char lowercase hex digest");

  // Recompute independently to confirm the construction.
  const manual = crypto
    .createHmac("sha256", SECRET)
    .update(ORDER)
    .update("|")
    .update(PAY)
    .digest("hex");
  assert.equal(sig, manual);
});

test("the separator matters: order and payment must not be concatenated bare", () => {
  const correct = razorpaySignature(SECRET, ORDER, PAY);
  const bare = crypto.createHmac("sha256", SECRET).update(`${ORDER}${PAY}`).digest("hex");
  const reversed = razorpaySignature(SECRET, PAY, ORDER);

  assert.notEqual(correct, bare, "signing without '|' must produce a different signature");
  assert.notEqual(correct, reversed, "argument order must not be interchangeable");
});

test("any tampering with order id, payment id or secret invalidates the signature", () => {
  const good = razorpaySignature(SECRET, ORDER, PAY);

  assert.notEqual(razorpaySignature(SECRET, `${ORDER}x`, PAY), good);
  assert.notEqual(razorpaySignature(SECRET, ORDER, `${PAY}x`), good);
  assert.notEqual(razorpaySignature(`${SECRET}x`, ORDER, PAY), good);
  // Same length, one bit-ish different: the classic attacker move.
  assert.notEqual(razorpaySignature(`${SECRET.slice(0, -1)}X`, ORDER, PAY), good);
});

test("constant-time compare accepts the true signature and rejects lookalikes", () => {
  const good = razorpaySignature(SECRET, ORDER, PAY);

  assert.equal(constantTimeEqual(good, good), true);

  // Documented behaviour: the comparison is byte-wise, so it is
  // case-SENSITIVE even though the input regex allows uppercase.
  // This fails CLOSED (rejects), which is the safe direction, and both
  // sides are lowercase in practice: hmacHex() emits toString(16) and
  // Razorpay signatures are lowercase hex.
  assert.equal(constantTimeEqual(good, good.toUpperCase()), false,
    "byte-wise compare rejects uppercase; this must fail closed, never open");

  // Flip one character.
  const flipped = (good[0] === "a" ? "b" : "a") + good.slice(1);
  assert.equal(constantTimeEqual(good, flipped), false);

  // Different length must be rejected before any byte comparison.
  assert.equal(constantTimeEqual(good, good.slice(0, 63)), false);

  // Non-hex input (e.g. an attacker-supplied garbage string) must be rejected.
  assert.equal(constantTimeEqual(good, "z".repeat(64)), false);
  assert.equal(constantTimeEqual("", ""), false, "empty strings must not compare equal");
});

test("the source uses the exact construction and a constant-time compare", () => {
  // Builds `${orderId}|${paymentId}` with the key secret.
  assert.match(
    verifySrc,
    /hmacHex\(keySecret,\s*`\$\{orderId\}\|\$\{paymentId\}`\)/,
    "verify-payment must sign order_id|payment_id"
  );

  // Uses the constant-time helper rather than === .
  assert.match(verifySrc, /safeEqualHex\(expected,\s*signature\)/);
  assert.doesNotMatch(verifySrc, /expected\s*===\s*signature/, "never use === for signature comparison");

  // The helper itself is implemented in constant time with a length guard.
  assert.match(sharedSrc, /export function safeEqualHex/);
  assert.match(sharedSrc, /a\.length !== b\.length/);
  assert.match(sharedSrc, /diff \|= a\.charCodeAt\(i\) \^ b\.charCodeAt\(i\)/);

  // hmacHex must produce lowercase hex.
  assert.match(sharedSrc, /toString\(16\)\.padStart\(2,\s*"0"\)/);
});

test("input is validated before it ever reaches the signature check", () => {
  // Order / payment ids and signature format are checked up front, so a
  // malformed payload cannot reach HMAC comparison at all.
  assert.match(verifySrc, /\^order_\[A-Za-z0-9\]\+\$/);
  assert.match(verifySrc, /\^pay_\[A-Za-z0-9\]\+\$/);
  assert.match(verifySrc, /\^\[a-f0-9\]\{64\}\$/i);
});

test("a valid signature alone is never enough - Razorpay is re-queried", () => {
  // Even after the signature passes, the payment is fetched from Razorpay and
  // order/amount/currency are re-checked. This is what stops a forged
  // callback from granting access.
  assert.match(verifySrc, /razorpayRequest\(`\/payments\/\$\{encodeURIComponent\(paymentId\)\}`\)/);
  assert.match(verifySrc, /Number\(payment\.amount\) !== order\.amount_paise/);
  assert.match(verifySrc, /payment\.currency !== order\.currency/);
  assert.match(verifySrc, /payment\.order_id !== orderId/);

  // Access only on captured.
  assert.match(verifySrc, /normalized === "captured"/);
});
