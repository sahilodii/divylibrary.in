// "Edit profile" panel: display name via supabase.auth.updateUser.
import { configured, supabase } from "../../config/supabase-client.js";
import { memberActions } from "./auth-ui.js";
import { state } from "./auth-store.js";
import { renderMemberData } from "./member.js";
import { refreshProfileMenu } from "./profile-menu.js";
import { syncSession } from "./session.js";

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

const editBtn = document.createElement("button");
editBtn.type = "button";
editBtn.className = "member-secondary";
editBtn.textContent = "Edit profile";

const editMsg = editPanel.querySelector(".member-edit-msg");
const editInput = editPanel.elements.display_name;
const editSave = editPanel.querySelector(".member-edit-save");

export function initEditProfile() {
  memberActions.before(editPanel);
  memberActions.append(editBtn);

  editBtn.addEventListener("click", () => {
    editPanel.hidden = !editPanel.hidden;
    if (!editPanel.hidden) {
      editInput.value = state.user?.user_metadata?.display_name || "";
      editMsg.textContent = "";
      editMsg.classList.remove("error");
      requestAnimationFrame(() => editInput.focus());
    }
  });

  editPanel.querySelector(".member-edit-cancel").addEventListener("click", () => {
    editPanel.hidden = true;
    editBtn.focus();
  });

  editPanel.addEventListener("submit", async (event) => {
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
}
