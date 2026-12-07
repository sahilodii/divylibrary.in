// Account feature entry point. Wires the independent modules together in the
// one order that matters (data before UI), and exposes the small public API
// that the catalogue and payment features call.
import { configured, supabase } from "../../config/supabase-client.js";
import { open, setProfileRenderer } from "./auth-ui.js";
import { state } from "./auth-store.js";
import { initAdmin } from "./admin.js";
import { initEditProfile } from "./edit-profile.js";
import { initAuthForms } from "./forms.js";
import { initLogout } from "./logout.js";
import { initMember, renderMemberData } from "./member.js";
import { initProfileMenu } from "./profile-menu.js";
import { initSession, refreshMemberData } from "./session.js";

export function initAuth() {
  // The card asks for a profile refresh through this seam instead of importing
  // the profile module (which would be a circular dependency).
  setProfileRenderer(renderMemberData);

  initMember();
  initProfileMenu();
  initAuthForms();
  initEditProfile();
  initLogout();
  initAdmin();
  initSession();

  window.DIVY_AUTH = {
    async getSession() {
      // After logout the Supabase client can still hold the in-memory session
      // for a moment while the server revocation finishes. Once state.user is
      // null there is no valid app session, so report none.
      if (!configured || !state.user) return null;
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data.session;
    },
    getUser() {
      return state.user;
    },
    open,
    refreshMemberData,
  };
}
