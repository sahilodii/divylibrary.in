// Frontend regression tests for the five targeted bug fixes.
//
// The existing suite is source-structure based (no DOM, no dependencies), so
// these follow the same architecture: they read the real files and fail the
// build if a fix is reverted. Browser behaviour for the same five cases is
// verified manually in the QA pass.
//
// Run: node --test tests/

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const recent = read("js/core/recent.js");
const packageNav = read("js/core/package-nav.js");
const dialog = read("js/features/payments/dialog.js");
const sort = read("js/core/sort.js");
const deepLinks = read("js/core/deep-links.js");
const indexHtml = read("index.html");
const catalog = read("js/data/package-catalog.js");

// --- 1. Recently viewed navigation -----------------------------------------

test("recent navigation uses ownership state, not the data-view-pack attribute", () => {
  assert.match(packageNav, /export function openPackage/);
  // The bug: looking up `[data-view-pack="<id>"]` throws once the catalogue
  // swaps that attribute for data-open-library after a purchase.
  assert.doesNotMatch(
    recent,
    /querySelector\(\s*`\[data-view-pack="\$\{id\}"\]`\s*\)/,
    "recent.js must not navigate through the pack card's data-view-pack attribute",
  );
  assert.match(recent, /openPackage\(id\)/);
  assert.match(packageNav, /isOwned\(id\)/);
});

test("recent navigation covers guests, buyers and complete-library customers", () => {
  // Unpurchased -> payment dialog, owned -> My Library, complete library ->
  // My Library for every pack (all_access expands to all pack ids).
  assert.match(packageNav, /window\.DIVY_PAYMENTS\?\.openPack\?\.\(id\)/);
  assert.match(packageNav, /window\.DIVY_AUTH\?\.open\?\.\(\)/);
  assert.match(packageNav, /export function ownsAllCollections/);
  assert.match(packageNav, /id === "complete_library" && ownsAllCollections\(\)/);
});

test("recent history and its five-item limit are preserved", () => {
  assert.match(recent, /RECENT_KEY/);
  assert.match(recent, /\.slice\(0, 5\)/);
  assert.match(recent, /\[id, \.\.\.read\(\)\.filter\(\(item\) => item !== id\)\]/);
  // Stale / invalid ids are dropped before a button is built for them.
  assert.match(recent, /isKnownPackage\(id\) && document\.querySelector/);
});

// --- 2. Duplicate checkout sessions ----------------------------------------

test("the checkout lock is acquired synchronously before the first await", () => {
  const lockAt = dialog.indexOf('lifecycle = "preparing"');
  const firstAwait = dialog.indexOf("await getSession()");
  assert.ok(lockAt > -1, "startCheckout must take the lock");
  assert.ok(firstAwait > -1);
  assert.ok(
    lockAt < firstAwait,
    "the lock must be taken before the session/SDK awaits, or two clicks can race",
  );
});

test("the pay button stays disabled through prepare, active and verify", () => {
  assert.match(dialog, /const LOCKED_STATES = new Set\(\["preparing", "active", "verifying"\]\)/);
  assert.match(dialog, /if \(isLocked\(\)\) return;/, "a second click must not start a checkout");
  // The old bug: disabled was reset right after order creation, and the
  // verify handler re-enabled the button in a finally.
  assert.doesNotMatch(
    dialog,
    /finally \{\s*payButton\.disabled = false/,
    "the pay button must not be re-enabled while a payment is unverified",
  );
  assert.match(dialog, /lifecycle = "verifying"/);
});

test("every lifecycle outcome has an explicit state", () => {
  for (const state of [
    "preparing",
    "active",
    "verifying",
    "success",
    "failed",
    "cancelled",
    "pending",
  ]) {
    assert.match(dialog, new RegExp(`"${state}"`), `missing lifecycle state: ${state}`);
  }
  // Unverified payments keep the lock and point at My Library.
  assert.match(dialog, /lifecycle = "pending"/);
  assert.match(dialog, /payButton\.disabled = true;\s*payButton\.textContent = "Payment pending verification"/);
  // Missing auth releases the lock and opens the account dialog.
  assert.match(dialog, /Log in to your Divy Library account to purchase this test pack\./);
  assert.match(dialog, /window\.DIVY_AUTH\?\.open\?\.\(\)/);
});

test("each attempt captures its package so async callbacks cannot switch packs", () => {
  assert.match(dialog, /const captured = \{ id, item, session, storageKey, order \}/);
  // The captured package, not the live selection, is what the callbacks use.
  assert.match(dialog, /package_id: id/);
  assert.match(dialog, /captured\.order\.order_id/);
  assert.match(dialog, /captured\.session/);
  assert.match(dialog, /captured\.id/);
  // Switching packs mid-attempt is refused.
  assert.match(
    dialog,
    /if \(isLocked\(\)\) \{\s*announce\("A payment is already in progress/,
    "openPack must refuse to switch packs during an attempt",
  );
});

test("network calls time out so a hung request cannot hold the lock", () => {
  assert.match(dialog, /new AbortController\(\)/);
  assert.match(dialog, /controller\.abort\(\)/);
  assert.match(dialog, /signal: controller\.signal/);
  assert.match(dialog, /name === "AbortError"/);
});

// --- 3. Misleading instant-access copy -------------------------------------

test("the payment dialog no longer promises instant access", () => {
  assert.doesNotMatch(indexHtml, /Instant, one-time access/i);
  assert.match(
    indexHtml,
    /One-time purchase\. Collection access requires manual approval\./,
    "the payment dialog must describe manual approval",
  );
  assert.match(
    indexHtml,
    /After purchase, open My Library and request access to your collection\. You can view\s+the books once your access request is approved\./,
    "the pre-payment explanation is missing",
  );
});

test("membership, FAQ and My Library copy distinguishes purchase from approval", () => {
  assert.match(indexHtml, /Verified purchase saved to My Library/);
  assert.match(indexHtml, /Collection access after manual approval/);
  assert.match(indexHtml, /<summary>When can I access my books\?<\/summary>/);
  assert.match(indexHtml, /One-time purchase, no subscription\./);
  assert.match(indexHtml, /One-time purchase · Intro offer/);
  assert.match(read("js/features/auth/auth-ui.js"), /Approved Google Drive access/);
  assert.match(read("js/features/auth/auth-ui.js"), /No collections approved yet\./);
  assert.match(read("js/features/auth/member.js"), /Approved collection access/);
  // No approval-time promise anywhere.
  assert.doesNotMatch(indexHtml, /within \d+ (hour|day)|instantly|immediately/i);
});

// --- 4. Price sorting removed ----------------------------------------------

test("price sorting options and code are gone", () => {
  assert.doesNotMatch(indexHtml, /p-asc|p-desc/);
  assert.doesNotMatch(indexHtml, /Price: (low|high) to (high|low)/i);
  assert.doesNotMatch(sort, /priceOf|p-asc|p-desc/);
  assert.doesNotMatch(sort, /\.price\b/);
});

test("the three meaningful sort modes remain", () => {
  assert.match(indexHtml, /<option value="">Sort: Featured<\/option>/);
  assert.match(indexHtml, /<option value="az">Name: A–Z<\/option>/);
  assert.match(indexHtml, /<option value="za">Name: Z–A<\/option>/);
  assert.match(sort, /value === "az"/);
  assert.match(sort, /value === "za"/);
  // Sorting still works from the captured source order.
  assert.match(sort, /getCards\(\)/);
});

test("pricing is unchanged", () => {
  assert.match(catalog, /history: \{[^}]*amount: 9/);
  assert.match(catalog, /complete_library: \{[^}]*amount: 29/);
  assert.match(indexHtml, /₹29/);
  assert.match(indexHtml, /₹9/);
});

// --- 5. Sharing and deep links ---------------------------------------------

test("deep links accept every valid package id, including complete_library", () => {
  assert.match(deepLinks, /\^#pack-\(\[A-Za-z0-9_-\]\+\)\$/);
  assert.doesNotMatch(deepLinks, /\^#pack-\(\[a-z\]\+\)\$/, "the old pattern rejected underscores");
  assert.match(deepLinks, /isKnownPackage\(match\[1\]\)/, "incoming ids must be validated");
  assert.match(deepLinks, /import \{ isKnownPackage, openPackage \} from "\.\/package-nav\.js"/);
});

test("the share link follows the package the dialog currently has open", () => {
  assert.match(deepLinks, /divy:pack-selected/, "the dialog must announce the selected package");
  assert.match(dialog, /divy:pack-selected/);
  assert.match(deepLinks, /const url = shareUrl\(current\)/);
  assert.match(deepLinks, /isKnownPackage\(current\)/, "stale/empty ids must not be shared");
});

test("native share cancellation is not reported as a failure", () => {
  assert.match(deepLinks, /error\?\.name === "AbortError"\) return;/);
  assert.match(deepLinks, /navigator\.share/);
  assert.match(deepLinks, /navigator\.clipboard\.writeText/);
});
