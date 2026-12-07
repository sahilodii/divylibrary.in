// Local-storage helpers with the same defensive behaviour the site already had:
// private mode / disabled storage must never throw and break rendering.
//
// The saved-packs key comes from auth-config.js, but that file can be served
// stale independently of the modules that read it. Falling back to the frozen
// literal keeps guest favourites readable instead of throwing at import time
// (PROJECT_RULES R2.4: the key string never changes).
export const SAVED_KEY = window.DIVY_STORAGE_KEYS?.saved || "divyLibrarySavedV1";
export const THEME_KEY = "divyThemeV1";
export const RECENT_KEY = "divyRecentV1";

export function readRaw(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeRaw(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function removeRaw(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

export function readJSON(key, fallback) {
  try {
    const parsed = JSON.parse(readRaw(key) || "null");
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  writeRaw(key, JSON.stringify(value));
}
