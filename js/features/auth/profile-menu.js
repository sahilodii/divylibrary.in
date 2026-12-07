// The account dropdown shown from the header once signed in.
import { close, form, memberSavedList, open, setMode, trigger } from "./auth-ui.js";
import { onSessionChange, state } from "./auth-store.js";
import { openLogoutDialog } from "./logout.js";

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

const profileName = profileMenu.querySelector(".profile-name");
const profileEmail = profileMenu.querySelector(".profile-email");
const profileAvatar = profileMenu.querySelector(".profile-avatar");
const profileBadge = profileMenu.querySelector(".profile-badge");
const profileItems = [...profileMenu.querySelectorAll(".profile-menu-item")];

function positionProfileMenu() {
  const rect = trigger.getBoundingClientRect();
  const gap = 8;
  profileMenu.style.visibility = "hidden";
  profileMenu.hidden = false;
  const height = profileMenu.offsetHeight;
  const width = profileMenu.offsetWidth;
  let left = Math.min(rect.right - width, window.innerWidth - width - 12);
  left = Math.max(12, left);
  let top = rect.bottom + gap;
  // flip above the trigger when it would overflow the viewport
  if (top + height > window.innerHeight - 12) {
    const above = rect.top - gap - height;
    top = above >= 12 ? above : Math.max(12, window.innerHeight - height - 12);
  }
  profileMenu.style.left = `${Math.round(left)}px`;
  profileMenu.style.top = `${Math.round(top)}px`;
  profileMenu.style.visibility = "";
}

export function openProfileMenu() {
  if (!state.user) return;
  positionProfileMenu();
  profileMenu.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => profileItems[0]?.focus());
}

export function closeProfileMenu(refocus = false) {
  if (profileMenu.hidden) return;
  profileMenu.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  if (refocus) trigger.focus();
}

export function toggleProfileMenu() {
  if (profileMenu.hidden) openProfileMenu();
  else closeProfileMenu(true);
}

// Signed out: drop every trace of the account from the DOM, not just the
// visible panels. A hidden element still holds its text, and the brief
// requires that back-navigation cannot expose private info.
function clearSensitive() {
  closeProfileMenu();
  // The password field keeps its value after sign-out (signOut() only clears
  // the session), so a later visitor to this device would see dots still in
  // the box and the value still readable in the DOM. Reset the form too.
  form.reset();
  profileName.textContent = "Your library";
  profileEmail.textContent = "";
  profileAvatar.textContent = "D";
  profileBadge.hidden = true;
  const nameEl = document.querySelector(".member-name");
  const mailEl = document.querySelector(".member-welcome .auth-user-email");
  const statusEl = document.querySelector(".member-status");
  if (nameEl) nameEl.textContent = "Your library";
  if (mailEl) mailEl.textContent = "";
  if (statusEl) statusEl.textContent = "Account details";
}

export function refreshProfileMenu() {
  const name = state.user?.user_metadata?.display_name?.trim();
  const email = state.user?.email || "";
  profileName.textContent = name || "Your library";
  profileEmail.textContent = email;
  profileEmail.hidden = !email;
  profileAvatar.textContent = (name || email || "D").trim().charAt(0).toUpperCase();
  const verified = Boolean(state.user?.email_confirmed_at);
  profileBadge.hidden = false;
  profileBadge.textContent = verified ? "Verified member" : "Email pending";
  profileBadge.classList.toggle("pending", !verified);
}

profileMenu.addEventListener("click", (event) => {
  const action = event.target.closest("[data-profile-action]")?.dataset.profileAction;
  if (!action) return;
  closeProfileMenu();
  if (action === "open") open();
  if (action === "saved") {
    open();
    setMode("account");
    requestAnimationFrame(() =>
      memberSavedList
        .closest(".member-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }
  if (action === "logout") openLogoutDialog();
});

// keyboard: arrows move between items, Escape closes and returns focus
profileMenu.addEventListener("keydown", (event) => {
  const index = profileItems.indexOf(document.activeElement);
  if (event.key === "ArrowDown") {
    event.preventDefault();
    profileItems[(index + 1 + profileItems.length) % profileItems.length]?.focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    profileItems[(index - 1 + profileItems.length) % profileItems.length]?.focus();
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

document.addEventListener("pointerdown", (event) => {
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

export function initProfileMenu() {
  onSessionChange((user) => {
    if (user) refreshProfileMenu();
    else clearSensitive();
  });
  trigger.addEventListener("click", () => {
    // signed in -> premium dropdown; signed out -> sign-in card
    if (state.user) toggleProfileMenu();
    else open();
  });
}
