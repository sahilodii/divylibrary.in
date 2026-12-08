// The sign-in / register / reset card: markup, mode switching, focus handling.
// Everything here is presentation. Session and network logic live in
// session.js and forms.js.
import { configured, supabase } from "../../config/supabase-client.js";
import { state } from "./auth-store.js";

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
    <section class="member-section"><div class="member-section-head"><h3>My purchases</h3><span>Verified payments</span></div><div class="member-pack-list member-purchase-list"></div><p class="member-empty member-purchase-empty" hidden>No purchases yet. Verified payments will appear here.</p></section><section class="member-section"><div class="member-section-head"><h3>Collection access</h3><span>Approved Google Drive access</span></div><div class="member-access-list"></div><p class="member-empty member-access-empty">No collections approved yet. Approved access appears here after your request is reviewed.</p></section><section class="member-section"><div class="member-section-head"><h3>Test payment history</h3><span>No real money charged</span></div><div class="member-test-list"></div><p class="member-empty member-test-empty">Your verified test payments will appear here.</p></section>
    <div class="member-actions"></div>
    <section class="member-admin" hidden><h3>Sandbox admin</h3><div class="member-admin-controls"><input type="date" aria-label="From date"><input type="date" aria-label="To date"><input type="search" placeholder="Customer email or user ID" aria-label="Customer"><select aria-label="Payment status"><option value="">All statuses</option><option>paid</option><option>failed</option><option>attempted</option><option>cancelled</option><option>refunded</option></select><select aria-label="Package"><option value="">All packages</option><option value="history">History</option><option value="mind">Mind</option><option value="money">Money</option><option value="marketing">Marketing</option><option value="spirituality">Spirituality</option><option value="wellness">Wellness</option><option value="hindi">Hindi</option><option value="english">English</option><option value="food">Food</option><option value="kids">Kids</option><option value="relationships">Relationships</option><option value="career">Career</option><option value="complete_library">Complete Library</option></select><select aria-label="Collection"><option value="">Any collection</option><option value="history">History</option><option value="mind">Mind</option><option value="money">Money</option><option value="marketing">Marketing</option><option value="spirituality">Spirituality</option><option value="wellness">Wellness</option><option value="hindi">Hindi</option><option value="english">English</option><option value="food">Food</option><option value="kids">Kids</option><option value="relationships">Relationships</option><option value="career">Career</option></select></div><button type="button" class="member-admin-refresh">Load dashboard</button><button type="button" class="member-admin-reset">Reset sandbox records</button><p class="member-admin-stats" aria-live="polite"></p><div class="member-admin-output"></div></section>
  </div>
  <p class="auth-config-note" hidden>Account sign-in is ready to connect. Add your Supabase project URL and public anon key in <code>auth-config.js</code> to activate accounts.</p>
  <button class="auth-switch auth-mode-switch" type="button">Create an account</button>
</section>`;
document.body.append(overlay);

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
const memberActions = overlay.querySelector(".member-actions");

const modeListeners = new Set();
export const onModeChange = (listener) => {
  modeListeners.add(listener);
  return () => modeListeners.delete(listener);
};

// Injected by the auth entry point to avoid auth-ui <-> member importing
// each other: the card only needs to know how to refresh the profile panel.
let renderProfile = () => {};
export const setProfileRenderer = (renderer) => {
  renderProfile = renderer;
};

export function setMessage(text = "", isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

export function setMode(next) {
  state.mode = next;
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
    ? "Your saved shelves, verified purchases and approved collection access, kept with your account."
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
  form.elements.password.autocomplete = signup || recovery ? "new-password" : "current-password";
  passwordField.firstChild.textContent = recovery ? "New password" : "Password";
  setMessage("");
  // Restart the entrance animation so switching login <-> register reads as a
  // real screen change rather than an instant text swap.
  const region = loggedIn ? memberDashboard : form;
  region.style.animation = "none";
  void region.offsetWidth;
  region.style.animation = "";
  for (const listener of modeListeners) listener(next);
}

export function open() {
  overlay.hidden = false;
  document.body.classList.add("auth-open");
  setMode(state.user ? "account" : "login");
  if (state.user) {
    userEmail.textContent = state.user.email || "Signed in";
    renderProfile();
  }
  requestAnimationFrame(
    () =>
      card.querySelector("input:not([type=hidden]):not(:disabled)")?.focus() ||
      card.querySelector(".auth-close").focus(),
  );
}

export function close() {
  overlay.hidden = true;
  document.body.classList.remove("auth-open");
  trigger.focus();
}

// Wrap an input so its visibility toggle sits inside the field itself — the
// pattern every real application uses — instead of as a text link below it.
export function attachPwToggle(field, input) {
  const wrap = document.createElement("span");
  wrap.className = "auth-input";
  input.replaceWith(wrap);
  wrap.append(input);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "auth-pw-toggle";
  button.setAttribute("aria-label", "Show password");
  button.setAttribute("aria-pressed", "false");
  // Two stacked icons: plain eye while masked, slashed eye while revealed.
  // CSS cross-fades them, so there is no layout shift and no text swap.
  button.innerHTML =
    '<svg class="eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3.2"/></svg>' +
    '<svg class="eye-slash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19.5c-6.5 0-10.5-7-10.5-7a19 19 0 0 1 5.1-6"/><path d="M9.9 4.6A9.6 9.6 0 0 1 12 4.5c6.5 0 10.5 7 10.5 7a19 19 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M2.5 2.5l19 19"/></svg>';
  button.onclick = (event) => {
    // preventDefault stops the wrapping <label> from re-forwarding the click
    // to the input, which would steal focus back from this button.
    event.preventDefault();
    const revealing = input.type === "password";
    input.type = revealing ? "text" : "password";
    button.setAttribute("aria-pressed", String(revealing));
    button.setAttribute("aria-label", revealing ? "Hide password" : "Show password");
  };
  wrap.append(button);
  return button;
}

const showBtn = attachPwToggle(passwordField, pwInput);
attachPwToggle(confirmField, confirmField.querySelector("input"));

const strength = document.createElement("small");
strength.className = "auth-strength";
passwordField.append(strength);
pwInput.addEventListener("input", () => {
  const value = pwInput.value;
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  strength.textContent = value
    ? "Strength: " + ["very weak", "weak", "fair", "good", "strong", "strong"][score]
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
    const result = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: location.href.split("#")[0] },
    });
    setMessage(
      result.error ? result.error.message : "Confirmation email sent again.",
      !!result.error,
    );
  } catch {
    setMessage("Couldn’t resend right now. Try again shortly.", true);
  }
  resend.disabled = false;
};

// Card-level chrome: close button, backdrop, Escape and focus trapping.
overlay.querySelector(".auth-close").addEventListener("click", close);
overlay.addEventListener("click", (event) => {
  if (event.target === overlay) close();
});
document.addEventListener("keydown", (event) => {
  if (overlay.hidden) return;
  if (event.key === "Escape") close();
  if (event.key === "Tab") {
    const items = [
      ...card.querySelectorAll("button:not([hidden]),input:not([type=hidden]):not(:disabled)"),
    ].filter((element) => element.offsetParent !== null);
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

forgotButton.addEventListener("click", () => setMode("forgot"));
modeSwitch.addEventListener("click", () =>
  // login -> signup, but signup AND forgot both return to login
  setMode(state.mode === "login" ? "signup" : "login"),
);

// Signed in -> premium dropdown; signed out -> sign-in card.
trigger.setAttribute("aria-haspopup", "menu");
trigger.setAttribute("aria-expanded", "false");

overlay.querySelector(".member-browse-saved").addEventListener("click", () => {
  close();
  document.getElementById("library")?.scrollIntoView({ behavior: "smooth" });
});

export {
  overlay,
  trigger,
  card,
  form,
  title,
  intro,
  message,
  nameField,
  passwordField,
  confirmField,
  forgotButton,
  submit,
  pwInput,
  showBtn,
  strength,
  resend,
  modeSwitch,
  userEmail,
  configNote,
  memberDashboard,
  memberLoading,
  memberError,
  memberSavedList,
  memberPurchaseList,
  memberSavedEmpty,
  memberPurchaseEmpty,
  memberAccessList,
  memberAccessEmpty,
  memberTestList,
  memberTestEmpty,
  memberAdmin,
  memberActions,
};
