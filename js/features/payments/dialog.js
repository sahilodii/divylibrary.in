// The pack payment dialog and the Razorpay Test Mode checkout flow.
//
// The checkout runs through a small state machine because the old flag was
// only set after the session and Razorpay SDK had loaded, and it was cleared
// before the Razorpay modal finished. Two fast clicks (or a click during order
// creation) could therefore start two checkouts, and the async callbacks read
// `selectedId` live, so switching packs mid-flight could verify one package
// while opening another.
import { anonKey, config, functionsUrl } from "../../config/supabase-client.js";
import { packageCatalog } from "../../data/package-catalog.js";
import { downloadReceipt } from "./receipt.js";

const dialog = document.getElementById("pack-payment-overlay");
if (!dialog) throw new Error("Pack payment dialog is missing.");

const title = dialog.querySelector("#pack-payment-title");
const description = dialog.querySelector("#pack-payment-description");
const count = document.querySelector("#pack-payment-count");
const price = dialog.querySelector("#pack-payment-price");
const payButton = dialog.querySelector("#pack-payment-buy");
const status = dialog.querySelector("#pack-payment-status");
const actions = dialog.querySelector("#pack-payment-actions");

// idle        — nothing running, the pay button is available
// preparing   — session/SDK/order creation in flight
// active      — the Razorpay modal is open
// verifying   — the returned payment is being verified with the server
// success     — captured and verified (no further retry)
// failed      — a retry is safe
// cancelled   — the modal was dismissed without a payment (retry is safe)
// pending     — a payment may exist but is not verified (retry is NOT safe)
const LOCKED_STATES = new Set(["preparing", "active", "verifying"]);
let lifecycle = "idle";
let selectedId = null;
let lastReceipt = null;

const isLocked = () => LOCKED_STATES.has(lifecycle);

function announce(message, tone = "info") {
  status.textContent = message;
  status.dataset.tone = tone;
  status.hidden = !message;
}

function resetActions({ receipt = false, library = false, retry = false } = {}) {
  actions.hidden = !(receipt || library || retry);
  actions.querySelector("#pack-payment-receipt").hidden = !receipt;
  actions.querySelector("#pack-payment-library").hidden = !library;
  actions.querySelector("#pack-payment-retry").hidden = !retry;
}

function idlePayButton(id) {
  const item = packageCatalog[id];
  payButton.disabled = false;
  payButton.textContent = item ? `Pay ₹${item.amount} with Razorpay` : "Pay with Razorpay";
}

function friendlyError(error) {
  if (error?.name === "AbortError")
    return "The connection timed out. Check your network and try again.";
  return error?.message || String(error || "Something went wrong.");
}

/** A retry is safe: the lock is released and the button comes back. */
function failAttempt(id, message) {
  lifecycle = "failed";
  resetActions({ retry: true });
  idlePayButton(id);
  announce(message || "Checkout could not start. Retry when ready.", "error");
}

export function openPack(id) {
  const item = packageCatalog[id];
  if (!item) return false;
  // An in-flight attempt owns the dialog. Switching packs here would let the
  // pending order, receipt and verification refer to a different package.
  if (isLocked()) {
    announce("A payment is already in progress. Finish or close it before switching packs.", "error");
    return false;
  }
  selectedId = id;
  lastReceipt = null;
  lifecycle = "idle";
  resetActions();
  status.hidden = true;
  title.textContent = item.title;
  description.textContent = item.description;
  count.textContent =
    id === "complete_library" ? "All 12 collections included" : "One curated collection";
  const upsell = document.getElementById("pack-upsell") || document.getElementById("pay-upsell");
  if (upsell) upsell.hidden = id === "complete_library";
  price.textContent = `₹${item.amount} · one time`;
  idlePayButton(id);
  dialog.hidden = false;
  document.body.classList.add("payment-dialog-open");
  dialog.querySelector(".pack-payment-close").focus();
  // The share/deep-link module tracks the active package through this event,
  // so a copied link never points at the previously opened pack.
  window.dispatchEvent(new CustomEvent("divy:pack-selected", { detail: { packageId: id } }));
  return true;
}

export function closeDialog() {
  if (isLocked()) {
    announce("Please wait for the payment step to finish before closing.", "error");
    return false;
  }
  dialog.hidden = true;
  document.body.classList.remove("payment-dialog-open");
  // A finished attempt can be retried from a fresh dialog; a pending one is
  // checked in My Library first and may reopen safely (the order key is
  // idempotent, and an owned pack reports already_owned).
  lifecycle = "idle";
  return true;
}

async function getSession() {
  return (await window.DIVY_AUTH?.getSession?.()) || null;
}

async function callFunction(name, payload, session) {
  if (!config.url || !config.anonKey)
    throw new Error("Supabase payment functions are not configured.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(functionsUrl(name), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Payment service returned ${response.status}.`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function startCheckout() {
  if (isLocked() || !selectedId) return;
  const id = selectedId;
  const item = packageCatalog[id];
  if (!item) return;

  // The lock is taken synchronously, before the first await: two rapid clicks
  // can no longer both pass the async session/SDK steps.
  lifecycle = "preparing";
  const session = await getSession();
  if (lifecycle !== "preparing") return; // the dialog was closed while waiting
  if (!session?.access_token) {
    lifecycle = "idle";
    resetActions();
    idlePayButton(id);
    announce("Log in to your Divy Library account to purchase this test pack.", "error");
    window.DIVY_AUTH?.open?.();
    return;
  }
  announce("Preparing secure checkout…");
  try {
    await window.loadRazorpay?.();
  } catch {}
  if (lifecycle !== "preparing") return;
  if (typeof window.Razorpay !== "function") {
    failAttempt(id, "Razorpay Checkout did not load. Check your connection and reload.");
    return;
  }
  payButton.disabled = true;
  payButton.textContent = "Preparing secure checkout…";
  announce("Creating a secure Razorpay Test Mode order…");
  const storageKey = `divySandboxOrderKey:v2:${session.user.id}:${id}`;
  let idempotencyKey = sessionStorage.getItem(storageKey);
  if (!idempotencyKey) {
    idempotencyKey = crypto.randomUUID();
    sessionStorage.setItem(storageKey, idempotencyKey);
  }
  let order;
  try {
    order = await callFunction(
      "razorpay-create-order",
      { package_id: id, idempotency_key: idempotencyKey },
      session,
    );
    if (lifecycle !== "preparing") return;
    if (order.already_owned) {
      lifecycle = "idle";
      resetActions({ library: true });
      payButton.disabled = true;
      payButton.textContent = "Already in your library";
      await window.DIVY_AUTH?.refreshMemberData?.();
      announce(
        "This collection is already in your library. Your existing access is saved to your account.",
        "success",
      );
      return;
    }
    if (
      !order.order_id ||
      !order.key_id?.startsWith("rzp_test_") ||
      Number(order.amount) !== item.amount * 100 ||
      order.currency !== "INR" ||
      order.package_id !== id
    )
      throw new Error(
        "The test payment service returned an unexpected order. Checkout was not opened.",
      );
  } catch (error) {
    if (lifecycle !== "preparing") return;
    failAttempt(id, friendlyError(error) || "Could not create test order.");
    return;
  }

  // Capture the whole attempt so the callbacks below cannot read a package the
  // user has since switched away from.
  const captured = { id, item, session, storageKey, order };
  const checkout = new window.Razorpay({
    key: order.key_id,
    amount: order.amount,
    currency: order.currency,
    name: "Divy Library",
    description: item.title,
    order_id: order.order_id,
    image: `${location.origin}/favicon.ico`,
    prefill: {
      name: session.user?.user_metadata?.display_name || "",
      email: session.user?.email || "",
    },
    notes: { package_id: id, payment_mode: "test" },
    theme: { color: "#214a39" },
    modal: {
      ondismiss: async () => {
        if (lifecycle !== "active") return;
        lifecycle = "cancelled";
        announce("Checkout closed. Checking the test order status…");
        try {
          await callFunction(
            "razorpay-cancel-checkout",
            { razorpay_order_id: captured.order.order_id },
            captured.session,
          );
          lifecycle = "idle";
          idlePayButton(captured.id);
          announce("Checkout closed. Verify My Library before retrying if you attempted a payment.");
        } catch {
          // Could not reach the server: an unconfirmed payment must not be
          // retried blindly, so keep the lock and point at My Library instead.
          failAttempt(
            captured.id,
            "Checkout closed. Payment status is not confirmed yet; check My Library before retrying.",
          );
        }
      },
    },
    handler: async (response) => {
      if (lifecycle !== "active") return;
      lifecycle = "verifying";
      payButton.disabled = true;
      payButton.textContent = "Verifying payment…";
      announce("Verifying payment signature and capture with the server…");
      try {
        const verified = await callFunction("razorpay-verify-payment", response, captured.session);
        if (lifecycle !== "verifying") return;
        if (!verified.verified || verified.status !== "captured") {
          lifecycle = "pending";
          payButton.disabled = true;
          payButton.textContent = "Payment pending verification";
          resetActions({ library: true });
          announce(
            verified.message ||
              "Payment is still processing. The collection stays locked until capture is confirmed — open My Library to check.",
            "error",
          );
          return;
        }
        lifecycle = "success";
        lastReceipt = { ...verified, package_id: captured.id };
        sessionStorage.removeItem(captured.storageKey);
        payButton.disabled = true;
        payButton.textContent = "Payment successful";
        resetActions({ receipt: true, library: true });
        announce(
          "Payment captured in Razorpay Test Mode. No real money was charged. Open My Library and request access to your collection.",
          "success",
        );
        await window.DIVY_AUTH?.refreshMemberData?.();
      } catch (error) {
        if (lifecycle !== "verifying") return;
        lifecycle = "pending";
        payButton.disabled = true;
        payButton.textContent = "Payment pending verification";
        resetActions({ library: true });
        announce(
          `${friendlyError(error)} No access was granted until this payment is verified — check My Library.`,
          "error",
        );
      }
    },
  });
  checkout.on("payment.failed", async (event) => {
    if (lifecycle !== "active") return;
    const failure = event?.error || {};
    const paymentId = failure.metadata?.payment_id || failure.payment_id;
    const orderId = failure.metadata?.order_id || failure.order_id || captured.order.order_id;
    if (paymentId) {
      try {
        await callFunction(
          "razorpay-record-failure",
          { razorpay_order_id: orderId, razorpay_payment_id: paymentId },
          captured.session,
        );
      } catch {}
    }
    failAttempt(
      captured.id,
      failure.description ||
        failure.reason ||
        "Payment failed. No collection access was granted. Retry when ready.",
    );
  });

  lifecycle = "active";
  payButton.disabled = true;
  payButton.textContent = "Checkout open…";
  announce("Razorpay Test Mode order is ready. Complete the mock checkout to unlock this test collection.");
  try {
    checkout.open();
  } catch (error) {
    if (lifecycle !== "active") return;
    failAttempt(captured.id, friendlyError(error) || "Checkout could not be opened.");
  }
}

export function initPaymentDialog() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-view-pack]");
    if (button) {
      event.preventDefault();
      openPack(button.dataset.viewPack);
    }
  });
  dialog.querySelector(".pack-payment-close").addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dialog.hidden) closeDialog();
  });
  payButton.addEventListener("click", startCheckout);
  document
    .getElementById("pay-upsell")
    ?.addEventListener("click", () => openPack("complete_library"));
  dialog.querySelector("#pack-payment-retry").addEventListener("click", () => {
    resetActions();
    startCheckout();
  });
  dialog
    .querySelector("#pack-payment-receipt")
    .addEventListener("click", () => lastReceipt && downloadReceipt(lastReceipt));
  dialog.querySelector("#pack-payment-library").addEventListener("click", async () => {
    if (isLocked()) return;
    await window.DIVY_AUTH?.refreshMemberData?.();
    closeDialog();
    window.DIVY_AUTH?.open?.();
  });
  // The header "buy" button lives in index.html; this is its only handler.
  document.getElementById("buy")?.addEventListener("click", (event) => {
    event.preventDefault();
    openPack("complete_library");
  });
}
