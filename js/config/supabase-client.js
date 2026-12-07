// Supabase client, created once for the whole app.
//
// The URL and publishable key come from auth-config.js (loaded as a classic
// script before the modules). Both are public by design; no secret ever lives
// in frontend code.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";

const config = window.DIVY_AUTH_CONFIG || {};

export const configured = Boolean(config.url && config.anonKey);
export const supabase = configured ? createClient(config.url, config.anonKey) : null;

/** Base URL of the Supabase project, without a trailing slash. */
export const projectUrl = String(config.url || "").replace(/\/$/, "");

export const functionsUrl = (name) => `${projectUrl}/functions/v1/${name}`;

export const anonKey = config.anonKey || "";
export { config };

export function clearPersistedAuthSession() {
  // supabase-js stores the session under sb-<project-ref>-auth-token (and
  // splits large tokens into ...-auth-token.0/.1). Removing it synchronously
  // means a reload during the background revocation cannot restore the login.
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("sb-") && key.includes("-auth-token")) localStorage.removeItem(key);
    }
  } catch {}
}

