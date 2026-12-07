// Logout: the confirmation dialog plus the account-page "Log out" button.
import { clearPersistedAuthSession, configured, supabase } from "../../config/supabase-client.js";
import {
  close,
  memberActions,
  onModeChange,
  open,
  overlay,
  setMessage,
  trigger,
} from "./auth-ui.js";
import { syncSession } from "./session.js";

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

const logoutCancel = logoutOverlay.querySelector(".logout-cancel");
const logoutConfirm = logoutOverlay.querySelector(".logout-confirm");
let logoutReturnFocus = null;

export function openLogoutDialog() {
  // closeProfileMenu() used to be called here; the dropdown already closes
  // before dispatching this action, and the account-page button has no menu.
  if (!overlay.hidden) close();
  logoutReturnFocus = document.activeElement;
  logoutOverlay.hidden = false;
  document.body.classList.add("auth-open");
  requestAnimationFrame(() => logoutCancel.focus());
}

export function closeLogoutDialog() {
  if (logoutOverlay.hidden) return;
  logoutOverlay.hidden = true;
  if (overlay.hidden) document.body.classList.remove("auth-open");
  logoutConfirm.disabled = false;
  logoutConfirm.dataset.loading = "";
  (logoutReturnFocus?.isConnected ? logoutReturnFocus : trigger).focus();
}

logoutCancel.addEventListener("click", closeLogoutDialog);
logoutOverlay.addEventListener("click", (event) => {
  if (event.target === logoutOverlay) closeLogoutDialog();
});

logoutConfirm.addEventListener("click", async () => {
  if (!configured || logoutConfirm.disabled) return;
  logoutConfirm.disabled = true;
  logoutConfirm.dataset.loading = "1";

  // Logout must be instant AND complete. Two things used to fight here:
  //   * signOut() waits on /auth/v1/logout (~0.8-1.7s) before clearing
  //     anything, so awaiting it held the dialog open for the whole trip;
  //   * skipping the wait left the token in localStorage, so a reload in the
  //     next second silently signed the visitor back in.
  // So: start the server revocation, clear the persisted session immediately,
  // then tear down the UI. The request finishes in the background; the token is
  // already gone, so nothing can restore the login.
  const pending = supabase.auth.signOut();
  clearPersistedAuthSession();

  closeLogoutDialog();
  syncSession(null);
  // open() runs setMode(), which clears the message area — so it goes first.
  open();
  setMessage("You’re logged out.");

  pending
    .then(({ error }) => {
      if (error)
        console.warn(
          "Divy Library: signed out locally, but the server session could not be revoked",
          error,
        );
    })
    .catch((error) =>
      console.warn(
        "Divy Library: signed out locally, but the server session could not be revoked",
        error,
      ),
    );
});

document.addEventListener("keydown", (event) => {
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

export function initLogout() {
  const signOut = document.createElement("button");
  signOut.type = "button";
  signOut.className = "auth-submit";
  signOut.textContent = "Log out";
  signOut.hidden = true;
  memberActions.append(signOut);
  // Routed through the confirmation dialog instead of signing out immediately.
  signOut.addEventListener("click", () => openLogoutDialog());
  onModeChange((next) => {
    signOut.hidden = next !== "account";
  });
}
