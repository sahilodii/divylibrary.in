// Login, registration, password reset and password recovery submission.
import { configured, supabase } from "../../config/supabase-client.js";
import { form, resend, setMessage, submit } from "./auth-ui.js";
import { state } from "./auth-store.js";
import { syncSession } from "./session.js";

export function initAuthForms() {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.busy) return;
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
    if ((state.mode === "login" || state.mode === "signup") && password.length < 8)
      return setMessage("Use a password with at least 8 characters.", true);
    if (state.mode === "recovery" && (confirm.length < 8 || password !== confirm))
      return setMessage(
        password !== confirm
          ? "Those passwords don’t match."
          : "Use at least 8 characters for your new password.",
        true,
      );

    state.busy = true;
    submit.disabled = true;
    const oldLabel = submit.textContent;
    submit.textContent = "Please wait…";
    // data-loading swaps the label for the CSS spinner defined in auth.css
    submit.dataset.loading = "1";
    setMessage("");
    try {
      let result;
      if (state.mode === "signup") {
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
      } else if (state.mode === "login") {
        result = await supabase.auth.signInWithPassword({ email, password });
        if (!result.error) {
          setMessage("You’re signed in.");
          await syncSession(result.data.session);
        }
      } else if (state.mode === "forgot") {
        result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: location.href.split("#")[0],
        });
        if (!result.error)
          setMessage("If an account uses that email, a password reset link is on its way.");
      } else if (state.mode === "recovery") {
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
      state.busy = false;
      submit.disabled = false;
      submit.dataset.loading = "";
      submit.textContent = oldLabel;
    }
  });
}
