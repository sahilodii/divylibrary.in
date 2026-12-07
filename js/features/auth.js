// Supabase JS is pinned to an exact version so a future 2.x release can never
// silently change auth/session behaviour. To upgrade: check the current release,
// update the version below, then run `node --test "tests/**/*.test.js"` and a
// login + payment smoke test before committing.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";

const config = window.DIVY_AUTH_CONFIG || {};
const configured = Boolean(config.url && config.anonKey);
const supabase = configured ? createClient(config.url, config.anonKey) : null;


const overlay = document.createElement("div");
overlay.className = "auth-overlay";
overlay.hidden = true;
overlay.innerHTML = `<section class="auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-title" aria-describedby="auth-intro">
  <button class="auth-close" type="button" aria-label="Close">×</button>
  <div class="auth-mark" aria-hidden="true">D</div>
  <h2 id="auth-title">Welcome back</h2>
  <p class="auth-intro" id="auth-intro">Log in to your Divy Library account.</p>
  <form class="auth-form" novalidate>
    <label class="auth-field auth-name" hidden>Your name<input name="name" autocomplete="name" maxlength="80" placeholder="How should we address you?"></label>
    <label class="auth-field">Email address<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></label>
    <label class="auth-field auth-password">Password<input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128" placeholder="At least 8 characters"></label>
    <label class="auth-field auth-confirm" hidden>New password<input name="confirm" type="password" autocomplete="new-password" minlength="8" maxlength="128" placeholder="Choose a new password"></label>
    <div class="auth-row"><button class="auth-switch" type="button">Forgot password?</button></div>
    <button class="auth-submit" type="submit">Log in</button>
    <p class="auth-message" role="status" aria-live="polite"></p>
  </form>
  <div class="member-dashboard" hidden aria-live="polite">
    <div class="member-welcome">
      <span class="member-avatar" aria-hidden="true">D</span>
      <div class="member-welcome-copy">
        <strong class="member-name">Your library</strong>
        <p class="auth-user-email" hidden></p>
      </div>
    </div>
    <div class="member-plan">
      <div>
        <strong>Complete Library · Lifetime</strong>
        <p>All 12 collections, Hindi and English. One payment of ₹29 — no renewal, no expiry.</p>
      </div>
      <div class="member-plan-price">₹29<small>one-time</small></div>
    </div>
    <div class="member-overview">
      <div class="member-identity">
        <div>
          <strong>Account status</strong>
          <span class="member-status">Account details</span>
        </div>
      </div>
      <div class="member-stats"><div class="member-stat"><strong class="member-saved-count">0</strong><span>Saved packs</span></div><div class="member-stat"><strong class="member-purchase-count">0</strong><span>Purchases</span></div></div>
    </div>
    <p class="member-loading" hidden>Loading your library…</p>
    <p class="member-error" hidden></p>
    <section class="member-section"><div class="member-section-head"><h3>Saved packs</h3><span class="member-saved-label">Synced to this account</span></div><div class="member-pack-list member-saved-list"></div><p class="member-empty member-saved-empty" hidden>You haven’t saved any packs yet.</p><button class="member-browse member-browse-saved" type="button">Browse the library</button></section>
    <section class="member-section"><div class="member-section-head"><h3>My purchases</h3><span>Confirmed payments</span></div><div class="member-pack-list member-purchase-list"></div><p class="member-empty member-purchase-empty" hidden>No purchases yet. Confirmed pack purchases will appear here.</p></section><section class="member-section"><div class="member-section-head"><h3>Sandbox access</h3><span>Razorpay test purchases</span></div><div class="member-access-list"></div><p class="member-empty member-access-empty">No test collections unlocked yet.</p></section><section class="member-section"><div class="member-section-head"><h3>Test payment history</h3><span>No real money charged</span></div><div class="member-test-list"></div><p class="member-empty member-test-empty">Your verified test payments will appear here.</p></section>
    <div class="member-actions"></div>
    <section class="member-admin" hidden><h3>Sandbox admin</h3><div class="member-admin-controls"><input type="date" aria-label="From date"><input type="date" aria-label="To date"><input type="search" placeholder="Customer email or user ID" aria-label="Customer"><select aria-label="Payment status"><option value="">All statuses</option><option>paid</option><option>failed</option><option>attempted</option><option>cancelled</option><option>refunded</option></select><select aria-label="Package"><option value="">All packages</option><option value="history">History</option><option value="mind">Mind</option><option value="money">Money</option><option value="marketing">Marketing</option><option value="spirituality">Spirituality</option><option value="wellness">Wellness</option><option value="hindi">Hindi</option><option value="english">English</option><option value="food">Food</option><option value="kids">Kids</option><option value="relationships">Relationships</option><option value="career">Career</option><option value="complete_library">Complete Library</option></select><select aria-label="Collection"><option value="">Any collection</option><option value="history">History</option><option value="mind">Mind</option><option value="money">Money</option><option value="marketing">Marketing</option><option value="spirituality">Spirituality</option><option value="wellness">Wellness</option><option value="hindi">Hindi</option><option value="english">English</option><option value="food">Food</option><option value="kids">Kids</option><option value="relationships">Relationships</option><option value="career">Career</option></select></div><button type="button" class="member-admin-refresh">Load dashboard</button><button type="button" class="member-admin-reset">Reset sandbox records</button><p class="member-admin-stats" aria-live="polite"></p><div class="member-admin-output"></div></section>
  </div>
  <p class="auth-config-note" hidden>Account sign-in is ready to connect. Add your Supabase project URL and public anon key in <code>auth-config.js</code> to activate accounts.</p>
  <button class="auth-switch auth-mode-switch" type="button">Create an account</button>
</section>`;
document.body.append(overlay);

/* ---------- profile dropdown (only meaningful once signed in) ---------- */
const profileMenu = document.createElement("div");
profileMenu.className = "profile-menu";
profileMenu.hidden = true;
profileMenu.setAttribute("role", "menu");
profileMenu.setAttribute("aria-label", "Account menu");
profileMenu.innerHTML = `
  <div class="profile-menu-head">
    <span class="profile-avatar" aria-hidden="true">D</span>
    <div class="profile-id">
      <strong class="profile-name">Your library</strong>
      <span class="profile-email"></span>
      <span class="profile-badge" hidden></span>
    </div>
  </div>
  <div class="profile-menu-list">
    <button class="profile-menu-item" type="button" role="menuitem" data-profile-action="open">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      My profile
    </button>
    <button class="profile-menu-item" type="button" role="menuitem" data-profile-action="saved">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
      Saved packs
    </button>
    <div class="profile-menu-sep" role="separator"></div>
    <button class="profile-menu-item danger" type="button" role="menuitem" data-profile-action="logout">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>
      Log out
    </button>
  </div>
  <div class="profile-menu-foot">Divy Library · ₹29 lifetime</div>`;
document.body.append(profileMenu);

/* ---------- logout confirmation ---------- */
const logoutOverlay = document.createElement("div");
logoutOverlay.className = "logout-overlay";
logoutOverlay.hidden = true;
logoutOverlay.innerHTML = `
  <div class="logout-dialog" role="alertdialog" aria-modal="true" aria-labelledby="logout-title" aria-describedby="logout-desc">
    <div class="logout-icon" aria-hidden="true">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>
    </div>
    <h2 id="logout-title">Log out of Divy Library?</h2>
    <p id="logout-desc">You’ll need to sign in again to reach your saved packs and purchases. This device won’t keep you signed in.</p>
    <div class="logout-actions">
      <button class="logout-cancel" type="button">Stay signed in</button>
      <button class="logout-confirm" type="button">Log out</button>
    </div>
  </div>`;
document.body.append(logoutOverlay);

const trigger = document.getElementById("account-trigger");
const card = overlay.querySelector(".auth-card");
const form = overlay.querySelector("form");
const title = overlay.querySelector("h2");
const intro = overlay.querySelector(".auth-intro");
const message = overlay.querySelector(".auth-message");
const nameField = overlay.querySelector(".auth-name");
const passwordField = overlay.querySelector(".auth-password");
const confirmField = overlay.querySelector(".auth-confirm");
const forgotButton = overlay.querySelector(".auth-row .auth-switch");
const submit = overlay.querySelector(".auth-submit");
const pwInput = passwordField.querySelector("input");
// Wrap an input so its visibility toggle sits inside the field itself — the
// pattern every real application uses — instead of as a text link below it.
function attachPwToggle(field, input) {
  const wrap = document.createElement("span");
  wrap.className = "auth-input";
  input.replaceWith(wrap);
  wrap.append(input);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "auth-pw-toggle";
  btn.setAttribute("aria-label", "Show password");
  btn.setAttribute("aria-pressed", "false");
  // Two stacked icons: plain eye while masked, slashed eye while revealed.
  // CSS cross-fades them, so there is no layout shift and no text swap.
  btn.innerHTML =
    '<svg class="eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3.2"/></svg>' +
    '<svg class="eye-slash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19.5c-6.5 0-10.5-7-10.5-7a19 19 0 0 1 5.1-6"/><path d="M9.9 4.6A9.6 9.6 0 0 1 12 4.5c6.5 0 10.5 7 10.5 7a19 19 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M2.5 2.5l19 19"/></svg>';
  btn.onclick = event => {
    // preventDefault stops the wrapping <label> from re-forwarding the click
    // to the input, which would steal focus back from this button.
    event.preventDefault();
    const revealing = input.type === "password";
    input.type = revealing ? "text" : "password";
    btn.setAttribute("aria-pressed", String(revealing));
    btn.setAttribute("aria-label", revealing ? "Hide password" : "Show password");
  };
  wrap.append(btn);
  return btn;
}
const showBtn = attachPwToggle(passwordField, pwInput);
attachPwToggle(confirmField, confirmField.querySelector("input"));
const strength = document.createElement("small");
strength.className = "auth-strength";
passwordField.append(strength);
pwInput.addEventListener("input", () => {
  const v = pwInput.value;
  let s = 0;
  if (v.length >= 8) s++;
  if (v.length >= 12) s++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v)) s++;
  strength.textContent = v
    ? "Strength: " +
      ["very weak", "weak", "fair", "good", "strong", "strong"][s]
    : "";
});
const resend = document.createElement("button");
resend.type = "button";
resend.className = "auth-switch";
resend.hidden = true;
resend.textContent = "Resend confirmation email";
message.after(resend);
resend.onclick = async () => {
  const email = String(new FormData(form).get("email") || "").trim();
  if (!email) return;
  resend.disabled = true;
  try {
    const r = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: location.href.split("#")[0] },
    });
    setMessage(
      r.error ? r.error.message : "Confirmation email sent again.",
      !!r.error,
    );
  } catch {
    setMessage("Couldn’t resend right now. Try again shortly.", true);
  }
  resend.disabled = false;
};
const modeSwitch = overlay.querySelector(".auth-mode-switch");
const userEmail = overlay.querySelector(".auth-user-email");
const configNote = overlay.querySelector(".auth-config-note");
const memberDashboard = overlay.querySelector(".member-dashboard");
const memberLoading = overlay.querySelector(".member-loading");
const memberError = overlay.querySelector(".member-error");
const memberSavedList = overlay.querySelector(".member-saved-list");
const memberPurchaseList = overlay.querySelector(".member-purchase-list");
const memberSavedEmpty = overlay.querySelector(".member-saved-empty");
const memberPurchaseEmpty = overlay.querySelector(".member-purchase-empty");
const memberAccessList = overlay.querySelector(".member-access-list");
const memberAccessEmpty = overlay.querySelector(".member-access-empty");
const memberTestList = overlay.querySelector(".member-test-list");
const memberTestEmpty = overlay.querySelector(".member-test-empty");
const memberAdmin = overlay.querySelector(".member-admin");
let memberData = {
  userId: null,
  saved: [],
  purchases: [],
  sandboxAccess: [],
  sandboxTransactions: [],
  sandboxOrders: [],
  loading: false,
  error: "",
};
let memberLoadPromise = null;
let memberLoadToken = 0;
let mode = "login";
let busy = false;
let currentUser = null;

function setMessage(text = "", isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}
function setMode(next) {
  mode = next;
  const recovery = next === "recovery";
  const signup = next === "signup";
  const loggedIn = next === "account";
  form.hidden = loggedIn;
  userEmail.hidden = !loggedIn;
  memberDashboard.hidden = !loggedIn;
  nameField.hidden = !signup;
  passwordField.hidden = loggedIn || next === "forgot";
  confirmField.hidden = !recovery;
  forgotButton.hidden = signup || recovery || next === "forgot";
  // Shown on the forgot screen too: without it the only way back to the login
  // form was closing the dialog and starting over.
  modeSwitch.hidden = recovery || loggedIn;
  configNote.hidden = configured;
  title.textContent = loggedIn
    ? "Your library"
    : recovery
      ? "Choose a new password"
      : next === "forgot"
        ? "Reset your password"
        : signup
          ? "Create your account"
          : "Welcome back";
  intro.textContent = loggedIn
    ? "Your saved shelves and confirmed purchases, kept with your account."
    : recovery
      ? "Choose a new password for your account."
      : next === "forgot"
        ? "We’ll email you a secure password reset link."
        : signup
          ? "Save your reading shelves and pick up where you left off."
          : "Log in to your Divy Library account.";
  submit.textContent = recovery
    ? "Update password"
    : next === "forgot"
      ? "Send reset link"
      : signup
        ? "Create account"
        : "Log in";
  modeSwitch.textContent =
    next === "forgot"
      ? "Back to log in"
      : signup
        ? "Already have an account? Log in"
        : "Create an account";
  form.elements.password.required = !loggedIn && !recovery && next !== "forgot";
  form.elements.confirm.required = recovery;
  form.elements.name.required = signup;
  form.elements.password.autocomplete =
    signup || recovery ? "new-password" : "current-password";
  passwordField.firstChild.textContent = recovery ? "New password" : "Password";
  setMessage("");
  // Restart the entrance animation so switching login <-> register reads as a
  // real screen change rather than an instant text swap.
  const region = loggedIn ? memberDashboard : form;
  region.style.animation = "none";
  void region.offsetWidth;
  region.style.animation = "";
}
function open() {
  overlay.hidden = false;
  document.body.classList.add("auth-open");
  setMode(currentUser ? "account" : "login");
  if (currentUser) {
    userEmail.textContent = currentUser.email || "Signed in";
    renderMemberData();
  }
  requestAnimationFrame(
    () =>
      card.querySelector("input:not([type=hidden]):not(:disabled)")?.focus() ||
      card.querySelector(".auth-close").focus(),
  );
}
function close() {
  overlay.hidden = true;
  document.body.classList.remove("auth-open");
  trigger.focus();
}
/* ---------- profile dropdown behaviour ---------- */
const profileName = profileMenu.querySelector(".profile-name");
const profileEmail = profileMenu.querySelector(".profile-email");
const profileAvatar = profileMenu.querySelector(".profile-avatar");
const profileBadge = profileMenu.querySelector(".profile-badge");
const profileItems = [...profileMenu.querySelectorAll(".profile-menu-item")];

function positionProfileMenu() {
  const r = trigger.getBoundingClientRect();
  const gap = 8;
  profileMenu.style.visibility = "hidden";
  profileMenu.hidden = false;
  const h = profileMenu.offsetHeight;
  const w = profileMenu.offsetWidth;
  let left = Math.min(r.right - w, window.innerWidth - w - 12);
  left = Math.max(12, left);
  let top = r.bottom + gap;
  // flip above the trigger when it would overflow the viewport
  if (top + h > window.innerHeight - 12) {
    const above = r.top - gap - h;
    top = above >= 12 ? above : Math.max(12, window.innerHeight - h - 12);
  }
  profileMenu.style.left = `${Math.round(left)}px`;
  profileMenu.style.top = `${Math.round(top)}px`;
  profileMenu.style.visibility = "";
}
function openProfileMenu() {
  if (!currentUser) return;
  positionProfileMenu();
  profileMenu.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => profileItems[0]?.focus());
}
function closeProfileMenu(refocus = false) {
  if (profileMenu.hidden) return;
  profileMenu.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  if (refocus) trigger.focus();
}
function toggleProfileMenu() {
  if (profileMenu.hidden) openProfileMenu();
  else closeProfileMenu(true);
}
// Signed out: drop every trace of the account from the DOM, not just the
// visible panels. A hidden element still holds its text, and the brief
// requires that back-navigation cannot expose private info.
function clearProfileSensitive() {
  closeProfileMenu();
  // The password field keeps its value after sign-out (signOut() only clears
  // the session), so a later visitor to this device would see dots still in
  // the box and the value still readable in the DOM. Reset the form too.
  form.reset();
  profileName.textContent = "Your library";
  profileEmail.textContent = "";
  profileAvatar.textContent = "D";
  profileBadge.hidden = true;
  const nameEl = overlay.querySelector(".member-name");
  const mailEl = overlay.querySelector(".member-welcome .auth-user-email");
  const statusEl = overlay.querySelector(".member-status");
  if (nameEl) nameEl.textContent = "Your library";
  if (mailEl) mailEl.textContent = "";
  if (statusEl) statusEl.textContent = "Account details";
}
function refreshProfileMenu() {
  const name = currentUser?.user_metadata?.display_name?.trim();
  const email = currentUser?.email || "";
  profileName.textContent = name || "Your library";
  profileEmail.textContent = email;
  profileEmail.hidden = !email;
  profileAvatar.textContent = (name || email || "D").trim().charAt(0).toUpperCase();
  const verified = Boolean(currentUser?.email_confirmed_at);
  profileBadge.hidden = false;
  profileBadge.textContent = verified ? "Verified member" : "Email pending";
  profileBadge.classList.toggle("pending", !verified);
}
profileMenu.addEventListener("click", event => {
  const action = event.target.closest("[data-profile-action]")?.dataset.profileAction;
  if (!action) return;
  closeProfileMenu();
  if (action === "open") open();
  if (action === "saved") {
    open();
    setMode("account");
    requestAnimationFrame(() =>
      memberSavedList.closest(".member-section")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }
  if (action === "logout") openLogoutDialog();
});
// keyboard: arrows move between items, Escape closes and returns focus
profileMenu.addEventListener("keydown", event => {
  const i = profileItems.indexOf(document.activeElement);
  if (event.key === "ArrowDown") {
    event.preventDefault();
    profileItems[(i + 1 + profileItems.length) % profileItems.length]?.focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    profileItems[(i - 1 + profileItems.length) % profileItems.length]?.focus();
  } else if (event.key === "Home") {
    event.preventDefault();
    profileItems[0]?.focus();
  } else if (event.key === "End") {
    event.preventDefault();
    profileItems.at(-1)?.focus();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeProfileMenu(true);
  } else if (event.key === "Tab") {
    // keep focus inside the menu while it is open
    const first = profileItems[0];
    const last = profileItems.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
document.addEventListener("pointerdown", event => {
  if (profileMenu.hidden) return;
  if (!profileMenu.contains(event.target) && !trigger.contains(event.target))
    closeProfileMenu();
});
window.addEventListener(
  "resize",
  () => {
    if (!profileMenu.hidden) positionProfileMenu();
  },
  { passive: true },
);
window.addEventListener(
  "scroll",
  () => {
    if (!profileMenu.hidden) closeProfileMenu();
  },
  { passive: true, capture: true },
);

/* ---------- logout confirmation ---------- */
const logoutCancel = logoutOverlay.querySelector(".logout-cancel");
const logoutConfirm = logoutOverlay.querySelector(".logout-confirm");
let logoutReturnFocus = null;
function openLogoutDialog() {
  closeProfileMenu();
  if (!overlay.hidden) close();
  logoutReturnFocus = document.activeElement;
  logoutOverlay.hidden = false;
  document.body.classList.add("auth-open");
  requestAnimationFrame(() => logoutCancel.focus());
}
function closeLogoutDialog() {
  if (logoutOverlay.hidden) return;
  logoutOverlay.hidden = true;
  if (overlay.hidden) document.body.classList.remove("auth-open");
  logoutConfirm.disabled = false;
  logoutConfirm.dataset.loading = "";
  (logoutReturnFocus?.isConnected ? logoutReturnFocus : trigger).focus();
}
logoutCancel.addEventListener("click", closeLogoutDialog);
logoutOverlay.addEventListener("click", event => {
  if (event.target === logoutOverlay) closeLogoutDialog();
});
logoutConfirm.addEventListener("click", async () => {
  if (!configured || logoutConfirm.disabled) return;
  logoutConfirm.disabled = true;
  logoutConfirm.dataset.loading = "1";

  // The visible logout must not wait on the network. signOut() makes one
  // round-trip to /auth/v1/logout (measured ~1s) before it clears anything,
  // so awaiting it here held this dialog open for the whole request while the
  // actual teardown is only a few milliseconds. Do the local sign-out now and
  // let the server revocation finish in the background.
  const pending = supabase.auth.signOut();

  closeLogoutDialog();
  syncSession(null);
  // open() runs setMode(), which clears the message area — so it goes first.
  open();
  setMessage("You’re logged out.");

  const { error } = await pending;
  if (error)
    console.warn(
      "Divy Library: signed out locally, but the server session could not be revoked",
      error,
    );
});
document.addEventListener("keydown", event => {
  if (logoutOverlay.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeLogoutDialog();
    return;
  }
  if (event.key === "Tab") {
    const items = [logoutCancel, logoutConfirm];
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

trigger.setAttribute("aria-haspopup", "menu");
trigger.setAttribute("aria-expanded", "false");
trigger.addEventListener("click", () => {
  // signed in -> premium dropdown; signed out -> sign-in card (unchanged)
  if (currentUser) toggleProfileMenu();
  else open();
});
overlay.querySelector(".auth-close").addEventListener("click", close);
overlay.addEventListener("click", (event) => {
  if (event.target === overlay) close();
});
document.addEventListener("keydown", (event) => {
  if (overlay.hidden) return;
  if (event.key === "Escape") close();
  if (event.key === "Tab") {
    const items = [
      ...card.querySelectorAll(
        "button:not([hidden]),input:not([type=hidden]):not(:disabled)",
      ),
    ].filter((el) => el.offsetParent !== null);
    const first = items[0],
      last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
forgotButton.addEventListener("click", () => setMode("forgot"));
modeSwitch.addEventListener("click", () =>
  // login -> signup, but signup AND forgot both return to login
  setMode(mode === "login" ? "signup" : "login"),
);

async function syncSession(session) {
  const oldUserId = currentUser?.id || null;
  currentUser = session?.user || null;
  trigger.textContent = currentUser ? "Account" : "Log in";
  if (currentUser) refreshProfileMenu();
  else clearProfileSensitive();
  trigger.setAttribute(
    "aria-label",
    currentUser
      ? `Account for ${currentUser.email || "signed-in user"}`
      : "Log in or create an account",
  );
  if (oldUserId !== (currentUser?.id || null)) {
    memberLoadToken += 1;
    memberLoadPromise = null;
    if (currentUser) {
      memberData = {
        userId: currentUser.id,
        saved: [],
        purchases: [],
        sandboxAccess: [],
        sandboxTransactions: [],
        sandboxOrders: [],
        loading: true,
        error: "",
      };
      window.DIVY_LIBRARY?.setAccountSavedPacks(currentUser.id, []);
      renderMemberData();
      memberLoadPromise = loadMemberData(currentUser, memberLoadToken);
    } else {
      memberData = {
        userId: null,
        saved: [],
        purchases: [],
        sandboxAccess: [],
        sandboxTransactions: [],
        sandboxOrders: [],
        loading: false,
        error: "",
      };
      window.DIVY_LIBRARY?.clearAccountSavedPacks();
      renderMemberData();
    }
  }
  if (currentUser && !overlay.hidden) {
    setMode("account");
    userEmail.textContent = currentUser.email || "Signed in";
  } else if (!currentUser && mode === "account") setMode("login");
  if (currentUser && memberLoadPromise) await memberLoadPromise;
}

function packInfo(packId) {
  const card = [...document.querySelectorAll(".pack[data-cat]")].find(
    (item) => item.dataset.cat === packId,
  );
  if (!card)
    return {
      id: packId,
      title: packId,
      image: "",
      detail: "Divy Library pack",
    };
  return {
    id: packId,
    title: card.querySelector("h3")?.textContent || packId,
    image: card.querySelector(".art img")?.src || "",
    detail: card.querySelector(".topics")?.textContent || "Divy Library pack",
  };
}

function makeMemberPack(item, purchased = false) {
  const info = packInfo(item.pack_id);
  const article = document.createElement("article");
  article.className = "member-pack";
  const image = document.createElement("img");
  image.src = info.image;
  image.alt = `${info.title} cover`;
  image.loading = "lazy";
  const copy = document.createElement("div");
  copy.className = "member-pack-copy";
  const heading = document.createElement("strong");
  heading.textContent =
    item.pack_id === "all_access" ? "All Access" : info.title;
  const detail = document.createElement("span");
  detail.textContent =
    purchased && item.purchased_at
      ? `Purchased ${new Date(item.purchased_at).toLocaleDateString()}`
      : info.detail;
  const actions = document.createElement("div");
  actions.className = "member-pack-actions";
  const browse = document.createElement("button");
  browse.type = "button";
  browse.textContent = purchased ? "Browse pack" : "Open pack";
  browse.addEventListener("click", () => {
    close();
    window.dispatchEvent(
      new CustomEvent("divy:open-pack", { detail: { packId: item.pack_id } }),
    );
  });
  actions.append(browse);
  if (!purchased) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = "Remove";
    remove.addEventListener("click", () =>
      window.DIVY_LIBRARY?.toggleFavorite(item.pack_id),
    );
    actions.append(remove);
  }
  copy.append(heading, detail, actions);
  article.append(image, copy);
  return article;
}

function renderMemberData() {
  const loggedIn = Boolean(currentUser);
  memberDashboard.hidden = !loggedIn;
  if (!loggedIn) {
    window.DIVY_LIBRARY?.clearOwnedPacks?.();
    return;
  }
  window.DIVY_LIBRARY?.setOwnedPacks?.([
    ...memberData.purchases.map((item) => item.pack_id),
    ...memberData.sandboxAccess.map((item) => item.collection_id),
  ]);
  const metadataName = currentUser.user_metadata?.display_name?.trim();
  // Greeting falls back to a real sentence, not the email: the email is shown
  // on its own line underneath, so repeating it here read as duplication.
  overlay.querySelector(".member-name").textContent =
    metadataName || "Welcome back";
  overlay.querySelector(".member-avatar").textContent = (
    metadataName ||
    currentUser.email ||
    "D"
  )
    .trim()
    .charAt(0)
    .toUpperCase();
  overlay.querySelector(".member-status").textContent =
    currentUser.email_confirmed_at
      ? `Email verified · Member since ${new Date(currentUser.created_at).toLocaleDateString()}`
      : "Email confirmation pending";
  overlay.querySelector(".member-saved-count").textContent = String(
    memberData.saved.length,
  );
  overlay.querySelector(".member-purchase-count").textContent = String(
    memberData.purchases.length,
  );
  memberLoading.hidden = !memberData.loading;
  memberError.hidden = !memberData.error;
  memberError.textContent = memberData.error;
  memberSavedList.replaceChildren(
    ...memberData.saved.map((pack_id) => makeMemberPack({ pack_id })),
  );
  memberPurchaseList.replaceChildren(
    ...memberData.purchases.map((item) => makeMemberPack(item, true)),
  );
  memberSavedEmpty.hidden =
    memberData.loading ||
    Boolean(memberData.error) ||
    memberData.saved.length > 0;
  memberPurchaseEmpty.hidden =
    memberData.loading ||
    Boolean(memberData.error) ||
    memberData.purchases.length > 0;
  const collectionNames = {
    history: "History & heritage",
    mind: "Mind & psychology",
    money: "Money & business",
    marketing: "Marketing & growth",
    spirituality: "Spiritual wisdom",
    wellness: "Holistic health",
    hindi: "Hindi reading",
    english: "English reading",
    food: "Food & recipes",
    kids: "Kids & creativity",
    relationships: "Relationships",
    career: "Career & curiosity",
  };
  memberAccessList.replaceChildren(
    ...memberData.sandboxAccess.map((row) => {
      const item = document.createElement("div");
      item.className = "member-access-item";
      const copy = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent =
        collectionNames[row.collection_id] || row.collection_id;
      const source = document.createElement("span");
      source.textContent = `Verified test access · ${new Date(row.granted_at).toLocaleDateString()}`;
      copy.append(name, document.createElement("br"), source);
      item.append(copy);
      if (
        typeof row.drive_url === "string" &&
        /^https:\/\/drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]+$/.test(
          row.drive_url,
        )
      ) {
        const link = document.createElement("a");
        link.href = row.drive_url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open collection";
        link.style.cssText =
          "flex:none;border-radius:6px;background:var(--green);color:#fff;padding:8px 10px;font-size:11px;font-weight:750;text-decoration:none";
        link.setAttribute(
          "aria-label",
          `Open ${collectionNames[row.collection_id] || row.collection_id} collection folder in Google Drive`,
        );
        item.append(link);
      }
      return item;
    }),
  );
  memberAccessEmpty.hidden =
    memberData.loading || memberData.sandboxAccess.length > 0;
  memberTestList.replaceChildren(
    ...memberData.sandboxTransactions.map((row) => {
      const item = document.createElement("div");
      item.className = "member-test-item";
      const copy = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = `${row.package_id.replaceAll("_", " ")} · ₹${(Number(row.amount_paise) / 100).toFixed(2)}`;
      const detail = document.createElement("span");
      detail.textContent = `${row.status} · ${new Date(row.captured_at || row.created_at).toLocaleString()}${row.amount_refunded_paise ? ` · Refunded ₹${(row.amount_refunded_paise / 100).toFixed(2)}` : ""}`;
      copy.append(name, document.createElement("br"), detail);
      item.append(copy);
      if (row.status === "captured") {
        const receipt = document.createElement("button");
        receipt.type = "button";
        receipt.textContent = "Receipt";
        receipt.addEventListener("click", () =>
          window.DIVY_PAYMENTS?.downloadReceipt({
            package_id: row.package_id,
            amount_paise: row.amount_paise,
            payment_id: row.razorpay_payment_id,
            order_id: row.order_id,
            method: row.method,
            captured_at: row.captured_at,
          }),
        );
        item.append(receipt);
      }
      return item;
    }),
  );
  memberTestEmpty.hidden =
    memberData.loading || memberData.sandboxTransactions.length > 0;
  memberAdmin.hidden = currentUser.app_metadata?.role !== "admin";
}

function readGuestSavedPacks() {
  try {
    const saved = JSON.parse(
      // Same frozen value as auth-config.js; defaulted here so a stale copy of
      // that file cannot break reading a guest's locally saved packs.
      localStorage.getItem(
        window.DIVY_STORAGE_KEYS?.saved || "divyLibrarySavedV1",
      ) || "{}",
    );
    const allowed = new Set(
      [...document.querySelectorAll(".pack[data-cat]")].map(
        (card) => card.dataset.cat,
      ),
    );
    return Array.isArray(saved.packs)
      ? [...new Set(saved.packs.filter((id) => allowed.has(id)))]
      : [];
  } catch {
    return [];
  }
}

async function loadMemberData(user, token) {
  memberData.loading = true;
  renderMemberData();
  try {
    const { data: currentSaved, error: savedError } = await supabase
      .from("user_saved_packs")
      .select("pack_id")
      .eq("user_id", user.id);
    if (savedError) throw savedError;
    const savedIds = new Set((currentSaved || []).map((row) => row.pack_id));
    const guestIds = readGuestSavedPacks().filter((id) => !savedIds.has(id));
    if (guestIds.length) {
      // Merging a guest's local favourites is a convenience, not the profile
      // itself. A rejected row (stale pack id, or a duplicate created by a
      // save that raced this load) used to be thrown, which blanked the whole
      // profile. Log it and carry on — the reads below are what matter.
      const { error: mergeError } = await supabase
        .from("user_saved_packs")
        .insert(guestIds.map((pack_id) => ({ user_id: user.id, pack_id })));
      if (mergeError)
        console.warn(
          "Divy Library: guest saved packs were not merged into the account",
          mergeError,
        );
    }
    const [savedResult, purchaseResult] = await Promise.all([
      supabase
        .from("user_saved_packs")
        .select("pack_id")
        .eq("user_id", user.id)
        .order("saved_at", { ascending: false }),
      supabase
        .from("user_pack_purchases")
        .select("id, pack_id, amount_inr, purchased_at")
        .eq("user_id", user.id)
        .eq("status", "paid")
        .order("purchased_at", { ascending: false }),
    ]);
    if (savedResult.error) throw savedResult.error;
    if (purchaseResult.error) throw purchaseResult.error;
    if (token !== memberLoadToken || currentUser?.id !== user.id) return;
    localStorage.removeItem(
      window.DIVY_STORAGE_KEYS?.saved || "divyLibrarySavedV1",
    );
    let sandbox = { access: [], transactions: [], orders: [] };
    try {
      const response = await fetch(
        `${config.url.replace(/\/$/, "")}/functions/v1/razorpay-payment-history`,
        {
          method: "POST",
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || ""}`,
            "Content-Type": "application/json",
          },
          body: "{}",
        },
      );
      if (response.ok) sandbox = await response.json();
    } catch {
      /* Test history stays optional until sandbox functions are deployed. */
    }
    if (token !== memberLoadToken || currentUser?.id !== user.id) return;
    memberData = {
      userId: user.id,
      saved: (savedResult.data || []).map((row) => row.pack_id),
      purchases: purchaseResult.data || [],
      sandboxAccess: sandbox.access || [],
      sandboxTransactions: (sandbox.transactions || []).map((tx) => ({
        ...tx,
        order_id:
          (sandbox.orders || []).find(
            (order) => order.razorpay_order_id === tx.order_id,
          )?.razorpay_order_id || tx.order_id,
        package_id:
          (sandbox.orders || []).find(
            (order) => order.razorpay_order_id === tx.order_id,
          )?.package_id || "sandbox",
      })),
      sandboxOrders: sandbox.orders || [],
      loading: false,
      error: "",
    };
    window.DIVY_LIBRARY?.setAccountSavedPacks(user.id, memberData.saved);
  } catch (loadError) {
    if (token !== memberLoadToken || currentUser?.id !== user.id) return;
    // The real cause used to be discarded here, so every failure — an expired
    // token, a rejected write, a network blip — was reported as a missing
    // database migration even when the schema was fine. Log it, and only
    // mention the migration when the error really does say the table is absent.
    console.error(
      "Divy Library: member library data failed to load",
      loadError,
    );
    const detail = String(
      loadError?.message || loadError?.code || loadError || "",
    );
    const missingTable =
      /PGRST205|42P01|does not exist|schema cache|could not find relationship/i.test(
        detail,
      );
    const expired = /JWT|refresh token|Not authenticated|PGRST301|401/i.test(
      detail,
    );
    memberData = {
      ...memberData,
      loading: false,
      error: missingTable
        ? "Your account is signed in, but its library data could not load. Check that the member-library database migration has been applied."
        : expired
          ? "Your session has expired. Sign in again to see your library."
          : "Your account is signed in, but its library data could not load. Try again in a moment — if it keeps happening, open the browser console for the exact reason.",
    };
  }
  renderMemberData();
}

window.addEventListener("divy:favorite-toggle", async (event) => {
  const { packId, saved } = event.detail || {};
  if (!currentUser || !packId) return;
  const query = saved
    ? supabase
        .from("user_saved_packs")
        .insert({ user_id: currentUser.id, pack_id: packId })
    : supabase
        .from("user_saved_packs")
        .delete()
        .eq("user_id", currentUser.id)
        .eq("pack_id", packId);
  const { error } = await query;
  if (error && error.code !== "23505") {
    const { data } = await supabase
      .from("user_saved_packs")
      .select("pack_id")
      .eq("user_id", currentUser.id)
      .order("saved_at", { ascending: false });
    if (data) {
      memberData.saved = data.map((row) => row.pack_id);
      window.DIVY_LIBRARY?.setAccountSavedPacks(
        currentUser.id,
        memberData.saved,
      );
    }
    memberData.error =
      "A saved-pack change could not sync. Please try again when you’re back online.";
    renderMemberData();
    return;
  }
  memberData.saved = window.DIVY_LIBRARY?.getSavedPackIds() || memberData.saved;
  renderMemberData();
});

overlay.querySelector(".member-browse-saved").addEventListener("click", () => {
  close();
  document.getElementById("library")?.scrollIntoView({ behavior: "smooth" });
});

if (!configured) {
  configNote.hidden = false;
} else {
  supabase.auth.getSession().then(({ data, error }) => {
    if (error)
      setMessage("Could not check your session. Please try again.", true);
    syncSession(data?.session);
  });
  supabase.auth.onAuthStateChange((event, session) => {
    syncSession(session);
    if (event === "PASSWORD_RECOVERY") {
      if (overlay.hidden) open();
      setMode("recovery");
      setMessage("Enter and confirm your new password.");
    }
  });
}

window.DIVY_AUTH = {
  async getSession() {
    if (!configured) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },
  getUser() {
    return currentUser;
  },
  open,
  async refreshMemberData() {
    if (!configured || !currentUser) return;
    memberLoadToken += 1;
    memberLoadPromise = loadMemberData(currentUser, memberLoadToken);
    await memberLoadPromise;
  },
};

const adminOutput = overlay.querySelector(".member-admin-output");
const adminStats = overlay.querySelector(".member-admin-stats");
const adminControls = [
  ...overlay.querySelectorAll(".member-admin-controls > *"),
];
async function adminCall(payload) {
  const session = await window.DIVY_AUTH.getSession();
  const response = await fetch(
    `${config.url.replace(/\/$/, "")}/functions/v1/razorpay-admin`,
    {
      method: "POST",
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${session?.access_token || ""}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(result.error || "Sandbox admin request failed.");
  return result;
}
overlay
  .querySelector(".member-admin-refresh")
  .addEventListener("click", async () => {
    const [from, to, customer, status, packageId, collectionId] = adminControls;
    adminStats.textContent = "Loading test transactions…";
    try {
      const data = await adminCall({
        action: "dashboard",
        from: from.value
          ? new Date(`${from.value}T00:00:00`).toISOString()
          : undefined,
        to: to.value
          ? new Date(`${to.value}T23:59:59`).toISOString()
          : undefined,
        customer: customer.value.trim() || undefined,
        status: status.value || undefined,
        package_id: packageId.value || undefined,
        collection_id: collectionId.value || undefined,
      });
      const c = data.counts || {};
      adminStats.textContent = `${c.total_orders || 0} orders · ${c.successful || 0} captured · ${c.failed || 0} failed · gross test ₹${((c.gross_test_paise || 0) / 100).toFixed(2)} · refunds ₹${((c.refunds_paise || 0) / 100).toFixed(2)} · net test ₹${((c.net_test_paise || 0) / 100).toFixed(2)}`;
      adminOutput.replaceChildren();
      for (const order of (data.orders || []).slice(0, 100)) {
        const line = document.createElement("div");
        line.className = "member-test-item";
        const info = document.createElement("span");
        info.textContent = `${new Date(order.created_at).toLocaleString()} · ${order.customer_email || order.user_id} · ${order.package_id} · ₹${(order.amount_paise / 100).toFixed(2)} · ${order.status} · ${order.razorpay_order_id}`;
        line.append(info);
        const tx = (data.transactions || []).find(
          (item) => item.order_id === order.id && item.status === "captured",
        );
        if (tx) {
          const refund = document.createElement("button");
          refund.type = "button";
          refund.textContent = "Refund test payment";
          refund.addEventListener("click", async () => {
            const remaining =
              Number(tx.amount_paise) - Number(tx.amount_refunded_paise || 0);
            if (remaining < 100)
              return window.alert("No refundable amount remains.");
            const entry = window.prompt(
              `Enter refund amount in rupees (blank = full remaining amount, up to ₹${(remaining / 100).toFixed(2)}):`,
            );
            if (entry === null) return;
            const amount = entry.trim()
              ? Math.round(Number(entry) * 100)
              : undefined;
            if (
              amount !== undefined &&
              (!Number.isFinite(amount) || amount < 100 || amount > remaining)
            )
              return window.alert(
                "Enter a valid amount within the remaining refundable balance.",
              );
            if (!window.confirm("Submit this refund to Razorpay Test Mode?"))
              return;
            try {
              const result = await adminCall({
                action: "refund",
                payment_id: tx.razorpay_payment_id,
                amount_paise: amount,
              });
              window.alert(
                `Test refund ${result.status}: ₹${(result.amount_paise / 100).toFixed(2)}. No real money is involved.`,
              );
              overlay.querySelector(".member-admin-refresh").click();
              await window.DIVY_AUTH.refreshMemberData();
            } catch (error) {
              window.alert(error.message);
            }
          });
          line.append(refund);
        }
        adminOutput.append(line);
      }
      const webhook = document.createElement("p");
      webhook.textContent = `Recent webhook events: ${(data.webhook_events || []).length}`;
      adminOutput.append(webhook);
    } catch (error) {
      adminStats.textContent = error.message;
    }
  });
overlay
  .querySelector(".member-admin-reset")
  .addEventListener("click", async () => {
    if (
      !window.confirm(
        "Reset all local Razorpay sandbox records? This removes test history and sandbox access records, but does not delete Razorpay-side test records or accounts.",
      )
    )
      return;
    if (
      window.prompt("Type RESET_TEST_DATA to confirm the sandbox reset:") !==
      "RESET_TEST_DATA"
    )
      return;
    try {
      await adminCall({ action: "reset", confirmation: "RESET_TEST_DATA" });
      adminStats.textContent =
        "Sandbox records reset. Razorpay-side records are unchanged.";
      adminOutput.textContent = "";
      await window.DIVY_AUTH.refreshMemberData();
    } catch (error) {
      adminStats.textContent = error.message;
    }
  });

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  if (!configured) {
    setMessage(
      "Connect the Supabase project settings in auth-config.js to enable accounts.",
      true,
    );
    return;
  }
  const data = new FormData(form);
  const email = String(data.get("email") || "").trim();
  const password = String(data.get("password") || "");
  const confirm = String(data.get("confirm") || "");
  if (!email || !form.elements.email.validity.valid)
    return setMessage("Enter a valid email address.", true);
  if ((mode === "login" || mode === "signup") && password.length < 8)
    return setMessage("Use a password with at least 8 characters.", true);
  if (mode === "recovery" && (confirm.length < 8 || password !== confirm))
    return setMessage(
      password !== confirm
        ? "Those passwords don’t match."
        : "Use at least 8 characters for your new password.",
      true,
    );

  busy = true;
  submit.disabled = true;
  const oldLabel = submit.textContent;
  submit.textContent = "Please wait…";
  // data-loading swaps the label for the CSS spinner defined in the style block
  submit.dataset.loading = "1";
  setMessage("");
  try {
    let result;
    if (mode === "signup") {
      result = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: String(data.get("name") || "").trim() },
          emailRedirectTo: location.href.split("#")[0],
        },
      });
      if (!result.error)
        setMessage(
          result.data.session
            ? "Your account is ready. You’re signed in."
            : "Check your email for a confirmation link to finish creating your account.",
        );
      if (!result.error && !result.data.session) resend.hidden = false;
    } else if (mode === "login") {
      result = await supabase.auth.signInWithPassword({ email, password });
      if (!result.error) {
        setMessage("You’re signed in.");
        await syncSession(result.data.session);
      }
    } else if (mode === "forgot") {
      result = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: location.href.split("#")[0],
      });
      if (!result.error)
        setMessage(
          "If an account uses that email, a password reset link is on its way.",
        );
    } else if (mode === "recovery") {
      result = await supabase.auth.updateUser({ password });
      if (!result.error) {
        setMessage("Password updated. You’re signed in.");
        await syncSession((await supabase.auth.getSession()).data.session);
      }
    }
    if (result?.error) {
      // A transport failure surfaces as a raw "Failed to fetch" / network
      // message — swap it for the friendly copy written for this case.
      const raw = result.error.message || "";
      const transport = /fetch|network|failed to load|load failed/i.test(raw);
      setMessage(
        transport
          ? "We couldn’t reach the sign-in service. Check your connection and try again."
          : raw || "That didn’t work. Please try again.",
        true,
      );
    }
  } catch {
    setMessage(
      "We couldn’t reach the sign-in service. Check your connection and try again.",
      true,
    );
  } finally {
    busy = false;
    submit.disabled = false;
    submit.dataset.loading = "";
    submit.textContent = oldLabel;
  }
});

const memberActions = overlay.querySelector(".member-actions");

/* ---------- edit profile (real Supabase updateUser) ---------- */
const editPanel = document.createElement("form");
editPanel.className = "member-edit";
editPanel.hidden = true;
editPanel.innerHTML = `
  <h3>Edit profile</h3>
  <label class="auth-field">Display name
    <input name="display_name" maxlength="80" autocomplete="name" placeholder="How should we address you?">
  </label>
  <p class="member-edit-msg" role="status" aria-live="polite"></p>
  <div class="member-edit-actions">
    <button class="member-edit-cancel" type="button">Cancel</button>
    <button class="member-edit-save" type="submit">Save changes</button>
  </div>`;
memberActions.before(editPanel);

const editBtn = document.createElement("button");
editBtn.type = "button";
editBtn.className = "member-secondary";
editBtn.textContent = "Edit profile";
const editMsg = editPanel.querySelector(".member-edit-msg");
const editInput = editPanel.elements.display_name;
const editSave = editPanel.querySelector(".member-edit-save");

editBtn.addEventListener("click", () => {
  editPanel.hidden = !editPanel.hidden;
  if (!editPanel.hidden) {
    editInput.value = currentUser?.user_metadata?.display_name || "";
    editMsg.textContent = "";
    editMsg.classList.remove("error");
    requestAnimationFrame(() => editInput.focus());
  }
});
memberActions.append(editBtn);
editPanel.querySelector(".member-edit-cancel").addEventListener("click", () => {
  editPanel.hidden = true;
  editBtn.focus();
});
editPanel.addEventListener("submit", async event => {
  event.preventDefault();
  if (!configured) return;
  const name = editInput.value.trim();
  if (name.length < 2) {
    editMsg.textContent = "Enter a name with at least 2 characters.";
    editMsg.classList.add("error");
    editInput.focus();
    return;
  }
  editSave.disabled = true;
  editMsg.classList.remove("error");
  editMsg.textContent = "Saving…";
  try {
    const { error } = await supabase.auth.updateUser({ data: { display_name: name } });
    if (error) throw error;
    await syncSession((await supabase.auth.getSession()).data.session);
    // syncSession only re-renders when the user ID changes. An edit keeps the
    // same ID, so without this the greeting would keep showing the old name
    // even though Supabase had already saved the new one.
    renderMemberData();
    refreshProfileMenu();
    editMsg.textContent = "Profile updated.";
    setTimeout(() => {
      editPanel.hidden = true;
      editBtn.focus();
    }, 900);
  } catch (err) {
    editMsg.textContent = err?.message || "Couldn’t save that. Try again.";
    editMsg.classList.add("error");
  } finally {
    editSave.disabled = false;
  }
});

const signOut = document.createElement("button");
signOut.type = "button";
signOut.className = "auth-submit";
signOut.textContent = "Log out";
signOut.hidden = true;
memberActions.append(signOut);
// Routed through the confirmation dialog instead of signing out immediately.
signOut.addEventListener("click", () => openLogoutDialog());
const originalSetMode = setMode;
setMode = function (next) {
  originalSetMode(next);
  signOut.hidden = next !== "account";
};
