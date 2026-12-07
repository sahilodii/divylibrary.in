// Bridges Supabase's auth state to the UI: header label, dropdown, profile data.
import { configured, supabase } from "../../config/supabase-client.js";
import { clearAccountSavedPacks, setAccountSavedPacks } from "../../core/library-state.js";
import { emptyMember, setUser, state } from "./auth-store.js";
import { open, overlay, setMessage, setMode, trigger, userEmail } from "./auth-ui.js";
import { loadMemberData, renderMemberData } from "./member.js";

export async function syncSession(session) {
  const oldUserId = state.user?.id || null;
  setUser(session?.user || null);
  const user = state.user;
  trigger.textContent = user ? "Account" : "Log in";
  trigger.setAttribute(
    "aria-label",
    user ? `Account for ${user.email || "signed-in user"}` : "Log in or create an account",
  );

  if (oldUserId !== (user?.id || null)) {
    state.memberLoadToken += 1;
    state.memberLoadPromise = null;
    if (user) {
      state.member = emptyMember(user.id, true);
      setAccountSavedPacks(user.id, []);
      renderMemberData();
      state.memberLoadPromise = loadMemberData(user, state.memberLoadToken);
    } else {
      state.member = emptyMember(null, false);
      clearAccountSavedPacks();
      renderMemberData();
    }
  }

  if (user && !overlay.hidden) {
    setMode("account");
    userEmail.textContent = user.email || "Signed in";
  } else if (!user && state.mode === "account") setMode("login");

  if (user && state.memberLoadPromise) await state.memberLoadPromise;
}

/** Re-read the profile rows from Supabase (used after a payment or a reset). */
export async function refreshMemberData() {
  if (!configured || !state.user) return;
  state.memberLoadToken += 1;
  state.memberLoadPromise = loadMemberData(state.user, state.memberLoadToken);
  await state.memberLoadPromise;
}

/** Subscribe to Supabase auth events and load the first session. */
export function initSession() {
  if (!configured) return;
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) setMessage("Could not check your session. Please try again.", true);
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
